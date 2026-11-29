import { listClassrooms } from "@/lib/db/classrooms";
import { listCourses, listOfferings } from "@/lib/db/courses";
import { listUpcomingEvents } from "@/lib/db/events";
import { listRequests } from "@/lib/db/requests";
import { listSections } from "@/lib/db/sections";
import { listTeachers } from "@/lib/db/teachers";
import {
  getDraftVersion,
  getPublishedVersion,
  listScheduledClasses,
} from "@/lib/db/timetable";
import type { WorkspaceWithRelations } from "@/types/database";

export async function getOverviewData(workspace: WorkspaceWithRelations) {
  const [
    teachers,
    courses,
    sections,
    classrooms,
    offerings,
    draft,
    published,
    events,
    requests,
  ] = await Promise.all([
    listTeachers(workspace.id),
    listCourses(workspace.id),
    listSections(workspace.id),
    listClassrooms(workspace.institution_id),
    listOfferings(workspace.id),
    getDraftVersion(workspace.id),
    getPublishedVersion(workspace.id),
    listUpcomingEvents(workspace.id, workspace.institution_id),
    listRequests(workspace.id),
  ]);

  const draftClasses = draft ? await listScheduledClasses(draft.id) : [];
  const publishedClasses = published ? await listScheduledClasses(published.id) : [];
  const unassignedTeachers = offerings.filter((item) => !item.teacher_id);
  const unscheduledOfferings = offerings.filter(
    (offering) =>
      !draftClasses.some((item) => item.course_offering_id === offering.id) &&
      !publishedClasses.some((item) => item.course_offering_id === offering.id),
  );
  const pendingRequests = requests.filter((item) => item.status === "pending");

  return {
    counts: {
      teachers: teachers.length,
      courses: courses.length,
      sections: sections.length,
      classrooms: classrooms.length,
    },
    draft,
    published,
    draftClassCount: draftClasses.length,
    publishedClassCount: publishedClasses.length,
    unassignedTeachers,
    unscheduledOfferings,
    pendingRequests,
    events,
  };
}
