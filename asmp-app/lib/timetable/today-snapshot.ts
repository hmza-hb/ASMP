import type { ClassView } from "@/lib/db/timetable";
import { hhmm } from "@/lib/format";

function parseMinutes(time: string) {
  const [h, m] = hhmm(time).split(":").map(Number);
  return h * 60 + m;
}

function minutesBetween(a: number, b: number) {
  return Math.max(0, b - a);
}

export type TodayClassSnapshot = {
  totalToday: number;
  sortedToday: ClassView[];
  current: ClassView | null;
  next: ClassView | null;
  /** Minutes until next class starts, or null if none upcoming today. */
  minutesUntilNext: number | null;
  /** Minutes left in current class, or null if not in class. */
  minutesLeftInCurrent: number | null;
  doneForDay: boolean;
};

export function todayClassSnapshot(
  classes: ClassView[],
  dayOfWeek: number,
  now = new Date(),
): TodayClassSnapshot {
  const sortedToday = classes
    .filter((item) => item.day_of_week === dayOfWeek)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const nowMin = now.getHours() * 60 + now.getMinutes();
  let current: ClassView | null = null;
  let next: ClassView | null = null;

  for (const item of sortedToday) {
    const start = parseMinutes(item.start_time);
    const end = parseMinutes(item.end_time);
    if (start <= nowMin && nowMin < end) {
      current = item;
    }
    if (start > nowMin && !next) {
      next = item;
    }
  }

  const minutesUntilNext = next ? minutesBetween(nowMin, parseMinutes(next.start_time)) : null;
  const minutesLeftInCurrent = current
    ? minutesBetween(nowMin, parseMinutes(current.end_time))
    : null;

  const doneForDay =
    sortedToday.length > 0 &&
    !current &&
    !next &&
    parseMinutes(sortedToday[sortedToday.length - 1]!.end_time) <= nowMin;

  return {
    totalToday: sortedToday.length,
    sortedToday,
    current,
    next,
    minutesUntilNext,
    minutesLeftInCurrent,
    doneForDay,
  };
}

export function formatCountdown(minutes: number | null) {
  if (minutes === null) return null;
  if (minutes <= 0) return "Now";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}