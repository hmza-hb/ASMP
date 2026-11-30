import type { ClassView } from "@/lib/db/timetable";
import { hhmm } from "@/lib/format";

export type ScheduleGridConfig = {
  openingTime: string;
  closingTime: string;
  lectureDurationMinutes: number;
  breakDurationMinutes: number;
};

export const DEFAULT_GRID: ScheduleGridConfig = {
  openingTime: "08:00",
  closingTime: "17:00",
  lectureDurationMinutes: 80,
  breakDurationMinutes: 10,
};

export type TimeRange = { start: string; end: string };

function parseMinutes(time: string) {
  const [h, m] = hhmm(time).split(":").map(Number);
  return h * 60 + m;
}

function formatMinutes(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

export function generateDaySlots(config: ScheduleGridConfig): TimeRange[] {
  const open = parseMinutes(config.openingTime);
  const close = parseMinutes(config.closingTime);
  const lecture = config.lectureDurationMinutes;
  const gap = config.breakDurationMinutes;
  const slots: TimeRange[] = [];
  let cursor = open;

  while (cursor + lecture <= close) {
    const end = cursor + lecture;
    slots.push({ start: formatMinutes(cursor), end: formatMinutes(end) });
    cursor = end + gap;
  }

  return slots;
}

function rangesEqual(a: TimeRange, b: TimeRange) {
  return hhmm(a.start) === hhmm(b.start) && hhmm(a.end) === hhmm(b.end);
}

function rangesOverlap(a: TimeRange, b: TimeRange) {
  return parseMinutes(a.start) < parseMinutes(b.end) && parseMinutes(a.end) > parseMinutes(b.start);
}

/** Class times win. Grid slots only fill gaps that do not overlap a class. */
export function slotsForDay(classes: ClassView[], config: ScheduleGridConfig): TimeRange[] {
  const classRanges: TimeRange[] = [];
  for (const item of classes) {
    const range = { start: hhmm(item.start_time), end: hhmm(item.end_time) };
    if (!classRanges.some((existing) => rangesEqual(existing, range))) {
      classRanges.push(range);
    }
  }

  const grid = generateDaySlots(config).filter(
    (slot) => !classRanges.some((range) => rangesOverlap(slot, range)),
  );

  return [...classRanges, ...grid].sort(
    (a, b) => parseMinutes(a.start) - parseMinutes(b.start),
  );
}

export function classInSlot(slot: TimeRange, classes: ClassView[]) {
  const ss = parseMinutes(slot.start);
  const se = parseMinutes(slot.end);
  return (
    classes.find((item) => {
      const cs = parseMinutes(item.start_time);
      const ce = parseMinutes(item.end_time);
      return cs < se && ce > ss;
    }) ?? null
  );
}