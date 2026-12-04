import { DAY_NAMES } from "@/lib/data/catalogs";
import { hhmm } from "@/lib/format";
import type {
  AcademicTerm,
  DayName,
  Program,
  ScheduledClassView,
  Section,
  Semester,
} from "@/types/database";

export const PRINT_SLOTS = [
  { index: 1, start: "08:00", end: "09:20", label: "S-1 (8:00 - 9:20)" },
  { index: 2, start: "09:30", end: "10:50", label: "S-2 (9:30 - 10:50)" },
  { index: 3, start: "11:00", end: "12:20", label: "S-3 (11:00 - 12:20)" },
  { index: 4, start: "12:30", end: "13:50", label: "S-4 (12:30 - 1:50)" },
  { index: 5, start: "14:00", end: "15:20", label: "S-5 (2:00 - 3:20)" },
  { index: 6, start: "15:30", end: "16:50", label: "S-6 (3:30 - 4:50)" },
] as const;

export const PRINT_DAY_COLORS: Record<string, string> = {
  monday: "#FF0000",
  tuesday: "#196B24",
  wednesday: "#215C98",
  thursday: "#782170",
  friday: "#BE5014",
  saturday: "#333333",
  sunday: "#333333",
};

const SECTION_ORDER = ["M1", "M2", "M3", "A", "B", "C"];

export type PrintCellClass = {
  title: string;
  room: string;
  teacher: string;
};

export type PrintSectionRow = {
  sectionId: string;
  sectionLabel: string;
  cells: PrintCellClass[][];
};

export type PrintSemesterBlock = {
  semesterId: string;
  semesterLabel: string;
  rows: PrintSectionRow[];
};

export type PrintDayPage = {
  dayOfWeek: number;
  dayName: string;
  color: string;
  semesters: PrintSemesterBlock[];
};

function minutes(value: string) {
  const [hours, mins] = hhmm(value).split(":").map(Number);
  return hours * 60 + mins;
}

function overlaps(start: string, end: string, slotStart: string, slotEnd: string) {
  return minutes(start) < minutes(slotEnd) && minutes(end) > minutes(slotStart);
}

function printTime(value: string) {
  const [hours, mins] = hhmm(value).split(":").map(Number);
  const hour12 = hours % 12 || 12;
  if (mins === 0) return `${hour12}:00`;
  return `${hour12}:${mins.toString().padStart(2, "0")}`;
}

function isStandardDuration(start: string, end: string) {
  const startTime = hhmm(start);
  const endTime = hhmm(end);
  return PRINT_SLOTS.some(
    (slot) => slot.start === startTime && Math.abs(minutes(endTime) - minutes(slot.end)) <= 5,
  );
}

function roomLine(classroom: { name: string; floor?: string | null }) {
  const floor = classroom.floor?.trim();
  if (!floor || floor === "-" || floor === "—") return classroom.name;
  return `${classroom.name} - ${floor}`;
}

export function sectionCode(name: string) {
  const parts = name.split(/[·•]/).map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) return parts[parts.length - 1]!;
  return name.replace(/^\d+\s*[-/]\s*/, "").trim() || name;
}

function sectionRank(name: string) {
  const code = sectionCode(name);
  const index = SECTION_ORDER.indexOf(code);
  return index === -1 ? `z-${code}` : String(index).padStart(2, "0");
}

function ordinalSemester(number: number) {
  const value = number % 100;
  const suffix =
    value >= 11 && value <= 13
      ? "th"
      : number % 10 === 1
        ? "st"
        : number % 10 === 2
          ? "nd"
          : number % 10 === 3
            ? "rd"
            : "th";
  return `${number}${suffix} Semester`;
}

export function semesterPrintLabel(semester: Pick<Semester, "number" | "name">) {
  if (/\d+(st|nd|rd|th)\s+Semester/i.test(semester.name)) return semester.name;
  return ordinalSemester(semester.number);
}

function classCell(item: ScheduledClassView): PrintCellClass {
  const start = hhmm(item.start_time);
  const end = hhmm(item.end_time);
  const title = isStandardDuration(start, end)
    ? item.course.title
    : `${item.course.title} (${printTime(start)} - ${printTime(end)})`;
  return {
    title,
    room: roomLine(item.classroom),
    teacher: item.teacher.full_name,
  };
}

export function printTimetableTitle(input: {
  term: AcademicTerm | null;
  program: Program | null;
  versionLabel: string | null;
  openingTime: string;
}) {
  if (input.term && input.program) {
    const year = input.term.name.toLowerCase().includes("fall")
      ? input.term.starts_on.slice(0, 4)
      : input.term.ends_on.slice(0, 4);
    const shift = minutes(input.openingTime) >= 12 * 60 ? "Evening" : "Morning";
    return `Time Table - ${input.term.name} ${year} - ${input.program.name} (${shift})`;
  }
  if (input.versionLabel) return `Time Table - ${input.versionLabel}`;
  return "Time Table";
}

export function buildPrintPages(input: {
  classes: ScheduledClassView[];
  semesters: Array<Pick<Semester, "id" | "number" | "name">>;
  sections: Section[];
  workingDays: DayName[];
  semesterCount?: number;
}): PrintDayPage[] {
  const days = input.workingDays.length > 0 ? input.workingDays : DAY_NAMES.slice(0, 5);
  const existing = [...input.semesters].sort((a, b) => a.number - b.number);
  const count = Math.max(
    input.semesterCount ?? 0,
    existing.reduce((max, item) => Math.max(max, item.number), 0),
  );
  const byNumber = new Map(existing.map((item) => [item.number, item]));
  const semesters = Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    return (
      byNumber.get(number) ?? {
        id: `__empty-${number}`,
        number,
        name: ordinalSemester(number),
      }
    );
  });
  const scheduledSectionIds = new Set(input.classes.map((item) => item.section_id));
  const sectionsBySemester = new Map<string, Section[]>();
  for (const section of input.sections) {
    if (!scheduledSectionIds.has(section.id)) continue;
    const list = sectionsBySemester.get(section.semester_id) ?? [];
    list.push(section);
    sectionsBySemester.set(section.semester_id, list);
  }
  for (const list of sectionsBySemester.values()) {
    list.sort((a, b) => sectionRank(a.name).localeCompare(sectionRank(b.name)));
  }

  return days.map((dayName) => {
    const dayOfWeek = DAY_NAMES.indexOf(dayName) + 1;
    const dayClasses = input.classes.filter((item) => item.day_of_week === dayOfWeek);
    return {
      dayOfWeek,
      dayName: dayName.charAt(0).toUpperCase() + dayName.slice(1),
      color: PRINT_DAY_COLORS[dayName] ?? "#333333",
      semesters: semesters.map((semester) => {
        const sections = sectionsBySemester.get(semester.id) ?? [];
        const rows = (sections.length > 0 ? sections : [null]).map((section) => {
          const cells = PRINT_SLOTS.map((slot) => {
            if (!section) return [];
            return dayClasses
              .filter(
                (item) =>
                  item.section_id === section.id &&
                  overlaps(item.start_time, item.end_time, slot.start, slot.end),
              )
              .map(classCell);
          });
          return {
            sectionId: section?.id ?? `${semester.id}-empty`,
            sectionLabel: section ? sectionCode(section.name) : "",
            cells,
          };
        });
        return {
          semesterId: semester.id,
          semesterLabel: semesterPrintLabel(semester),
          rows,
        };
      }),
    };
  });
}
