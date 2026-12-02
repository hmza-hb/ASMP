import { TabPage } from "@/components/app/tab-page";
import { CampusMap } from "@/components/campus-map";
import { listSectionClasses, listTeacherClasses, type ClassView } from "@/lib/db/timetable";
import { formatSlotTime12h, hhmm, isoDayOfWeek } from "@/lib/format";
import { requireSession, requireStudent } from "@/lib/navigation";
import { getTeacherById } from "@/lib/session/app-session";

export const dynamic = "force-dynamic";

function padTime(now = new Date()) {
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function pickFocusClass(classes: ClassView[]) {
  const today = isoDayOfWeek();
  const todays = classes
    .filter((item) => item.day_of_week === today)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  if (todays.length === 0) return null;
  const now = padTime();
  const current = todays.find((item) => hhmm(item.start_time) <= now && now < hhmm(item.end_time));
  if (current) return { item: current, kind: "now" as const };
  const upcoming = todays.find((item) => hhmm(item.start_time) > now);
  if (upcoming) return { item: upcoming, kind: "next" as const };
  return null;
}

export default async function MapPage() {
  const session = await requireSession();
  let focus: ReturnType<typeof pickFocusClass> = null;

  if (session.role === "teacher" && session.teacherId) {
    const teacher = await getTeacherById(session.teacherId);
    if (teacher) {
      focus = pickFocusClass(await listTeacherClasses(teacher.workspace_id, teacher.id));
    }
  } else if (session.role === "student") {
    const { profile } = await requireStudent();
    if (profile.workspace_id && profile.section_id) {
      focus = pickFocusClass(await listSectionClasses(profile.workspace_id, profile.section_id));
    }
  }

  const classroom = focus?.item.classroom ?? null;
  const course = focus?.item.course;
  const nextClass =
    focus && classroom
      ? {
          kind: focus.kind,
          course: course?.code || course?.title || "Class",
          room: [classroom.name, classroom.building].filter(Boolean).join(" · "),
          time: `${formatSlotTime12h(focus.item.start_time)}–${formatSlotTime12h(focus.item.end_time)}`,
        }
      : null;

  return (
    <TabPage className="space-y-4">
      <header>
        <h1 className="text-[clamp(1.75rem,8vw,2.125rem)] font-bold tracking-tight">Map</h1>
        <p className="mt-1 text-[15px] text-muted">NUML CS block floors. Search a room or tap today&apos;s class.</p>
      </header>
      <CampusMap
        queryRoom={classroom?.name}
        queryBuilding={classroom?.building}
        queryFloor={classroom?.floor}
        nextClass={nextClass}
      />
    </TabPage>
  );
}
