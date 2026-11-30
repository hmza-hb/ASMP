import { listClassrooms } from "@/lib/db/classrooms";
import { listCourses } from "@/lib/db/courses";
import { listEvents } from "@/lib/db/events";
import { listSections } from "@/lib/db/sections";
import { listTeacherAvailability, listTeachers } from "@/lib/db/teachers";
import {
  getDraftVersion,
  listPublishedClassroomOccupancy,
  listScheduledClasses,
} from "@/lib/db/timetable";
import type { ScheduledClass, WorkspaceWithRelations } from "@/types/database";

export async function loadSchedulingContext(
  workspace: WorkspaceWithRelations,
  options?: { excludeClassId?: string },
) {
  const settings = workspace.settings;
  if (!settings) {
    throw new Error("Workspace academic configuration is missing.");
  }

  const [teachers, sections, classrooms, courses, events, draft] = await Promise.all([
    listTeachers(workspace.id),
    listSections(workspace.id),
    listClassrooms(workspace.institution_id),
    listCourses(workspace.id),
    listEvents(workspace.id, workspace.institution_id),
    getDraftVersion(workspace.id),
  ]);

  const draftClasses = draft ? await listScheduledClasses(draft.id) : [];
  const foreignOccupancy = await listPublishedClassroomOccupancy(workspace.id);
  const existing: ScheduledClass[] = [
    ...draftClasses.filter((item) => item.id !== options?.excludeClassId),
    ...foreignOccupancy,
  ];
  const availability = await listTeacherAvailability(teachers.map((item) => item.id));

  return {
    settings,
    teachers,
    sections,
    classrooms,
    courses,
    events,
    availability,
    existing,
    draft,
    draftClasses,
  };
}
