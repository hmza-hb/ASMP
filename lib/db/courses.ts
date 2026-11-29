import { emptyToNull, throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { CourseInput, OfferingInput } from "@/lib/validators/schemas";
import type {
  Course,
  CourseOffering,
  CourseOfferingView,
  Semester,
  Teacher,
} from "@/types/database";

export async function listCourses(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("code");
  throwIfError(error);
  return (data ?? []) as Course[];
}

export async function getCourse(id: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as Course | null;
}

export async function getCourseSemesterIds(courseId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("course_semester_links")
    .select("semester_id")
    .eq("course_id", courseId);
  throwIfError(error);
  return (data ?? []).map((row) => row.semester_id as string);
}

export async function createCourse(workspaceId: string, departmentId: string, input: CourseInput) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("courses")
    .insert({
      workspace_id: workspaceId,
      department_id: departmentId,
      code: input.code.trim(),
      title: input.title.trim(),
      credit_hours: input.creditHours,
      course_type: input.courseType,
      description: emptyToNull(input.description),
      default_duration_minutes: input.defaultDurationMinutes,
      weekly_sessions: input.weeklySessions,
      required_room_type: emptyToNull(input.requiredRoomType),
    })
    .select("*")
    .single();
  throwIfError(error);
  const course = data as Course;
  if (input.semesterIds.length > 0) {
    const { error: linkError } = await supabase.from("course_semester_links").insert(
      input.semesterIds.map((semesterId) => ({
        course_id: course.id,
        semester_id: semesterId,
      })),
    );
    throwIfError(linkError);
  }
  return course;
}

export async function updateCourse(id: string, input: CourseInput) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("courses")
    .update({
      code: input.code.trim(),
      title: input.title.trim(),
      credit_hours: input.creditHours,
      course_type: input.courseType,
      description: emptyToNull(input.description),
      default_duration_minutes: input.defaultDurationMinutes,
      weekly_sessions: input.weeklySessions,
      required_room_type: emptyToNull(input.requiredRoomType),
    })
    .eq("id", id)
    .select("*")
    .single();
  throwIfError(error);
  const { error: deleteError } = await supabase
    .from("course_semester_links")
    .delete()
    .eq("course_id", id);
  throwIfError(deleteError);
  if (input.semesterIds.length > 0) {
    const { error: linkError } = await supabase.from("course_semester_links").insert(
      input.semesterIds.map((semesterId) => ({
        course_id: id,
        semester_id: semesterId,
      })),
    );
    throwIfError(linkError);
  }
  return data as Course;
}

export async function deleteCourse(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("courses")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  throwIfError(error);
}

export async function listOfferings(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("course_offerings")
    .select(
      `
      *,
      course:courses(*),
      section:sections(*),
      teacher:teachers(*),
      semester:semesters(*)
    `,
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at");
  throwIfError(error);
  return (data ?? []) as CourseOfferingView[];
}

export async function upsertOffering(workspaceId: string, input: OfferingInput) {
  const supabase = await createServerSupabase();
  const payload = {
    workspace_id: workspaceId,
    course_id: input.courseId,
    semester_id: input.semesterId,
    section_id: input.sectionId,
    teacher_id: emptyToNull(input.teacherId),
    weekly_sessions: input.weeklySessions,
    duration_minutes: input.durationMinutes,
    deleted_at: null,
  };
  const { data: existing, error: lookupError } = await supabase
    .from("course_offerings")
    .select("id")
    .eq("section_id", input.sectionId)
    .eq("course_id", input.courseId)
    .maybeSingle();
  throwIfError(lookupError);
  if (existing) {
    const { data, error } = await supabase
      .from("course_offerings")
      .update(payload)
      .eq("id", existing.id)
      .select("*")
      .single();
    throwIfError(error);
    return data as CourseOffering;
  }
  const { data, error } = await supabase.from("course_offerings").insert(payload).select("*").single();
  throwIfError(error);
  return data as CourseOffering;
}

export async function deleteOffering(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("course_offerings")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  throwIfError(error);
}

export async function getCourseOfferings(courseId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("course_offerings")
    .select("*, section:sections(*), teacher:teachers(*), semester:semesters(*)")
    .eq("course_id", courseId)
    .is("deleted_at", null);
  throwIfError(error);
  return (data ?? []) as Array<
    CourseOffering & {
      section: { id: string; name: string };
      teacher: Teacher | null;
      semester: Semester;
    }
  >;
}
