import { ROOM_COMPATIBILITY, isoDayName } from "@/lib/data/catalogs";
import { formatDay, hhmm } from "@/lib/format";
import { generateTimeSlots, minutesBetween } from "@/lib/scheduling/slots";
import type {
  Classroom,
  Course,
  CourseType,
  EventRecord,
  ScheduledClass,
  Section,
  Teacher,
  TeacherAvailability,
  WorkspaceSettings,
} from "@/types/database";

export type Conflict = {
  code: string;
  message: string;
  severity: "hard" | "soft";
};

export type ScheduleCandidate = {
  id?: string;
  teacherId: string;
  sectionId: string;
  classroomId: string;
  courseId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

type Lookup = {
  settings: WorkspaceSettings;
  teachers: Teacher[];
  sections: Section[];
  classrooms: Classroom[];
  courses: Course[];
  existing: ScheduledClass[];
  events: EventRecord[];
  availability: TeacherAvailability[];
};

function overlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return hhmm(aStart) < hhmm(bEnd) && hhmm(aEnd) > hhmm(bStart);
}

function teacherName(lookup: Lookup, id: string) {
  return lookup.teachers.find((item) => item.id === id)?.full_name ?? "This teacher";
}

function sectionName(lookup: Lookup, id: string) {
  return lookup.sections.find((item) => item.id === id)?.name ?? "This section";
}

function classroomName(lookup: Lookup, id: string) {
  return lookup.classrooms.find((item) => item.id === id)?.name ?? "This room";
}

export function roomMatchesCourse(course: Course, classroom: Classroom) {
  if (course.required_room_type) {
    return classroom.room_type === course.required_room_type;
  }
  return ROOM_COMPATIBILITY[course.course_type as CourseType].includes(
    classroom.room_type,
  );
}

export function teacherIsAvailable(
  availability: TeacherAvailability[],
  teacherId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
) {
  const windows = availability.filter((item) => item.teacher_id === teacherId);
  if (windows.length === 0) return true;

  const dayWindows = windows.filter((item) => item.day_of_week === dayOfWeek);
  if (dayWindows.length === 0) return true;

  const blocked = dayWindows.some(
    (item) =>
      !item.is_available && overlap(startTime, endTime, item.start_time, item.end_time),
  );
  if (blocked) return false;

  const availableWindows = dayWindows.filter((item) => item.is_available);
  if (availableWindows.length === 0) return !blocked;

  return availableWindows.some(
    (item) =>
      hhmm(item.start_time) <= hhmm(startTime) && hhmm(item.end_time) >= hhmm(endTime),
  );
}

