import { emptyToNull, throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { TeacherInput } from "@/lib/validators/schemas";
import type { Course, CourseOffering, Teacher, TeacherAvailability } from "@/types/database";

export async function listTeachers(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("teachers")
    .select("*")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("full_name");
  throwIfError(error);
  return (data ?? []) as Teacher[];
}

export async function getTeacher(id: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("teachers")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as Teacher | null;
}

export async function getTeacherAvailability(teacherId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("teacher_availability")
    .select("*")
    .eq("teacher_id", teacherId)
    .order("day_of_week");
  throwIfError(error);
  return (data ?? []) as TeacherAvailability[];
}

export async function listTeacherAvailability(teacherIds: string[]) {
  if (teacherIds.length === 0) return [] as TeacherAvailability[];
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("teacher_availability")
    .select("*")
    .in("teacher_id", teacherIds);
  throwIfError(error);
  return (data ?? []) as TeacherAvailability[];
}

export async function createTeacher(workspaceId: string, departmentId: string, input: TeacherInput) {
  const supabase = await createServerSupabase();
  const officialEmail = input.officialEmail.trim().toLowerCase();
  const row = {
    full_name: input.fullName.trim(),
    official_email: officialEmail,
    designation: input.designation?.trim() || "Lecturer",
    qualification: input.qualification?.trim() || "—",
    phone: emptyToNull(input.phone),
    avatar_url: emptyToNull(input.avatarUrl),
    employment_status: input.employmentStatus,
  };

  const { data: matches, error: matchError } = await supabase
    .from("teachers")
    .select("id, deleted_at")
    .eq("workspace_id", workspaceId)
    .ilike("official_email", officialEmail);
  throwIfError(matchError);

  const active = (matches ?? []).find((item) => item.deleted_at === null);
  if (active) {
    throw new Error("A teacher with this official email already exists in this workspace.");
  }

  const archived = (matches ?? []).find((item) => item.deleted_at !== null);

  if (archived?.id) {
    const { data, error } = await supabase
      .from("teachers")
      .update({
        ...row,
        department_id: departmentId,
        deleted_at: null,
        claimed_at: null,
      })
      .eq("id", archived.id)
      .select("*")
      .single();
    throwIfError(error);
    return data as Teacher;
  }

  const { data, error } = await supabase
    .from("teachers")
    .insert({
      workspace_id: workspaceId,
      department_id: departmentId,
      ...row,
    })
    .select("*")
    .single();
  throwIfError(error);
  return data as Teacher;
}

export async function updateTeacher(id: string, input: TeacherInput) {
  const supabase = await createServerSupabase();
  const officialEmail = input.officialEmail.trim().toLowerCase();

  const { data: self, error: selfError } = await supabase
    .from("teachers")
    .select("workspace_id")
    .eq("id", id)
    .single();
  throwIfError(selfError);
  if (!self?.workspace_id) {
    throw new Error("Teacher not found.");
  }

  const { data: conflict, error: conflictError } = await supabase
    .from("teachers")
    .select("id")
    .eq("workspace_id", self.workspace_id)
    .ilike("official_email", officialEmail)
    .is("deleted_at", null)
    .neq("id", id)
    .maybeSingle();
  throwIfError(conflictError);
  if (conflict) {
    throw new Error("Another teacher in this workspace already uses this official email.");
  }

  const { data, error } = await supabase
    .from("teachers")
    .update({
      full_name: input.fullName.trim(),
      official_email: officialEmail,
      designation: input.designation?.trim() || "Lecturer",
      qualification: input.qualification?.trim() || "—",
      phone: emptyToNull(input.phone),
      avatar_url: emptyToNull(input.avatarUrl),
      employment_status: input.employmentStatus,
    })
    .eq("id", id)
    .select("*")
    .single();
  throwIfError(error);
  return data as Teacher;
}

export async function deleteTeacher(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("teachers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  throwIfError(error);
}

export async function replaceTeacherAvailability(
  teacherId: string,
  windows: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isAvailable: boolean;
  }>,
) {
  const supabase = await createServerSupabase();
  const { error: deleteError } = await supabase
    .from("teacher_availability")
    .delete()
    .eq("teacher_id", teacherId);
  throwIfError(deleteError);
  if (windows.length === 0) return;
  const { error } = await supabase.from("teacher_availability").insert(
    windows.map((item) => ({
      teacher_id: teacherId,
      day_of_week: item.dayOfWeek,
      start_time: item.startTime,
      end_time: item.endTime,
      is_available: item.isAvailable,
    })),
  );
  throwIfError(error);
}

export async function getTeacherAssignments(teacherId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("course_offerings")
    .select("*, course:courses(*), section:sections(*)")
    .eq("teacher_id", teacherId)
    .is("deleted_at", null);
  throwIfError(error);
  return (data ?? []) as Array<CourseOffering & { course: Course; section: { id: string; name: string } }>;
}
