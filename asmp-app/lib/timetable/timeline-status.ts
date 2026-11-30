import type { ClassView } from "@/lib/db/timetable";
import type { TimeRange } from "@/lib/timetable/grid";
import { hhmm } from "@/lib/format";

export type TimelineStatus = "past" | "now" | "next" | "upcoming";

export type TimelineEntry = {
  slot: TimeRange;
  classItem: ClassView | null;
  status: TimelineStatus;
};

function parseMinutes(time: string) {
  const [h, m] = hhmm(time).split(":").map(Number);
  return h * 60 + m;
}

function nowMinutes(now: Date) {
  return now.getHours() * 60 + now.getMinutes();
}

function findClassForSlot(slot: TimeRange, classes: ClassView[]) {
  const start = parseMinutes(slot.start);
  const end = parseMinutes(slot.end);
  const overlapping = classes.filter((item) => {
    const cs = parseMinutes(item.start_time);
    const ce = parseMinutes(item.end_time);
    return cs < end && ce > start;
  });
  return (
    overlapping.find((item) => parseMinutes(item.start_time) === start && parseMinutes(item.end_time) === end) ??
    overlapping.find((item) => parseMinutes(item.start_time) === start) ??
    overlapping[0] ??
    null
  );
}

export function buildTimelineEntries(
  slots: TimeRange[],
  classes: ClassView[],
  options: { isToday: boolean; now?: Date },
): TimelineEntry[] {
  const sortedClasses = [...classes].sort((a, b) =>
    a.start_time.localeCompare(b.start_time),
  );
  const now = options.now ?? new Date();
  const currentMin = nowMinutes(now);

  const raw: TimelineEntry[] = slots.map((slot) => {
    const start = parseMinutes(slot.start);
    const end = parseMinutes(slot.end);
    const classItem = findClassForSlot(slot, sortedClasses);

    if (!options.isToday) {
      return { slot, classItem, status: "upcoming" as const };
    }

    if (end <= currentMin) {
      return { slot, classItem, status: "past" as const };
    }

    if (start <= currentMin && currentMin < end) {
      return { slot, classItem, status: "now" as const };
    }

    return { slot, classItem, status: "upcoming" as const };
  });

  if (!options.isToday) return raw;

  const nextClassIndex = raw.findIndex(
    (entry) =>
      entry.status === "upcoming" &&
      entry.classItem &&
      parseMinutes(entry.slot.start) > currentMin,
  );

  if (nextClassIndex >= 0) {
    raw[nextClassIndex] = { ...raw[nextClassIndex], status: "next" };
  }

  return raw;
}