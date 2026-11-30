import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";

const CLASS_SELECT = `
  id,
  day_of_week,
  start_time,
  end_time,
  teacher_id,
  section_id,
  classroom_id,
  course_id,
  course:courses(id, code, title, course_type),
  teacher:teachers(id, full_name),
  section:sections(id, name),
  classroom:classrooms(id, name, building, floor, room_type)
`;

export type ClassView = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  teacher_id: string;
  section_id: string;
  classroom_id: string;
  course_id: string;
  course: { id: string; code: string; title: string; course_type: string } | null;
  teacher: { id: string; full_name: string } | null;
  section: { id: string; name: string } | null;
  classroom: {
    id: string;
    name: string;
    building: string;
    floor: string;
    room_type: string;
  } | null;
};

export async function getPublishedVersionId(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("timetable_versions")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data?.id as string | undefined) ?? null;
}

export async function listPublishedClasses(workspaceId: string) {
  const versionId = await getPublishedVersionId(workspaceId);
  if (!versionId) return [] as ClassView[];
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("scheduled_classes")
    .select(CLASS_SELECT)
    .eq("timetable_version_id", versionId)
    .is("deleted_at", null)
    .order("day_of_week")
    .order("start_time");
  throwIfError(error);
  return (data ?? []) as unknown as ClassView[];
}

export async function listSectionClasses(workspaceId: string, sectionId: string) {
  const classes = await listPublishedClasses(workspaceId);
  return classes.filter((item) => item.section_id === sectionId);
}

export async function listTeacherClasses(workspaceId: string, teacherId: string) {
  const classes = await listPublishedClasses(workspaceId);
  return classes.filter((item) => item.teacher_id === teacherId);
}

export async function listUpcomingEvents(workspaceId: string, institutionId?: string | null) {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("events")
    .select("id, title, starts_at, ends_at, venue, event_type, visibility")
    .is("deleted_at", null)
    .gte("ends_at", new Date().toISOString())
    .order("starts_at")
    .limit(6);
  if (institutionId) {
    query = query.or(`workspace_id.eq.${workspaceId},visibility.eq.university`);
  } else {
    query = query.eq("workspace_id", workspaceId);
  }
  const { data, error } = await query;
  throwIfError(error);
  return data ?? [];
}

export async function listClassrooms(institutionId?: string | null) {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("classrooms")
    .select("id, name, building, floor, room_type")
    .is("deleted_at", null)
    .order("building")
    .order("name");
  if (institutionId) query = query.eq("institution_id", institutionId);
  const { data, error } = await query;
  throwIfError(error);
  return data ?? [];
}
