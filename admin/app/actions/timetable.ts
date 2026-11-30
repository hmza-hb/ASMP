"use server";

import { revalidatePath } from "next/cache";
import { listOfferings } from "@/lib/db/courses";
import {
  deleteScheduledClass,
  ensureDraftVersion,
  insertScheduledClass,
  publishTimetableVersion,
  replaceDraftClasses,
  saveGenerationMeta,
  updateScheduledClass,
} from "@/lib/db/timetable";
import { getWorkspaceBySlug } from "@/lib/db/workspaces";
import { fromUnknown, ok } from "@/lib/result";
import { loadSchedulingContext } from "@/lib/scheduling/context";
import { validateCandidate } from "@/lib/scheduling/conflicts";
import { generateTimetable } from "@/lib/scheduling/generator";
import { getDevIdentity } from "@/lib/session/dev-identity";
import { generateTimetableSchema, scheduledClassSchema } from "@/lib/validators/schemas";

function revalidateTimetable(slug: string) {
  revalidatePath(`/w/${slug}`);
  revalidatePath(`/w/${slug}/timetable`);
}

export async function saveScheduledClassAction(slug: string, input: unknown, classId?: string) {
  const parsed = scheduledClassSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid class." };
  }
  try {
    const workspace = await getWorkspaceBySlug(slug);
    if (!workspace) return { ok: false as const, error: "Workspace not found." };
    const identity = await getDevIdentity();
    const context = await loadSchedulingContext(workspace, { excludeClassId: classId });
    const offerings = await listOfferings(workspace.id);
    const offering = offerings.find((item) => item.id === parsed.data.courseOfferingId);
    if (!offering) return { ok: false as const, error: "Course offering not found." };

    const conflicts = validateCandidate(
      {
        id: classId,
        teacherId: parsed.data.teacherId,
        sectionId: parsed.data.sectionId,
        classroomId: parsed.data.classroomId,
        courseId: offering.course_id,
        dayOfWeek: parsed.data.dayOfWeek,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
      },
      context,
    );
    const hard = conflicts.filter((item) => item.severity === "hard");
    if (hard.length > 0) {
      return { ok: false as const, error: hard[0].message };
    }

    const draft = await ensureDraftVersion(workspace.id, identity.id);
    const saved = classId
      ? await updateScheduledClass(classId, {
          teacherId: parsed.data.teacherId,
          classroomId: parsed.data.classroomId,
          dayOfWeek: parsed.data.dayOfWeek,
          startTime: parsed.data.startTime,
          endTime: parsed.data.endTime,
        })
      : await insertScheduledClass({
          timetableVersionId: draft.id,
          courseOfferingId: parsed.data.courseOfferingId,
          courseId: offering.course_id,
          teacherId: parsed.data.teacherId,
          sectionId: parsed.data.sectionId,
          classroomId: parsed.data.classroomId,
          dayOfWeek: parsed.data.dayOfWeek,
          startTime: parsed.data.startTime,
          endTime: parsed.data.endTime,
          source: "manual",
        });
    revalidateTimetable(slug);
    return ok(saved);
  } catch (error) {
    return fromUnknown(error, "Could not save the class.");
  }
}

export async function moveScheduledClassAction(
  slug: string,
  classId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
) {
  return saveScheduledClassAction(
    slug,
    {
      ...(await classPayload(slug, classId, { dayOfWeek, startTime, endTime })),
    },
    classId,
  );
}

async function classPayload(
  slug: string,
  classId: string,
  patch: { dayOfWeek: number; startTime: string; endTime: string },
) {
  const workspace = await getWorkspaceBySlug(slug);
  if (!workspace) throw new Error("Workspace not found.");
  const context = await loadSchedulingContext(workspace);
  const current = context.draftClasses.find((item) => item.id === classId);
  if (!current) throw new Error("Class not found in the draft timetable.");
  return {
    courseOfferingId: current.course_offering_id,
    teacherId: current.teacher_id,
    sectionId: current.section_id,
    classroomId: current.classroom_id,
    dayOfWeek: patch.dayOfWeek,
    startTime: patch.startTime,
    endTime: patch.endTime,
  };
}

