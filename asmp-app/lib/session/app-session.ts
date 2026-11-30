import { cookies } from "next/headers";
import { isMissingStudentsTable, throwIfError } from "@/lib/db/errors";
import { profileFromSnapshot } from "@/lib/session/student-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const APP_SESSION_COOKIE = "asmp_app_session";

export type AppRole = "student" | "teacher";

export type StudentProfileSnapshot = {
  campus_city: string;
  institution_id: string | null;
  department_id: string;
  workspace_id: string | null;
  program_id: string | null;
  semester_id: string | null;
  section_id: string | null;
};

export type AppSession = {
  identityId: string;
  role: AppRole;
  displayName: string;
  email: string;
  /** Google (or other OAuth) profile photo URL. */
  avatarUrl?: string | null;
  teacherId?: string;
  /** When Supabase students row is unavailable, profile lives here until sync works. */
  studentProfile?: StudentProfileSnapshot;
};

export type StudentProfile = {
  id: string;
  identity_id: string;
  full_name: string;
  email: string;
  campus_city: string;
  institution_id: string | null;
  department_id: string;
  workspace_id: string | null;
  program_id: string | null;
  semester_id: string | null;
  section_id: string | null;
  avatar_url?: string | null;
};

export type TeacherRecord = {
  id: string;
  workspace_id: string;
  department_id: string;
  full_name: string;
  official_email: string;
  designation: string;
  avatar_url: string | null;
};

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 180,
};

export async function getAppSession(): Promise<AppSession | null> {
  const store = await cookies();
  const raw = store.get(APP_SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AppSession>;
    if (!parsed.identityId || !parsed.role || !parsed.email) return null;
    const email = parsed.email;
    const displayName =
      (typeof parsed.displayName === "string" && parsed.displayName.trim()) ||
      email.split("@")[0] ||
      "Student";
    const avatarUrl =
      typeof parsed.avatarUrl === "string" && parsed.avatarUrl.trim()
        ? parsed.avatarUrl.trim()
        : null;
    return {
      identityId: parsed.identityId,
      role: parsed.role,
      email,
      displayName,
      avatarUrl,
      teacherId: parsed.teacherId,
      studentProfile: parsed.studentProfile,
    };
  } catch {
    return null;
  }
}

export async function setAppSession(session: AppSession) {
  const store = await cookies();
  store.set(APP_SESSION_COOKIE, JSON.stringify(session), COOKIE_OPTIONS);
}

export async function clearAppSession() {
  const store = await cookies();
  store.delete(APP_SESSION_COOKIE);
}

export async function upsertIdentity(input: {
  displayName: string;
  email: string;
  role: AppRole;
}) {
  const supabase = await createServerSupabase();
  const email = input.email.trim().toLowerCase();
  const { data: existing, error: lookupError } = await supabase
    .from("dev_identities")
    .select("*")
    .eq("email", email)
    .maybeSingle();
  throwIfError(lookupError);

  if (existing) {
    const { data, error } = await supabase
      .from("dev_identities")
      .update({
        display_name: input.displayName.trim(),
        role: input.role,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    throwIfError(error);
    return data as { id: string; display_name: string; email: string; role: string };
  }

  const { data, error } = await supabase
    .from("dev_identities")
    .insert({
      display_name: input.displayName.trim(),
      email,
      role: input.role,
    })
    .select("*")
    .single();
  throwIfError(error);
  return data as { id: string; display_name: string; email: string; role: string };
}

export async function getStudentProfile(identityId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("students")
    .select("*")
    .eq("identity_id", identityId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error && !isMissingStudentsTable(error)) {
    throwIfError(error);
  }
  if (data) {
    return data as StudentProfile;
  }
  const session = await getAppSession();
  if (session?.identityId === identityId && session.studentProfile) {
    return profileFromSnapshot(session);
  }
  return null;
}

export async function getTeacherByEmail(email: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("teachers")
    .select("id, workspace_id, department_id, full_name, official_email, designation, avatar_url")
    .ilike("official_email", email.trim())
    .is("deleted_at", null)
    .limit(8);
  throwIfError(error);
  return (data ?? []) as TeacherRecord[];
}

export async function getTeacherById(teacherId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("teachers")
    .select("id, workspace_id, department_id, full_name, official_email, designation, avatar_url")
    .eq("id", teacherId)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as TeacherRecord | null;
}
