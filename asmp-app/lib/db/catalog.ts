import { DEPARTMENT_MASTER } from "@/lib/data/departments";
import { throwIfError } from "@/lib/db/errors";
import { campusWorkspaceName, workspaceMatchesCampus } from "@/lib/format";
import { createServerSupabase } from "@/lib/supabase/server";

export type CampusOption = {
  city: string;
  institutionId: string;
  institutionName: string;
};

export type DepartmentOption = {
  id: string;
  name: string;
  slug: string;
  workspaceId: string;
  workspaceName: string;
  institutionId: string;
  /** False when the department exists but HoD has not finished admin onboarding for this campus. */
  hasWorkspace: boolean;
};

export type SemesterOption = {
  id: string;
  name: string;
  number: number;
  semester_type: string;
  program_id: string;
};

export type SectionOption = {
  id: string;
  name: string;
  semester_id: string;
  workspace_id: string;
  capacity: number;
};

export type ProgramOption = {
  id: string;
  name: string;
  code: string;
  department_id: string;
};

export async function institutionIdForCity(city: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("institutions")
    .select("id")
    .ilike("city", city)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();
  throwIfError(error);
  return (data?.id as string | undefined) ?? null;
}

export async function listCampuses() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("institutions")
    .select("id, name, city")
    .is("deleted_at", null)
    .order("city");
  throwIfError(error);
  const seen = new Set<string>();
  const campuses: CampusOption[] = [];
  for (const row of data ?? []) {
    const city = (row.city as string | null) ?? "NUML";
    if (seen.has(city)) continue;
    seen.add(city);
    campuses.push({
      city,
      institutionId: row.id as string,
      institutionName: row.name as string,
    });
  }
  return campuses;
}

async function getNumlInstitutionId() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("institutions")
    .select("id")
    .eq("code", "NUML")
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data?.id as string | undefined) ?? null;
}

function masterCatalogFallback(city: string, institutionId: string | null): DepartmentOption[] {
  return DEPARTMENT_MASTER.map((master) => ({
    id: "",
    name: master.name,
    slug: master.slug,
    workspaceId: "",
    workspaceName: campusWorkspaceName(city, master.name),
    institutionId: institutionId ?? "",
    hasWorkspace: false,
  }));
}

export async function listDepartmentsForCampus(city: string) {
  const supabase = await createServerSupabase();
  const institutionId = (await getNumlInstitutionId()) ?? (await institutionIdForCity(city));
  if (!institutionId) {
    return masterCatalogFallback(city, null);
  }

  const { data: departments, error: deptError } = await supabase
    .from("departments")
    .select("id, name, slug")
    .eq("institution_id", institutionId)
    .is("deleted_at", null)
    .order("name");
  throwIfError(deptError);

  const { data: workspaces, error: wsError } = await supabase
    .from("workspaces")
    .select("id, name, slug, department_id, institution_id")
    .eq("institution_id", institutionId)
    .is("deleted_at", null);
  throwIfError(wsError);

  const bySlug = new Map<string, DepartmentOption>();
  for (const row of departments ?? []) {
    const deptId = row.id as string;
    const slug = row.slug as string;
    const workspace = (workspaces ?? []).find(
      (item) =>
        (item.department_id as string) === deptId &&
        workspaceMatchesCampus(city, {
          name: item.name as string,
          slug: item.slug as string,
        }),
    );
    bySlug.set(slug, {
      id: deptId,
      name: row.name as string,
      slug,
      workspaceId: (workspace?.id as string) ?? "",
      workspaceName: (workspace?.name as string) ?? campusWorkspaceName(city, row.name as string),
      institutionId,
      hasWorkspace: Boolean(workspace),
    });
  }

  for (const master of DEPARTMENT_MASTER) {
    if (bySlug.has(master.slug)) continue;
    bySlug.set(master.slug, {
      id: master.slug,
      name: master.name,
      slug: master.slug,
      workspaceId: "",
      workspaceName: campusWorkspaceName(city, master.name),
      institutionId,
      hasWorkspace: false,
    });
  }

  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name));
}

type Relation<T> = T | T[] | null | undefined;

function unwrap<T>(value: Relation<T>): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function listPrograms(departmentId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("programs")
    .select("id, name, code, department_id")
    .eq("department_id", departmentId)
    .is("deleted_at", null)
    .order("name");
  throwIfError(error);
  return (data ?? []) as ProgramOption[];
}

export async function listSemesters(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("semesters")
    .select("id, name, number, semester_type, program_id")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("number");
  throwIfError(error);
  return (data ?? []) as SemesterOption[];
}

export async function listSections(workspaceId: string, semesterId?: string) {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("sections")
    .select("id, name, semester_id, workspace_id, capacity")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("name");
  if (semesterId) query = query.eq("semester_id", semesterId);
  const { data, error } = await query;
  throwIfError(error);
  return (data ?? []) as SectionOption[];
}

export async function getSectionContext(sectionId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("sections")
    .select(
      "id, name, workspace_id, semester_id, capacity, semester:semesters(id, name, number), workspace:workspaces(id, name, institution_id, department:departments(id, name))",
    )
    .eq("id", sectionId)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return data;
}

export async function listTeachersForWorkspace(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("teachers")
    .select("id, workspace_id, department_id, full_name, official_email, designation, avatar_url")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("full_name");
  throwIfError(error);
  return data ?? [];
}

export async function listAllPublishedSections() {
  const supabase = await createServerSupabase();
  const { data: versions, error: versionError } = await supabase
    .from("timetable_versions")
    .select("workspace_id")
    .eq("status", "published")
    .is("deleted_at", null);
  throwIfError(versionError);
  const workspaceIds = [...new Set((versions ?? []).map((row) => row.workspace_id as string))];
  if (workspaceIds.length === 0) return [];

  const { data, error } = await supabase
    .from("sections")
    .select(
      "id, name, workspace_id, semester_id, semester:semesters(id, name, number), workspace:workspaces(id, name, department:departments(name), institution:institutions(city))",
    )
    .in("workspace_id", workspaceIds)
    .is("deleted_at", null)
    .order("name");
  throwIfError(error);
  return data ?? [];
}