export function validateCandidate(
  candidate: ScheduleCandidate,
  lookup: Lookup,
): Conflict[] {
  const conflicts: Conflict[] = [];
  const start = hhmm(candidate.startTime);
  const end = hhmm(candidate.endTime);
  const slots = generateTimeSlots(lookup.settings);
  const dayName = isoDayName(candidate.dayOfWeek);

  if (!lookup.settings.working_days.includes(dayName)) {
    conflicts.push({
      code: "working_days",
      severity: "hard",
      message: `Classes cannot be scheduled on ${formatDay(candidate.dayOfWeek)}.`,
    });
  }

  if (start < hhmm(lookup.settings.opening_time) || end > hhmm(lookup.settings.closing_time)) {
    conflicts.push({
      code: "working_hours",
      severity: "hard",
      message: "Class must fall within university working hours.",
    });
  }

  const slotExists = slots.some(
    (slot) =>
      slot.dayOfWeek === candidate.dayOfWeek &&
      slot.start === start &&
      minutesBetween(start, end) > 0,
  );
  if (!slotExists && conflicts.every((item) => item.code !== "working_hours")) {
    // Allow custom times as long as they sit inside working hours.
  }

  const teacher = lookup.teachers.find((item) => item.id === candidate.teacherId);
  const section = lookup.sections.find((item) => item.id === candidate.sectionId);
  const classroom = lookup.classrooms.find((item) => item.id === candidate.classroomId);
  const course = lookup.courses.find((item) => item.id === candidate.courseId);

  if (teacher?.employment_status !== "active") {
    conflicts.push({
      code: "teacher_inactive",
      severity: "hard",
      message: `${teacher?.full_name ?? "This teacher"} is not available for teaching assignments.`,
    });
  }

  if (
    teacher &&
    !teacherIsAvailable(
      lookup.availability,
      teacher.id,
      candidate.dayOfWeek,
      start,
      end,
    )
  ) {
    conflicts.push({
      code: "teacher_availability",
      severity: "hard",
      message: `${teacher.full_name} is not available during this period.`,
    });
  }

  if (classroom && classroom.availability_status !== "available") {
    conflicts.push({
      code: "room_unavailable",
      severity: "hard",
      message: `Room ${classroom.name} is not available for scheduling.`,
    });
  }

  if (classroom && section && classroom.capacity < section.capacity) {
    conflicts.push({
      code: "room_capacity",
      severity: "hard",
      message: `Room ${classroom.name} capacity (${classroom.capacity}) is insufficient for this section (${section.capacity}).`,
    });
  }

  if (course && classroom && !roomMatchesCourse(course, classroom)) {
    conflicts.push({
      code: "room_type",
      severity: "hard",
      message: `Room ${classroom.name} does not match the course requirement.`,
    });
  }

  for (const other of lookup.existing) {
    if (candidate.id && other.id === candidate.id) continue;
    if (other.day_of_week !== candidate.dayOfWeek) continue;
    if (!overlap(start, end, other.start_time, other.end_time)) continue;

    if (other.teacher_id === candidate.teacherId) {
      conflicts.push({
        code: "teacher_overlap",
        severity: "hard",
        message: `${teacherName(lookup, candidate.teacherId)} is already assigned to another class during this period.`,
      });
    }
    if (other.section_id === candidate.sectionId) {
      conflicts.push({
        code: "section_overlap",
        severity: "hard",
        message: `Section ${sectionName(lookup, candidate.sectionId)} already has a class during this period.`,
      });
    }
    if (other.classroom_id === candidate.classroomId) {
      conflicts.push({
        code: "classroom_overlap",
        severity: "hard",
        message: `Room ${classroomName(lookup, candidate.classroomId)} is occupied by ${sectionName(lookup, other.section_id)} for this time.`,
      });
    }
  }

  for (const event of lookup.events) {
    if (!event.reserves_classroom || event.classroom_id !== candidate.classroomId) continue;
    const eventDay = new Date(event.starts_at).getDay();
    const isoDay = eventDay === 0 ? 7 : eventDay;
    if (isoDay !== candidate.dayOfWeek) continue;
    const eventStart = hhmm(event.starts_at.slice(11, 16));
    const eventEnd = hhmm(event.ends_at.slice(11, 16));
    if (overlap(start, end, eventStart, eventEnd)) {
      conflicts.push({
        code: "event_reservation",
        severity: "hard",
        message: `Room ${classroomName(lookup, candidate.classroomId)} is reserved by ${event.title} during this time.`,
      });
    }
  }

  return conflicts;
}

export function scoreSoftConstraints(
  candidate: ScheduleCandidate,
  assigned: ScheduleCandidate[],
  lookup: Lookup,
) {
  let score = 0;
  const start = hhmm(candidate.startTime);
  const hour = Number(start.slice(0, 2));

  if (lookup.settings.slot_preference === "morning") {
    score += hour <= 10 ? 6 : hour <= 12 ? 3 : 0;
  } else if (lookup.settings.slot_preference === "afternoon") {
    score += hour >= 13 ? 6 : 2;
  } else {
    score += 3;
  }

  const sameTeacherDay = assigned.filter(
    (item) => item.teacherId === candidate.teacherId && item.dayOfWeek === candidate.dayOfWeek,
  );
  if (lookup.settings.avoid_teacher_back_to_back) {
    const adjacent = sameTeacherDay.some(
      (item) =>
        hhmm(item.endTime) === start || hhmm(candidate.endTime) === hhmm(item.startTime),
    );
    if (adjacent) score -= lookup.settings.treat_back_to_back_as_hard ? 50 : 8;
  }

  if (lookup.settings.distribute_lectures) {
    const sameCourseSameDay = assigned.some(
      (item) =>
        item.courseId === candidate.courseId &&
        item.sectionId === candidate.sectionId &&
        item.dayOfWeek === candidate.dayOfWeek,
    );
    if (sameCourseSameDay) score -= 7;
  }

  if (lookup.settings.reduce_student_idle) {
    const sameSectionDay = assigned.filter(
      (item) => item.sectionId === candidate.sectionId && item.dayOfWeek === candidate.dayOfWeek,
    );
    if (sameSectionDay.length > 0) {
      const adjacent = sameSectionDay.some(
        (item) =>
          hhmm(item.endTime) === start || hhmm(candidate.endTime) === hhmm(item.startTime),
      );
      score += adjacent ? 4 : -3;
    }
  }

  if (lookup.settings.balance_teacher_workload) {
    const load = assigned.filter((item) => item.teacherId === candidate.teacherId).length;
    score -= load;
  }

  const dayLoad = assigned.filter(
    (item) => item.sectionId === candidate.sectionId && item.dayOfWeek === candidate.dayOfWeek,
  ).length;
  if (dayLoad >= lookup.settings.max_daily_lectures_per_section) score -= 12;

  return score;
}
