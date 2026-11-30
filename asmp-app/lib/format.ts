export function hhmm(value: string | null | undefined) {
  if (!value) return "";
  return value.slice(0, 5);
}

export function formatSlotTime12h(value: string) {
  const [hours, minutes] = hhmm(value).split(":").map(Number);
  const hour12 = hours % 12 || 12;
  if (minutes === 0) return `${hour12}:00`;
  return `${hour12}:${minutes.toString().padStart(2, "0")}`;
}

export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function campusWorkspaceSlug(campusCity: string, departmentSlug: string) {
  return slugify(`${campusCity}-${departmentSlug}`);
}

export function campusWorkspaceName(campusCity: string, departmentName: string) {
  return `${campusCity} · ${departmentName}`;
}

export function workspaceMatchesCampus(
  campusCity: string,
  workspace: { name?: string | null; slug?: string | null },
) {
  const citySlug = slugify(campusCity);
  const slug = (workspace.slug ?? "").toLowerCase();
  const name = workspace.name ?? "";
  if (slug.startsWith(`${citySlug}-`)) return true;
  if (name.startsWith(`${campusCity} ·`) || name.startsWith(`${campusCity} · `)) return true;
  if (name.toLowerCase().startsWith(`${campusCity.toLowerCase()} ·`)) return true;
  return false;
}

export function firstName(fullName: string | undefined | null) {
  const trimmed = (fullName ?? "").trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0] || trimmed;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export const WORKING_DAYS = 5;

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export function isoDayOfWeek(date = new Date()) {
  const js = date.getDay();
  return js === 0 ? 7 : js;
}

/** ISO weekday (1–7) clamped to Mon–Fri for timetable UI. Weekends map to Friday. */
export function workDayIso(day: number) {
  if (day >= 1 && day <= WORKING_DAYS) return day;
  return WORKING_DAYS;
}

export function isWorkingIsoDay(day: number) {
  return day >= 1 && day <= WORKING_DAYS;
}

export function dayShort(dayOfWeek: number) {
  return DAY_LABELS[dayOfWeek - 1] ?? "";
}

export function dayFull(dayOfWeek: number) {
  return DAY_FULL[dayOfWeek - 1] ?? "";
}

export function weekRangeLabel(weekOffset = 0, around = new Date()) {
  const days = weekdayStrip(around, weekOffset);
  const first = days[0]?.date;
  const last = days[days.length - 1]?.date;
  if (!first || !last) return "";
  const fmt: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${first.toLocaleDateString(undefined, fmt)} – ${last.toLocaleDateString(undefined, fmt)}`;
}

export function weekdayStrip(around = new Date(), weekOffset = 0) {
  const start = new Date(around);
  const js = start.getDay();
  const mondayOffset = js === 0 ? -6 : 1 - js;
  start.setDate(start.getDate() + mondayOffset + weekOffset * 7);
  return Array.from({ length: WORKING_DAYS }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date,
      dayOfWeek: index + 1,
      label: DAY_LABELS[index],
      number: date.getDate(),
      isToday: date.toDateString() === around.toDateString(),
    };
  });
}
