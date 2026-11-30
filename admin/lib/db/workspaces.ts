import { cookies } from "next/headers";
import { throwIfError } from "@/lib/db/errors";
import { suggestedWorkspaceSlug } from "@/lib/format";
import { LAST_WORKSPACE_COOKIE } from "@/lib/session/dev-identity";
import { createServerSupabase } from "@/lib/supabase/server";
import type { OnboardingInput } from "@/lib/validators/schemas";
import type {
  Department,
  Institution,
  Workspace,
  WorkspaceSettings,
  WorkspaceWithRelations,
} from "@/types/database";

const WORKSPACE_SELECT = `
  *,
  department:departments(*),
  institution:institutions(*),
  academic_year:academic_years(*)
`;

export async function listWorkspaces() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("workspaces")
    .select(WORKSPACE_SELECT)
    .is("deleted_at", null)
    .order("name");
  throwIfError(error);

  const workspaces = (data ?? []) as Array<
    Workspace & {
      department: Department;
      institution: Institution;
      academic_year: WorkspaceWithRelations["academic_year"];
    }
  >;

  const ids = workspaces.map((item) => item.id);
  const settingsMap = await getSettingsMap(ids);
  return workspaces.map((item) => ({
    ...item,
    settings: settingsMap.get(item.id) ?? null,
  })) satisfies WorkspaceWithRelations[];
}

export async function getWorkspaceBySlug(slug: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("workspaces")
    .select(WORKSPACE_SELECT)
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  if (!data) return null;
  const workspace = data as Workspace & {
    department: Department;
    institution: Institution;
    academic_year: WorkspaceWithRelations["academic_year"];
  };
  const settings = await getWorkspaceSettings(workspace.id);
  return { ...workspace, settings } satisfies WorkspaceWithRelations;
}

export async function getWorkspaceSettings(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("workspace_settings")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as WorkspaceSettings | null;
}

async function getSettingsMap(workspaceIds: string[]) {
  const map = new Map<string, WorkspaceSettings>();
  if (workspaceIds.length === 0) return map;
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("workspace_settings")
    .select("*")
    .in("workspace_id", workspaceIds);
  throwIfError(error);
  for (const row of (data ?? []) as WorkspaceSettings[]) {
    map.set(row.workspace_id, row);
  }
  return map;
}

export async function rememberWorkspaceSlug(slug: string) {
  try {
    const store = await cookies();
    store.set(LAST_WORKSPACE_COOKIE, slug, {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
    });
  } catch {
    // Layouts cannot always persist cookies. Switching workspaces still works via the action.
  }
}

async function uniqueSlug(base: string) {
  const supabase = await createServerSupabase();
  let slug = base;
  let n = 2;
  while (true) {
    const { data, error } = await supabase
      .from("workspaces")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    throwIfError(error);
    if (!data) return slug;
    slug = `${base}-${n}`;
    n += 1;
  }
}

export async function createWorkspace(
  input: OnboardingInput,
  createdBy: string,
  member: { display_name: string; email: string },
  options?: { slugBase?: string },
) {
  const supabase = await createServerSupabase();

  let slugBase = options?.slugBase;
  if (!slugBase) {
    const { data: department, error: departmentError } = await supabase
      .from("departments")
      .select("slug")
      .eq("id", input.departmentId)
      .single();
    throwIfError(departmentError);
    const { data: institution, error: institutionError } = await supabase
      .from("institutions")
      .select("code")
      .eq("id", input.institutionId)
      .single();
    throwIfError(institutionError);
    slugBase = suggestedWorkspaceSlug(
      (institution as { code: string }).code,
      (department as { slug: string }).slug,
    );
  }

  const slug = await uniqueSlug(slugBase);

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .insert({
      institution_id: input.institutionId,
      department_id: input.departmentId,
      academic_year_id: input.academicYearId,
      name: input.workspaceName,
      slug,
      created_by: createdBy,
    })
    .select("*")
    .single();
  throwIfError(workspaceError);
  const created = workspace as Workspace;

  const { error: settingsError } = await supabase.from("workspace_settings").insert({
    workspace_id: created.id,
    semester_count: input.semesterCount,
    working_days: input.workingDays,
    opening_time: input.openingTime,
    closing_time: input.closingTime,
    lecture_duration_minutes: input.lectureDurationMinutes,
    break_duration_minutes: input.breakDurationMinutes,
    lunch_break_enabled: input.lunchBreakEnabled,
    lunch_break_start: input.lunchBreakStart || null,
    lunch_break_end: input.lunchBreakEnd || null,
    slot_preference: input.slotPreference,
    avoid_teacher_back_to_back: input.avoidTeacherBackToBack,
    reduce_student_idle: input.reduceStudentIdle,
    distribute_lectures: input.distributeLectures,
    balance_teacher_workload: input.balanceTeacherWorkload,
    max_daily_lectures_per_section: input.maxDailyLecturesPerSection,
  });
  throwIfError(settingsError);

  const { error: memberError } = await supabase.from("workspace_members").insert({
    workspace_id: created.id,
    identity_id: createdBy,
    display_name: member.display_name,
    email: member.email,
    role: "admin",
  });
  throwIfError(memberError);

  const { data: programs } = await supabase
    .from("programs")
    .select("*")
    .eq("department_id", input.departmentId)
    .is("deleted_at", null)
    .order("name");
  const program = programs?.[0];
  if (program) {
    const semesterRows = Array.from({ length: input.semesterCount }, (_, index) => ({
      workspace_id: created.id,
      program_id: program.id,
      academic_year_id: input.academicYearId,
      number: index + 1,
      name: `Semester ${index + 1}`,
      semester_type: "regular",
    }));
    const { error: semesterError } = await supabase.from("semesters").insert(semesterRows);
    throwIfError(semesterError);
  }

  const constraints = [
    ["hard", "teacher_overlap", 100],
    ["hard", "section_overlap", 100],
    ["hard", "classroom_overlap", 100],
    ["hard", "room_capacity", 100],
    ["hard", "room_type", 100],
    ["hard", "working_hours", 100],
    ["hard", "teacher_availability", 100],
    ["hard", "working_days", 100],
    ["soft", "avoid_teacher_back_to_back", 8],
    ["soft", "reduce_student_idle", 6],
    ["soft", "distribute_lectures", 7],
    ["soft", "prefer_morning", 4],
    ["soft", "balance_teacher_workload", 5],
  ] as const;

  const { error: constraintError } = await supabase.from("timetable_constraints").insert(
    constraints.map(([kind, code, weight]) => ({
      workspace_id: created.id,
      kind,
      code,
      enabled: true,
      weight,
    })),
  );
  throwIfError(constraintError);

  await supabase.from("audit_logs").insert({
    workspace_id: created.id,
    actor_id: createdBy,
    action: "create_workspace",
    entity_type: "workspace",
    entity_id: created.id,
  });

  return created;
}

export async function updateWorkspaceSettings(
  workspaceId: string,
  values: Partial<WorkspaceSettings> & { name?: string },
) {
  const supabase = await createServerSupabase();
  if (values.name) {
    const { error } = await supabase
      .from("workspaces")
      .update({ name: values.name })
      .eq("id", workspaceId);
    throwIfError(error);
  }
  const { name: _name, ...settings } = values;
  const { error } = await supabase
    .from("workspace_settings")
    .update(settings)
    .eq("workspace_id", workspaceId);
  throwIfError(error);
}
