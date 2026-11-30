import { createServerSupabase } from "@/lib/supabase/server";
import { throwIfError } from "@/lib/db/errors";
import type {
  AcademicTerm,
  AcademicYear,
  Department,
  Institution,
  Program,
} from "@/types/database";

export async function getInstitutions() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("institutions")
    .select("*")
    .is("deleted_at", null)
    .order("name");
  throwIfError(error);
  return (data ?? []) as Institution[];
}

export async function getDepartments(institutionId?: string) {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("departments")
    .select("*")
    .is("deleted_at", null)
    .order("name");
  if (institutionId) query = query.eq("institution_id", institutionId);
  const { data, error } = await query;
  throwIfError(error);
  return (data ?? []) as Department[];
}

export async function getAcademicYears(institutionId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("academic_years")
    .select("*")
    .eq("institution_id", institutionId)
    .is("deleted_at", null)
    .order("starts_on", { ascending: false });
  throwIfError(error);
  return (data ?? []) as AcademicYear[];
}

export async function getAcademicTerms(academicYearId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("academic_terms")
    .select("*")
    .eq("academic_year_id", academicYearId)
    .is("deleted_at", null)
    .order("starts_on");
  throwIfError(error);
  return (data ?? []) as AcademicTerm[];
}

export async function getPrograms(departmentId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("programs")
    .select("*")
    .eq("department_id", departmentId)
    .is("deleted_at", null)
    .order("name");
  throwIfError(error);
  return (data ?? []) as Program[];
}
