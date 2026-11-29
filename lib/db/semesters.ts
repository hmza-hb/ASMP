import { emptyToNull, throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { SemesterInput } from "@/lib/validators/schemas";
import type { Program, Semester } from "@/types/database";

export async function listSemesters(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("semesters")
    .select("*, program:programs(*)")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("number");
  throwIfError(error);
  return (data ?? []) as Array<Semester & { program: Program }>;
}

export async function getSemester(id: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("semesters")
    .select("*, program:programs(*)")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as (Semester & { program: Program }) | null;
}

export async function createSemester(
  workspaceId: string,
  academicYearId: string,
  input: SemesterInput,
) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("semesters")
    .insert({
      workspace_id: workspaceId,
      academic_year_id: academicYearId,
      program_id: input.programId,
      academic_term_id: emptyToNull(input.academicTermId),
      number: input.number,
      name: input.name,
      semester_type: input.semesterType,
    })
    .select("*")
    .single();
  throwIfError(error);
  return data as Semester;
}

export async function updateSemester(id: string, input: SemesterInput) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("semesters")
    .update({
      program_id: input.programId,
      academic_term_id: emptyToNull(input.academicTermId),
      number: input.number,
      name: input.name,
      semester_type: input.semesterType,
    })
    .eq("id", id)
    .select("*")
    .single();
  throwIfError(error);
  return data as Semester;
}

export async function deleteSemester(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("semesters")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  throwIfError(error);
}
