import { listClassrooms } from "@/lib/db/classrooms";
import { listCourses } from "@/lib/db/courses";
import { listEvents } from "@/lib/db/events";
import { listSections } from "@/lib/db/sections";
import { listTeachers } from "@/lib/db/teachers";
import type { WorkspaceWithRelations } from "@/types/database";

export type SearchHit = {
  id: string;
  type: "teacher" | "course" | "section" | "classroom" | "event";
  title: string;
  subtitle: string;
  href: string;
};

export async function searchWorkspace(workspace: WorkspaceWithRelations, query: string) {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [] as SearchHit[];
  const base = `/w/${workspace.slug}`;
  const [teachers, courses, sections, classrooms, events] = await Promise.all([
    listTeachers(workspace.id),
    listCourses(workspace.id),
    listSections(workspace.id),
    listClassrooms(workspace.institution_id),
    listEvents(workspace.id, workspace.institution_id),
  ]);

  const hits: SearchHit[] = [];
  for (const teacher of teachers) {
    if (
      teacher.full_name.toLowerCase().includes(q) ||
      teacher.official_email.toLowerCase().includes(q)
    ) {
      hits.push({
        id: teacher.id,
        type: "teacher",
        title: teacher.full_name,
        subtitle: teacher.designation,
        href: `${base}/teachers/${teacher.id}`,
      });
    }
  }
  for (const course of courses) {
    if (
      course.code.toLowerCase().includes(q) ||
      course.title.toLowerCase().includes(q)
    ) {
      hits.push({
        id: course.id,
        type: "course",
        title: `${course.code} ${course.title}`,
        subtitle: course.course_type,
        href: `${base}/courses/${course.id}`,
      });
    }
  }
  for (const section of sections) {
    if (section.name.toLowerCase().includes(q)) {
      hits.push({
        id: section.id,
        type: "section",
        title: section.name,
        subtitle: `Capacity ${section.capacity}`,
        href: `${base}/sections/${section.id}`,
      });
    }
  }
  for (const classroom of classrooms) {
    if (
      classroom.name.toLowerCase().includes(q) ||
      classroom.building.toLowerCase().includes(q)
    ) {
      hits.push({
        id: classroom.id,
        type: "classroom",
        title: classroom.name,
        subtitle: `${classroom.building} / ${classroom.room_type.replaceAll("_", " ")}`,
        href: `${base}/classrooms/${classroom.id}`,
      });
    }
  }
  for (const event of events) {
    if (event.title.toLowerCase().includes(q)) {
      hits.push({
        id: event.id,
        type: "event",
        title: event.title,
        subtitle: event.event_type.replaceAll("_", " "),
        href: `${base}/events`,
      });
    }
  }
  return hits.slice(0, 12);
}
