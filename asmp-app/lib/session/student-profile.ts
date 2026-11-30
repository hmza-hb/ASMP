import type { AppSession, StudentProfile, StudentProfileSnapshot } from "@/lib/session/app-session";

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function profileFromSnapshot(session: AppSession): StudentProfile | null {
  const snapshot = session.studentProfile;
  if (!snapshot) return null;
  return {
    id: `local-${session.identityId}`,
    identity_id: session.identityId,
    full_name: session.displayName,
    email: session.email,
    campus_city: snapshot.campus_city,
    institution_id: snapshot.institution_id,
    department_id: snapshot.department_id,
    workspace_id: snapshot.workspace_id,
    program_id: snapshot.program_id,
    semester_id: snapshot.semester_id,
    section_id: snapshot.section_id,
    avatar_url: session.avatarUrl ?? null,
  };
}

export function hasCompleteTimetable(profile: StudentProfile) {
  return Boolean(profile.workspace_id && profile.semester_id && profile.section_id);
}