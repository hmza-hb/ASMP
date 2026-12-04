import { listClassrooms } from "@/lib/db/classrooms";
import { listCourses } from "@/lib/db/courses";
import { listEvents } from "@/lib/db/events";
import { listSections } from "@/lib/db/sections";
import { listTeacherAvailability, listTeachers } from "@/lib/db/teachers";
import { getDisplayTimetable, listPublishedClassroomOccupancy } from "@/lib/db/timetable";
import type { ScheduledClass, WorkspaceWithRelations } from "@/types/database";

export async function loadSchedulingContext(
  workspace: WorkspaceWithRelations,
  options?: { excludeClassId?: string },
) {
  const settings = workspace.settings;
  if (!settings) {
    throw new Error("Workspace academic configuration is missing.");
  }

  const [teachers, sections, classrooms, courses, events, display] = await Promise.all([
    listTeachers(workspace.id),
    listSections(workspace.id),
    listClassrooms(workspace.institution_id),
    listCourses(workspace.id),
    listEvents(workspace.id, workspace.institution_id),
    getDisplayTimetable(workspace.id),
  ]);

  const workspaceClasses = display.classes;
  const foreignOccupancy = await listPublishedClassroomOccupancy(workspace.id);
  const existing: ScheduledClass[] = [
    ...workspaceClasses.filter((item) => item.id !== options?.excludeClassId),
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
    draft: display.draft,
    draftClasses: workspaceClasses,
  };
}
