import { TabPage } from "@/components/app/tab-page";
import { CampusMap, matchBuilding } from "@/components/campus-map";
import { listClassrooms, listSectionClasses, listTeacherClasses } from "@/lib/db/timetable";
import { isoDayOfWeek } from "@/lib/format";
import { requireSession, requireStudent } from "@/lib/navigation";
import { getTeacherById } from "@/lib/session/app-session";

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const session = await requireSession();
  let rooms: Awaited<ReturnType<typeof listClassrooms>> = [];
  let highlight: string | null = null;
  const today = isoDayOfWeek();

  if (session.role === "teacher" && session.teacherId) {
    const teacher = await getTeacherById(session.teacherId);
    if (teacher) {
      const classes = await listTeacherClasses(teacher.workspace_id, teacher.id);
      const next = classes.find((item) => item.day_of_week === today);
      highlight = matchBuilding(next?.classroom?.building ?? next?.classroom?.name);
    }
  } else if (session.role === "student") {
    const { profile } = await requireStudent();
    rooms = await listClassrooms(profile.institution_id);
    const classes =
      profile.workspace_id && profile.section_id
        ? await listSectionClasses(profile.workspace_id, profile.section_id)
        : [];
    const next = classes.find((item) => item.day_of_week === today);
    highlight = matchBuilding(next?.classroom?.building ?? next?.classroom?.name);
  }

  const buildings = [...new Set(rooms.map((room) => room.building).filter(Boolean))];

  return (
    <TabPage className="space-y-4">
      <header>
        <h1 className="text-[34px] font-bold tracking-tight">Campus</h1>
        <p className="mt-1 text-[15px] text-muted">
          A simple NUML map for finding blocks. Today&apos;s class is highlighted when we know the
          room.
        </p>
      </header>
      <CampusMap highlight={highlight} />
      {buildings.length > 0 ? (
        <section className="rounded-[22px] bg-white p-4 ring-1 ring-black/5">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">Rooms in DB</h2>
          <ul className="mt-2 space-y-1.5 text-[15px]">
            {rooms.slice(0, 12).map((room) => (
              <li key={room.id} className="flex justify-between gap-3">
                <span>{room.name}</span>
                <span className="text-muted">
                  {room.building} · {room.floor}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-[15px] text-muted">
          Rooms show up here after the admin app adds classrooms.
        </p>
      )}
    </TabPage>
  );
}
