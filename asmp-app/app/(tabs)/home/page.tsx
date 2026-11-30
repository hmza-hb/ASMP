import { HomeSchedule, type HomeProfileMeta } from "@/components/home-schedule";
import { getWorkspaceGridConfig } from "@/lib/db/workspace-settings";
import { listUpcomingEvents, listSectionClasses, listTeacherClasses } from "@/lib/db/timetable";
import { DEFAULT_GRID } from "@/lib/timetable/grid";
import { requireSession, requireStudent } from "@/lib/navigation";
import { getTeacherById } from "@/lib/session/app-session";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await requireSession();

  if (session.role === "teacher") {
    const emptyMeta: HomeProfileMeta = {};
    const teacherUser = {
      name: session.displayName,
      email: session.email,
      avatarUrl: session.avatarUrl ?? null,
      identityId: session.identityId,
      role: "teacher" as const,
    };
    if (!session.teacherId) {
      return (
        <HomeSchedule
          name={session.displayName}
          user={teacherUser}
          meta={emptyMeta}
          classes={[]}
          events={[]}
        />
      );
    }
    const teacher = await getTeacherById(session.teacherId);
    if (!teacher) {
      return (
        <HomeSchedule
          name={session.displayName}
          user={teacherUser}
          meta={emptyMeta}
          classes={[]}
          events={[]}
        />
      );
    }
    const classes = await listTeacherClasses(teacher.workspace_id, teacher.id);
    const events = await listUpcomingEvents(teacher.workspace_id);
    const grid = await getWorkspaceGridConfig(teacher.workspace_id);
    const teacherAvatar = session.avatarUrl ?? teacher.avatar_url;
    return (
      <HomeSchedule
        name={teacher.full_name}
        user={{
          name: teacher.full_name,
          email: session.email,
          avatarUrl: teacherAvatar,
          identityId: session.identityId,
          role: "teacher",
        }}
        meta={{ department: teacher.designation }}
        classes={classes}
        events={events}
        grid={grid}
      />
    );
  }

  const { profile } = await requireStudent();
  const hasTimetable = Boolean(profile.workspace_id && profile.section_id);
  const classes = hasTimetable
    ? await listSectionClasses(profile.workspace_id!, profile.section_id!)
    : [];
  const events = profile.workspace_id
    ? await listUpcomingEvents(profile.workspace_id, profile.institution_id)
    : [];
  const grid = profile.workspace_id
    ? await getWorkspaceGridConfig(profile.workspace_id)
    : DEFAULT_GRID;

  const supabase = await createServerSupabase();
  let sectionName = "";
  let semesterName = "";

  if (profile.section_id) {
    const { data: section } = await supabase
      .from("sections")
      .select("name, semester:semesters(name)")
      .eq("id", profile.section_id)
      .maybeSingle();
    sectionName = (section?.name as string | undefined) ?? "";
    const semester = section?.semester as { name?: string } | { name?: string }[] | null;
    semesterName = Array.isArray(semester) ? (semester[0]?.name ?? "") : (semester?.name ?? "");
  } else if (profile.semester_id) {
    const { data: semester } = await supabase
      .from("semesters")
      .select("name")
      .eq("id", profile.semester_id)
      .maybeSingle();
    semesterName = (semester?.name as string | undefined) ?? "";
  }

  const { data: department } = await supabase
    .from("departments")
    .select("name")
    .eq("id", profile.department_id)
    .maybeSingle();

  const meta: HomeProfileMeta = {
    campus: profile.campus_city,
    department: (department?.name as string | undefined) ?? undefined,
    semester: semesterName || undefined,
    section: sectionName || undefined,
  };

  return (
    <HomeSchedule
      name={profile.full_name}
      user={{
        name: profile.full_name,
        email: profile.email,
        avatarUrl: profile.avatar_url ?? session.avatarUrl ?? null,
        identityId: session.identityId,
        role: "student",
      }}
      meta={meta}
      classes={classes}
      events={events}
      grid={grid}
    />
  );
}