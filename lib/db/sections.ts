import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { SectionInput } from "@/lib/validators/schemas";
import type { Program, Section, Semester } from "@/types/database";

export async function listSections(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("sections")
    .select("*, semester:semesters(*), program:programs(*)")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("name");
  throwIfError(error);
  return (data ?? []) as Array<Section & { semester: Semester; program: Program }>;
}

export async function getSection(id: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("sections")
    .select("*, semester:semesters(*), program:programs(*)")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as (Section & { semester: Semester; program: Program }) | null;
}

export async function createSection(workspaceId: string, input: SectionInput) {
  const supabase = await createServerSupabase();
  const studentCount =
    input.studentCount === "" || input.studentCount === undefined
      ? null
      : Number(input.studentCount);
  const { data, error } = await supabase
    .from("sections")
    .insert({
      workspace_id: workspaceId,
      semester_id: input.semesterId,
      program_id: input.programId,
      name: input.name.trim(),
      capacity: input.capacity,
      student_count: studentCount,
    })
    .select("*")
    .single();
  throwIfError(error);
  return data as Section;
}

export async function updateSection(id: string, input: SectionInput) {
  const supabase = await createServerSupabase();
  const studentCount =
    input.studentCount === "" || input.studentCount === undefined
      ? null
      : Number(input.studentCount);
  const { data, error } = await supabase
    .from("sections")
    .update({
      semester_id: input.semesterId,
      program_id: input.programId,
      name: input.name.trim(),
      capacity: input.capacity,
      student_count: studentCount,
    })
    .eq("id", id)
    .select("*")
    .single();
  throwIfError(error);
  return data as Section;
}

export async function deleteSection(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("sections")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  throwIfError(error);
}
