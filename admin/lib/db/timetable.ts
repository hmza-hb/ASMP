import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type {
  ScheduledClass,
  ScheduledClassView,
  TimetableVersion,
} from "@/types/database";

const CLASS_SELECT = `
  *,
  course:courses(id, code, title, course_type),
  teacher:teachers(id, full_name),
  section:sections(id, name),
  classroom:classrooms(id, name, capacity, room_type)
`;

export async function listTimetableVersions(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("timetable_versions")
    .select("*")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  throwIfError(error);
  return (data ?? []) as TimetableVersion[];
}

export async function getDraftVersion(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("timetable_versions")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("status", "draft")
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as TimetableVersion | null;
}

export async function getPublishedVersion(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("timetable_versions")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as TimetableVersion | null;
}

export async function ensureDraftVersion(workspaceId: string, actorId: string) {
  const existing = await getDraftVersion(workspaceId);
  if (existing) return existing;
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("timetable_versions")
    .insert({
      workspace_id: workspaceId,
      label: "Draft timetable",
      status: "draft",
      generation_meta: {},
    })
    .select("*")
    .single();
  throwIfError(error);
  await supabase.from("audit_logs").insert({
    workspace_id: workspaceId,
    actor_id: actorId,
    action: "create_draft_timetable",
    entity_type: "timetable_version",
    entity_id: (data as TimetableVersion).id,
  });
  return data as TimetableVersion;
}

export async function listScheduledClasses(versionId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("scheduled_classes")
    .select(CLASS_SELECT)
    .eq("timetable_version_id", versionId)
    .is("deleted_at", null)
    .order("day_of_week")
    .order("start_time");
  throwIfError(error);
  return (data ?? []) as ScheduledClassView[];
}

export async function listPublishedClassroomOccupancy(excludeWorkspaceId: string) {
  const supabase = await createServerSupabase();
  const { data: versions, error: versionError } = await supabase
    .from("timetable_versions")
    .select("id")
    .neq("workspace_id", excludeWorkspaceId)
    .in("status", ["draft", "published"])
    .is("deleted_at", null);
  throwIfError(versionError);
  const ids = (versions ?? []).map((row) => row.id as string);
  if (ids.length === 0) return [] as ScheduledClass[];
  const { data, error } = await supabase
    .from("scheduled_classes")
    .select("*")
    .in("timetable_version_id", ids)
    .is("deleted_at", null);
  throwIfError(error);
  return (data ?? []) as ScheduledClass[];
}

export async function insertScheduledClass(values: {
  timetableVersionId: string;
  courseOfferingId: string;
  courseId: string;
  teacherId: string;
  sectionId: string;
  classroomId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  source: "manual" | "generated";
  warningCodes?: string[];
}) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("scheduled_classes")
    .insert({
      timetable_version_id: values.timetableVersionId,
      course_offering_id: values.courseOfferingId,
      course_id: values.courseId,
      teacher_id: values.teacherId,
      section_id: values.sectionId,
      classroom_id: values.classroomId,
      day_of_week: values.dayOfWeek,
      start_time: values.startTime,
      end_time: values.endTime,
      source: values.source,
      warning_codes: values.warningCodes ?? [],
    })
    .select(CLASS_SELECT)
    .single();
  throwIfError(error);
  return data as ScheduledClassView;
}

export async function updateScheduledClass(
  id: string,
  values: Partial<{
    teacherId: string;
    classroomId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>,
) {
  const supabase = await createServerSupabase();
  const payload: Record<string, unknown> = {};
  if (values.teacherId) payload.teacher_id = values.teacherId;
  if (values.classroomId) payload.classroom_id = values.classroomId;
  if (values.dayOfWeek) payload.day_of_week = values.dayOfWeek;
  if (values.startTime) payload.start_time = values.startTime;
  if (values.endTime) payload.end_time = values.endTime;
  const { data, error } = await supabase
    .from("scheduled_classes")
    .update(payload)
    .eq("id", id)
    .select(CLASS_SELECT)
    .single();
  throwIfError(error);
  return data as ScheduledClassView;
}

export async function deleteScheduledClass(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("scheduled_classes").delete().eq("id", id);
  throwIfError(error);
}

export async function replaceDraftClasses(
  versionId: string,
  rows: Array<{
    courseOfferingId: string;
    courseId: string;
    teacherId: string;
    sectionId: string;
    classroomId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    source: "manual" | "generated";
    warningCodes: string[];
  }>,
) {
  const supabase = await createServerSupabase();
  const { error: deleteError } = await supabase
    .from("scheduled_classes")
    .delete()
    .eq("timetable_version_id", versionId);
  throwIfError(deleteError);
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("scheduled_classes")
    .insert(
      rows.map((row) => ({
        timetable_version_id: versionId,
        course_offering_id: row.courseOfferingId,
        course_id: row.courseId,
        teacher_id: row.teacherId,
        section_id: row.sectionId,
        classroom_id: row.classroomId,
        day_of_week: row.dayOfWeek,
        start_time: row.startTime,
        end_time: row.endTime,
        source: row.source,
        warning_codes: row.warningCodes,
      })),
    )
    .select(CLASS_SELECT);
  throwIfError(error);
  return (data ?? []) as ScheduledClassView[];
}

export async function saveGenerationMeta(
  versionId: string,
  meta: Record<string, unknown>,
) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("timetable_versions")
    .update({ generation_meta: meta, label: "Generated draft" })
    .eq("id", versionId);
  throwIfError(error);
}

export async function publishTimetableVersion(versionId: string, publisherId: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("publish_timetable_version", {
    p_version_id: versionId,
    p_publisher_id: publisherId,
  });
  throwIfError(error);
}

export async function listClassesForClassroom(classroomId: string) {
  const supabase = await createServerSupabase();
  const { data: versions, error: versionError } = await supabase
    .from("timetable_versions")
    .select("id, status, workspace_id")
    .in("status", ["draft", "published"])
    .is("deleted_at", null);
  throwIfError(versionError);
  const ids = (versions ?? []).map((row) => row.id as string);
  if (ids.length === 0) return [] as ScheduledClassView[];
  const { data, error } = await supabase
    .from("scheduled_classes")
    .select(CLASS_SELECT)
    .eq("classroom_id", classroomId)
    .in("timetable_version_id", ids)
    .is("deleted_at", null)
    .order("day_of_week")
    .order("start_time");
  throwIfError(error);
  return (data ?? []) as ScheduledClassView[];
}