export async function deleteScheduledClassAction(slug: string, classId: string) {
  try {
    await deleteScheduledClass(classId);
    revalidateTimetable(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not remove the class.");
  }
}

export async function generateTimetableAction(slug: string, input: unknown) {
  const parsed = generateTimetableSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid generation options." };
  }
  try {
    const workspace = await getWorkspaceBySlug(slug);
    if (!workspace?.settings) return { ok: false as const, error: "Workspace not found." };
    const identity = await getDevIdentity();
    const context = await loadSchedulingContext(workspace);
    const offerings = (await listOfferings(workspace.id)).filter(
      (item) =>
        parsed.data.semesterIds.includes(item.semester_id) &&
        parsed.data.sectionIds.includes(item.section_id),
    );
    if (offerings.length === 0) {
      return { ok: false as const, error: "No course assignments match the selected semesters and sections." };
    }

    const result = generateTimetable({
      settings: workspace.settings,
      offerings,
      teachers: context.teachers,
      sections: context.sections,
      classrooms: context.classrooms,
      courses: context.courses,
      existing: parsed.data.replaceExisting ? context.existing.filter((item) => {
        const draftIds = new Set(context.draftClasses.map((row) => row.id));
        return !draftIds.has(item.id);
      }) : context.existing,
      events: context.events,
      availability: context.availability,
    });

    const draft = await ensureDraftVersion(workspace.id, identity.id);
    const keep = parsed.data.replaceExisting
      ? []
      : context.draftClasses.map((item) => ({
          courseOfferingId: item.course_offering_id,
          courseId: item.course_id,
          teacherId: item.teacher_id,
          sectionId: item.section_id,
          classroomId: item.classroom_id,
          dayOfWeek: item.day_of_week,
          startTime: item.start_time,
          endTime: item.end_time,
          source: item.source,
          warningCodes: item.warning_codes,
        }));

    await replaceDraftClasses(draft.id, [
      ...keep,
      ...result.assignments.map((item) => ({
        courseOfferingId: item.courseOfferingId,
        courseId: item.courseId,
        teacherId: item.teacherId,
        sectionId: item.sectionId,
        classroomId: item.classroomId,
        dayOfWeek: item.dayOfWeek,
        startTime: item.startTime,
        endTime: item.endTime,
        source: "generated" as const,
        warningCodes: item.warningCodes,
      })),
    ]);

    await saveGenerationMeta(draft.id, {
      stats: result.stats,
      unscheduled: result.unscheduled,
      reasons: result.reasons,
      generated_at: new Date().toISOString(),
    });

    revalidateTimetable(slug);
    return ok({
      placed: result.stats.placed,
      requested: result.stats.requested,
      unscheduled: result.unscheduled,
      reasons: result.reasons,
    });
  } catch (error) {
    return fromUnknown(error, "Timetable generation failed.");
  }
}

export async function publishTimetableAction(slug: string) {
  try {
    const workspace = await getWorkspaceBySlug(slug);
    if (!workspace) return { ok: false as const, error: "Workspace not found." };
    const identity = await getDevIdentity();
    const context = await loadSchedulingContext(workspace);
    if (!context.draft) return { ok: false as const, error: "There is no draft timetable to publish." };
    if (context.draftClasses.length === 0) {
      return { ok: false as const, error: "The draft timetable is empty." };
    }
    for (const item of context.draftClasses) {
      const conflicts = validateCandidate(
        {
          id: item.id,
          teacherId: item.teacher_id,
          sectionId: item.section_id,
          classroomId: item.classroom_id,
          courseId: item.course_id,
          dayOfWeek: item.day_of_week,
          startTime: item.start_time,
          endTime: item.end_time,
        },
        {
          ...context,
          existing: context.existing.filter((row) => row.id !== item.id),
        },
      ).filter((conflict) => conflict.severity === "hard");
      if (conflicts.length > 0) {
        return { ok: false as const, error: conflicts[0].message };
      }
    }
    await publishTimetableVersion(context.draft.id, identity.id);
    revalidateTimetable(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not publish the timetable.");
  }
}
