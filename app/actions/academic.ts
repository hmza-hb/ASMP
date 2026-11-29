"use server";

import { revalidatePath } from "next/cache";
import {
  createClassroom,
  deleteClassroom,
  updateClassroom,
} from "@/lib/db/classrooms";
import {
  createCourse,
  deleteCourse,
  deleteOffering,
  updateCourse,
  upsertOffering,
} from "@/lib/db/courses";
import {
  createSection,
  deleteSection,
  updateSection,
} from "@/lib/db/sections";
import {
  createSemester,
  deleteSemester,
  updateSemester,
} from "@/lib/db/semesters";
import { createTeacherInvite } from "@/lib/db/teacher-invites";
import {
  createTeacher,
  deleteTeacher,
  replaceTeacherAvailability,
  updateTeacher,
} from "@/lib/db/teachers";
import { fromUnknown, ok } from "@/lib/result";
import { getDevIdentity } from "@/lib/session/dev-identity";
import { uploadTeacherAvatar } from "@/lib/storage/teacher-avatar";
import {
  classroomSchema,
  courseSchema,
  offeringSchema,
  sectionSchema,
  semesterSchema,
  teacherAvailabilitySchema,
  teacherSchema,
} from "@/lib/validators/schemas";

function revalidateAcademic(slug: string) {
  revalidatePath(`/w/${slug}`);
  revalidatePath(`/w/${slug}/teachers`);
  revalidatePath(`/w/${slug}/courses`);
  revalidatePath(`/w/${slug}/semesters`);
  revalidatePath(`/w/${slug}/sections`);
  revalidatePath(`/w/${slug}/classrooms`);
  revalidatePath(`/w/${slug}/timetable`);
}

export async function saveTeacherAction(formData: FormData) {
  const workspaceId = formData.get("workspaceId")?.toString();
  const departmentId = formData.get("departmentId")?.toString();
  const slug = formData.get("slug")?.toString();
  if (!workspaceId || !departmentId || !slug) {
    return { ok: false as const, error: "Missing workspace context." };
  }

  const teacherId = formData.get("teacherId")?.toString() || undefined;
  const raw = formData.get("payload");
  if (typeof raw !== "string") {
    return { ok: false as const, error: "Invalid teacher payload." };
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return { ok: false as const, error: "Invalid teacher payload." };
  }

  const parsed = teacherSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid teacher." };
  }

  const avatarEntry = formData.get("avatar");
  const avatarFile =
    avatarEntry instanceof File && avatarEntry.size > 0 ? avatarEntry : null;

  try {
    let teacher = teacherId
      ? await updateTeacher(teacherId, parsed.data)
      : await createTeacher(workspaceId, departmentId, parsed.data);

    if (avatarFile) {
      const avatarUrl = await uploadTeacherAvatar(workspaceId, teacher.id, avatarFile);
      teacher = await updateTeacher(teacher.id, { ...parsed.data, avatarUrl });
    }

    let inviteUrl: string | null = null;
    let inviteExpiresAt: string | null = null;
    if (!teacherId) {
      const identity = await getDevIdentity();
      const invite = await createTeacherInvite({
        teacherId: teacher.id,
        workspaceId,
        createdBy: identity.id,
      });
      inviteUrl = invite.inviteUrl;
      inviteExpiresAt = invite.expiresAt;
    }

    revalidateAcademic(slug);
    if (teacherId) {
      revalidatePath(`/w/${slug}/teachers/${teacherId}`);
    }
    return ok({ teacher, inviteUrl, inviteExpiresAt });
  } catch (error) {
    return fromUnknown(error, "Could not save teacher.");
  }
}

export async function deleteTeacherAction(id: string, slug: string) {
  try {
    await deleteTeacher(id);
    revalidateAcademic(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not delete teacher.");
  }
}

export async function saveTeacherAvailabilityAction(
  teacherId: string,
  slug: string,
  input: unknown,
) {
  const parsed = teacherAvailabilitySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid availability." };
  }
  try {
    await replaceTeacherAvailability(teacherId, parsed.data.windows);
    revalidateAcademic(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not save availability.");
  }
}

export async function saveCourseAction(
  workspaceId: string,
  departmentId: string,
  slug: string,
  input: unknown,
  courseId?: string,
) {
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid course." };
  }
  try {
    const course = courseId
      ? await updateCourse(courseId, parsed.data)
      : await createCourse(workspaceId, departmentId, parsed.data);
    revalidateAcademic(slug);
    return ok(course);
  } catch (error) {
    return fromUnknown(error, "Could not save course.");
  }
}

export async function deleteCourseAction(id: string, slug: string) {
  try {
    await deleteCourse(id);
    revalidateAcademic(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not delete course.");
  }
}

export async function saveOfferingAction(workspaceId: string, slug: string, input: unknown) {
  const parsed = offeringSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid assignment." };
  }
  try {
    const offering = await upsertOffering(workspaceId, parsed.data);
    revalidateAcademic(slug);
    return ok(offering);
  } catch (error) {
    return fromUnknown(error, "Could not save course assignment.");
  }
}

export async function deleteOfferingAction(id: string, slug: string) {
  try {
    await deleteOffering(id);
    revalidateAcademic(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not remove assignment.");
  }
}

export async function saveSemesterAction(
  workspaceId: string,
  academicYearId: string,
  slug: string,
  input: unknown,
  semesterId?: string,
) {
  const parsed = semesterSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid semester." };
  }
  try {
    const semester = semesterId
      ? await updateSemester(semesterId, parsed.data)
      : await createSemester(workspaceId, academicYearId, parsed.data);
    revalidateAcademic(slug);
    return ok(semester);
  } catch (error) {
    return fromUnknown(error, "Could not save semester.");
  }
}

export async function deleteSemesterAction(id: string, slug: string) {
  try {
    await deleteSemester(id);
    revalidateAcademic(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not delete semester.");
  }
}

export async function saveSectionAction(workspaceId: string, slug: string, input: unknown, sectionId?: string) {
  const parsed = sectionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid section." };
  }
  try {
    const section = sectionId
      ? await updateSection(sectionId, parsed.data)
      : await createSection(workspaceId, parsed.data);
    revalidateAcademic(slug);
    return ok(section);
  } catch (error) {
    return fromUnknown(error, "Could not save section.");
  }
}

export async function deleteSectionAction(id: string, slug: string) {
  try {
    await deleteSection(id);
    revalidateAcademic(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not delete section.");
  }
}

export async function saveClassroomAction(
  institutionId: string,
  slug: string,
  input: unknown,
  classroomId?: string,
) {
  const parsed = classroomSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid classroom." };
  }
  try {
    const classroom = classroomId
      ? await updateClassroom(classroomId, parsed.data)
      : await createClassroom(institutionId, parsed.data);
    revalidateAcademic(slug);
    return ok(classroom);
  } catch (error) {
    return fromUnknown(error, "Could not save classroom.");
  }
}

export async function deleteClassroomAction(id: string, slug: string) {
  try {
    await deleteClassroom(id);
    revalidateAcademic(slug);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not delete classroom.");
  }
}
