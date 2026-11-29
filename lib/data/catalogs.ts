import type {
  CourseType,
  DayName,
  EventType,
  RequestType,
  RoomType,
} from "@/types/database";

export const DAY_NAMES: DayName[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const DEFAULT_WORKING_DAYS: DayName[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
];

export const COURSE_TYPES: { value: CourseType; label: string }[] = [
  { value: "theory", label: "Theory" },
  { value: "lab", label: "Lab" },
  { value: "practical", label: "Practical" },
  { value: "seminar", label: "Seminar" },
];

export const ROOM_TYPES: { value: RoomType; label: string }[] = [
  { value: "standard_classroom", label: "Standard classroom" },
  { value: "computer_lab", label: "Computer lab" },
  { value: "science_lab", label: "Science lab" },
  { value: "auditorium", label: "Auditorium" },
  { value: "seminar_room", label: "Seminar room" },
];

export const DESIGNATIONS = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer",
  "Lab Instructor",
  "Visiting Faculty",
] as const;

export const EMPLOYMENT_STATUSES = [
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On leave" },
  { value: "inactive", label: "Inactive" },
] as const;

export const SEMESTER_TYPES = [
  { value: "regular", label: "Regular semester" },
  { value: "summer", label: "Summer semester" },
] as const;

export const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: "seminar", label: "Seminar" },
  { value: "workshop", label: "Workshop" },
  { value: "examination", label: "Examination" },
  { value: "department_event", label: "Department event" },
  { value: "university_event", label: "University event" },
  { value: "holiday", label: "Holiday" },
  { value: "other", label: "Other" },
];

export const REQUEST_TYPES: { value: RequestType; label: string }[] = [
  { value: "makeup_class", label: "Makeup class" },
  { value: "class_cancellation", label: "Class cancellation" },
  { value: "room_change", label: "Room change" },
  { value: "schedule_change", label: "Schedule change" },
  { value: "availability_request", label: "Availability request" },
];

export const ROOM_COMPATIBILITY: Record<CourseType, RoomType[]> = {
  theory: ["standard_classroom", "seminar_room", "auditorium"],
  lab: ["computer_lab", "science_lab"],
  practical: ["computer_lab", "science_lab", "standard_classroom"],
  seminar: ["seminar_room", "auditorium", "standard_classroom"],
};

export function isoDayName(dayOfWeek: number): DayName {
  return DAY_NAMES[dayOfWeek - 1] ?? "monday";
}

export function dayOfWeekFromName(name: DayName): number {
  return DAY_NAMES.indexOf(name) + 1;
}
