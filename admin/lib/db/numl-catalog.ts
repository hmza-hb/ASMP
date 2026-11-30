import { addDays, format, parseISO } from "date-fns";
import { getNumlAcademicYear } from "@/lib/data/academic-years";
import { DEPARTMENT_MASTER } from "@/lib/data/departments";
import { INSTITUTION_MASTER } from "@/lib/data/institutions";
import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";

export async function ensureNumlCatalog(input: {
  campusCity: string;
  departmentSlug: string;
  academicYearKey: string;
}) {
  const yearMaster = getNumlAcademicYear(input.academicYearKey);
  if (!yearMaster) {
    throw new Error("Unknown academic year.");
  }

  const departmentMaster = DEPARTMENT_MASTER.find((item) => item.slug === input.departmentSlug);
  if (!departmentMaster) {
    throw new Error("Unknown department.");
  }

  const supabase = await createServerSupabase();

  const { data: existingInstitution, error: institutionLookupError } = await supabase
    .from("institutions")
    .select("id, city")
    .eq("code", INSTITUTION_MASTER.code)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(institutionLookupError);

  let institutionId: string;
  if (existingInstitution?.id) {
    institutionId = existingInstitution.id;
    if (existingInstitution.city !== input.campusCity) {
      const { error: institutionUpdateError } = await supabase
        .from("institutions")
        .update({ city: input.campusCity })
        .eq("id", institutionId);
      throwIfError(institutionUpdateError);
    }
  } else {
    const { data: institution, error: institutionError } = await supabase
      .from("institutions")
      .insert({
        name: INSTITUTION_MASTER.name,
        code: INSTITUTION_MASTER.code,
        city: input.campusCity,
      })
      .select("id")
      .single();
    throwIfError(institutionError);
    if (!institution?.id) throw new Error("Could not create NUML institution record.");
    institutionId = institution.id;
    await seedAllDepartments(supabase, institutionId);
  }

  await ensureDepartmentCatalog(supabase, institutionId);

  const { data: department, error: selectedDepartmentError } = await supabase
    .from("departments")
    .select("id")
    .eq("institution_id", institutionId)
    .eq("slug", departmentMaster.slug)
    .is("deleted_at", null)
    .single();
  throwIfError(selectedDepartmentError);
  if (!department?.id) throw new Error("Department record not found.");

  const academicYearId = await ensureAcademicYear(supabase, institutionId, yearMaster);

  return {
    institutionId,
    departmentId: department.id,
    academicYearId,
  };
}

async function seedAllDepartments(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  institutionId: string,
) {
  const { data: createdDepartments, error: departmentError } = await supabase
    .from("departments")
    .insert(
      DEPARTMENT_MASTER.map((master) => ({
        institution_id: institutionId,
        name: master.name,
        code: master.code,
        slug: master.slug,
      })),
    )
    .select("id, slug");
  throwIfError(departmentError);

  const programRows = (createdDepartments ?? []).flatMap((row) => {
    const master = DEPARTMENT_MASTER.find((item) => item.slug === row.slug);
    if (!master) return [];
    return [
      {
        department_id: row.id,
        name: master.defaultProgram.name,
        code: master.defaultProgram.code,
        degree_level: "undergraduate",
      },
    ];
  });

  if (programRows.length > 0) {
    const { error: programError } = await supabase.from("programs").insert(programRows);
    throwIfError(programError);
  }
}

/** Backfill departments/programs if an older database only had partial catalog rows. */
async function ensureDepartmentCatalog(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  institutionId: string,
) {
  const { data: existing, error: listError } = await supabase
    .from("departments")
    .select("id, slug")
    .eq("institution_id", institutionId)
    .is("deleted_at", null);
  throwIfError(listError);

  const known = new Set((existing ?? []).map((row) => row.slug as string));
  const missing = DEPARTMENT_MASTER.filter((master) => !known.has(master.slug));
  if (missing.length === 0) return;

  const { data: created, error: insertError } = await supabase
    .from("departments")
    .insert(
      missing.map((master) => ({
        institution_id: institutionId,
        name: master.name,
        code: master.code,
        slug: master.slug,
      })),
    )
    .select("id, slug");
  throwIfError(insertError);

  const programRows = (created ?? []).flatMap((row) => {
    const master = DEPARTMENT_MASTER.find((item) => item.slug === row.slug);
    if (!master) return [];
    return [
      {
        department_id: row.id,
        name: master.defaultProgram.name,
        code: master.defaultProgram.code,
        degree_level: "undergraduate",
      },
    ];
  });
  if (programRows.length > 0) {
    const { error: programError } = await supabase.from("programs").insert(programRows);
    throwIfError(programError);
  }
}

async function ensureAcademicYear(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  institutionId: string,
  yearMaster: NonNullable<ReturnType<typeof getNumlAcademicYear>>,
) {
  const { data: existingYear, error: yearLookupError } = await supabase
    .from("academic_years")
    .select("id")
    .eq("institution_id", institutionId)
    .eq("label", yearMaster.label)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(yearLookupError);

  if (existingYear?.id) {
    await supabase
      .from("academic_years")
      .update({ is_current: yearMaster.isCurrent })
      .eq("id", existingYear.id);
    return existingYear.id;
  }

  const { data: academicYear, error: yearError } = await supabase
    .from("academic_years")
    .insert({
      institution_id: institutionId,
      label: yearMaster.label,
      starts_on: yearMaster.startsOn,
      ends_on: yearMaster.endsOn,
      is_current: yearMaster.isCurrent,
    })
    .select("id")
    .single();
  throwIfError(yearError);
  if (!academicYear?.id) throw new Error("Could not create academic year record.");

  const yearStart = parseISO(yearMaster.startsOn);
  const yearEnd = parseISO(yearMaster.endsOn);
  const springStart = addDays(yearStart, 150);
  const fallEnd = addDays(springStart, -1);
  const { error: termError } = await supabase.from("academic_terms").insert([
    {
      academic_year_id: academicYear.id,
      name: "Fall",
      starts_on: yearMaster.startsOn,
      ends_on: format(fallEnd > yearStart ? fallEnd : yearEnd, "yyyy-MM-dd"),
    },
    {
      academic_year_id: academicYear.id,
      name: "Spring",
      starts_on:
        springStart < yearEnd ? format(springStart, "yyyy-MM-dd") : yearMaster.startsOn,
      ends_on: yearMaster.endsOn,
    },
  ]);
  throwIfError(termError);

  return academicYear.id;
}