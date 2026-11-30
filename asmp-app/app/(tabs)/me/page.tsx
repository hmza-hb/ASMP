import { MeScreen } from "@/components/me/me-screen";
import { requireSession, requireStudent } from "@/lib/navigation";
import { getTeacherById } from "@/lib/session/app-session";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MePage() {
  const session = await requireSession();

  if (session.role === "teacher") {
    let name = session.displayName;
    let designation = "";
    let avatarUrl = session.avatarUrl ?? null;
    if (session.teacherId) {
      const teacher = await getTeacherById(session.teacherId);
      if (teacher) {
        name = teacher.full_name;
        designation = teacher.designation;
        avatarUrl = avatarUrl ?? teacher.avatar_url;
      }
    }
    return (
      <MeScreen
        identityId={session.identityId}
        name={name}
        email={session.email}
        role="teacher"
        avatarUrl={avatarUrl}
        academic={{ department: designation || undefined }}
      />
    );
  }

  const { profile } = await requireStudent();
  const supabase = await createServerSupabase();

  let departmentName = "";
  let programName = "";
  let semesterName = "";
  let sectionName = "";

  if (profile.department_id) {
    const { data } = await supabase
      .from("departments")
      .select("name")
      .eq("id", profile.department_id)
      .maybeSingle();
    departmentName = (data?.name as string | undefined) ?? "";
  }

  if (profile.program_id) {
    const { data } = await supabase
      .from("programs")
      .select("name")
      .eq("id", profile.program_id)
      .maybeSingle();
    programName = (data?.name as string | undefined) ?? "";
  }

  if (profile.section_id) {
    const { data } = await supabase
      .from("sections")
      .select("name, semester:semesters(name)")
      .eq("id", profile.section_id)
      .maybeSingle();
    sectionName = (data?.name as string | undefined) ?? "";
    const semester = data?.semester as { name?: string } | { name?: string }[] | null;
    semesterName = Array.isArray(semester) ? (semester[0]?.name ?? "") : (semester?.name ?? "");
  } else if (profile.semester_id) {
    const { data } = await supabase
      .from("semesters")
      .select("name")
      .eq("id", profile.semester_id)
      .maybeSingle();
    semesterName = (data?.name as string | undefined) ?? "";
  }

  return (
    <MeScreen
      identityId={session.identityId}
      name={profile.full_name}
      email={profile.email}
      role="student"
      avatarUrl={profile.avatar_url ?? session.avatarUrl ?? null}
      academic={{
        campus: profile.campus_city,
        department: departmentName || undefined,
        program: programName || undefined,
        semester: semesterName || undefined,
        section: sectionName || undefined,
      }}
      draft={{
        campusCity: profile.campus_city,
        departmentId: profile.department_id,
        workspaceId: profile.workspace_id,
        institutionId: profile.institution_id,
        programId: profile.program_id,
        semesterId: profile.semester_id,
        sectionId: profile.section_id,
      }}
    />
  );
}
