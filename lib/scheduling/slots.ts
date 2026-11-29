import { parse } from "date-fns";
import { dayOfWeekFromName } from "@/lib/data/catalogs";
import { hhmm } from "@/lib/format";
import type { DayName, WorkspaceSettings } from "@/types/database";

export type TimeSlot = {
  dayOfWeek: number;
  dayName: DayName;
  start: string;
  end: string;
};

export type TimetableGridPeriod = {
  index: number;
  start: string;
  end: string;
  /** End of break before the next period (24h HH:mm). */
  blockEnd: string;
};

/** NUML standard day: six 75-minute periods with 15-minute breaks (8:00–4:45). */
export const NUML_DAY_PERIODS: TimetableGridPeriod[] = [
  { index: 1, start: "08:00", end: "09:15", blockEnd: "09:30" },
  { index: 2, start: "09:30", end: "10:45", blockEnd: "11:00" },
  { index: 3, start: "11:00", end: "12:15", blockEnd: "12:30" },
  { index: 4, start: "12:30", end: "13:45", blockEnd: "14:00" },
  { index: 5, start: "14:00", end: "15:15", blockEnd: "15:30" },
  { index: 6, start: "15:30", end: "16:45", blockEnd: "17:00" },
];

function parseTime(value: string) {
  return parse(hhmm(value), "HH:mm", new Date(2000, 0, 1));
}

export function generateGridPeriods(_settings: WorkspaceSettings): TimetableGridPeriod[] {
  return NUML_DAY_PERIODS;
}

export function generateTimeSlots(settings: WorkspaceSettings): TimeSlot[] {
  return settings.working_days.flatMap((dayName) =>
    NUML_DAY_PERIODS.map((slot) => ({
      start: slot.start,
      end: slot.end,
      dayName,
      dayOfWeek: dayOfWeekFromName(dayName),
    })),
  );
}

export function minutesBetween(start: string, end: string) {
  const startDate = parseTime(start);
  const endDate = parseTime(end);
  return (endDate.getTime() - startDate.getTime()) / 60000;
}

export function isAdjacent(aEnd: string, bStart: string, breakMinutes: number) {
  return minutesBetween(aEnd, bStart) <= breakMinutes + 1;
}