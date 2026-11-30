import {
  listSemesters,
  listSections,
  listTeachersForWorkspace,
} from "@/lib/db/catalog";
import { throwIfError } from "@/lib/db/errors";
import { listPublishedClasses, type ClassView } from "@/lib/db/timetable";
import type { StudentProfile } from "@/lib/session/app-session";
import { createServerSupabase } from "@/lib/supabase/server";

export type BrowseDepartment = { workspaceId: string; name: string; campus: string };
export type BrowseSemester = { id: string; name: string; number: number; workspaceId: string };
export type BrowseSection = { id: string; name: string; semesterId: string; workspaceId: string };
export type BrowseTeacher = { id: string; name: string; workspaceId: string };

export type BrowsePayload = {
  campus: string;
  defaultWorkspaceId: string | null;
  defaultSemesterId: string | null;
  departments: BrowseDepartment[];
  semesters: BrowseSemester[];
  sections: BrowseSection[];
  teachers: BrowseTeacher[];
  classes: ClassView[];
  sectionMeta: Record<string, { semesterId: string; workspaceId: string }>;
};

async function publishedWorkspaceIds(institutionId: string) {
  const supabase = await createServerSupabase();
  const { data: workspaces, error: wsError } = await supabase
    .from("workspaces")
    .select("id")
    .eq("institution_id", institutionId)
    .is("deleted_at", null);
  throwIfError(wsError);
  const candidateIds = (workspaces ?? []).map((w) => w.id as string);
  if (candidateIds.length === 0) return [] as string[];

  const { data: versions, error: vError } = await supabase
    .from("timetable_versions")
    .select("workspace_id")
    .in("workspace_id", candidateIds)
    .eq("status", "published")
    .is("deleted_at", null);
  throwIfError(vError);
  return [...new Set((versions ?? []).map((row) => row.workspace_id as string))];
}

async function workspaceContext(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("workspaces")
    .select("id, name, department:departments(name), institution:institutions(city)")
    .eq("id", workspaceId)
    .maybeSingle();
  throwIfError(error);
  if (!data) return null;
  const department = data.department as { name?: string } | { name?: string }[] | null;
  const institution = data.institution as { city?: string } | { city?: string }[] | null;
  const departmentName = Array.isArray(department)
    ? (department[0]?.name ?? "Department")
    : (department?.name ?? "Department");
  const campus = Array.isArray(institution)
    ? (institution[0]?.city ?? "NUML")
    : (institution?.city ?? "NUML");
  return { workspaceId, departmentName, campus };
}

export async function loadBrowseForStudent(profile: StudentProfile): Promise<BrowsePayload | null> {
  const institutionId = profile.institution_id;
  const fallbackWorkspace = profile.workspace_id;

  let workspaceIds: string[] = [];
  let campus = profile.campus_city || "NUML";

  if (institutionId) {
    workspaceIds = await publishedWorkspaceIds(institutionId);
    const supabase = await createServerSupabase();
    const { data: inst } = await supabase
      .from("institutions")
      .select("city")
      .eq("id", institutionId)
      .maybeSingle();
    if (inst?.city) campus = inst.city as string;
  }

  if (workspaceIds.length === 0 && fallbackWorkspace) {
    workspaceIds = [fallbackWorkspace];
  }
  if (workspaceIds.length === 0) return null;

  const departments: BrowseDepartment[] = [];
  const semesters: BrowseSemester[] = [];
  const sections: BrowseSection[] = [];
  const teachers: BrowseTeacher[] = [];
  const classes: ClassView[] = [];
  const sectionMeta: BrowsePayload["sectionMeta"] = {};

  for (const workspaceId of workspaceIds) {
    const ctx = await workspaceContext(workspaceId);
    if (!ctx) continue;
    departments.push({
      workspaceId,
      name: ctx.departmentName,
      campus: ctx.campus,
    });

    const [semList, secList, teacherList, classList] = await Promise.all([
      listSemesters(workspaceId),
      listSections(workspaceId),
      listTeachersForWorkspace(workspaceId),
      listPublishedClasses(workspaceId),
    ]);

    for (const s of semList) {
      semesters.push({
        id: s.id,
        name: s.name,
        number: s.number,
        workspaceId,
      });
    }
    for (const s of secList) {
      sections.push({
        id: s.id,
        name: s.name,
        semesterId: s.semester_id,
        workspaceId,
      });
      sectionMeta[s.id] = { semesterId: s.semester_id, workspaceId };
    }
    for (const t of teacherList) {
      teachers.push({
        id: t.id as string,
        name: (t.full_name as string) ?? "Teacher",
        workspaceId,
      });
    }
    classes.push(...classList);
  }

  departments.sort((a, b) => a.name.localeCompare(b.name));

  return {
    campus,
    defaultWorkspaceId: fallbackWorkspace,
    defaultSemesterId: profile.semester_id,
    departments,
    semesters,
    sections,
    teachers,
    classes,
    sectionMeta,
  };
}