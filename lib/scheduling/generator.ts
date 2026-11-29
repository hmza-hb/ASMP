import { ROOM_COMPATIBILITY } from "@/lib/data/catalogs";
import {
  scoreSoftConstraints,
  teacherIsAvailable,
  validateCandidate,
  type ScheduleCandidate,
} from "@/lib/scheduling/conflicts";
import { generateTimeSlots } from "@/lib/scheduling/slots";
import type {
  Classroom,
  Course,
  CourseOfferingView,
  EventRecord,
  ScheduledClass,
  Section,
  Teacher,
  TeacherAvailability,
  WorkspaceSettings,
} from "@/types/database";

export type GenerationFailure = {
  offeringId: string;
  courseCode: string;
  sectionName: string;
  reason: string;
};

type Placed = ScheduleCandidate & {
  courseOfferingId: string;
  warningCodes: string[];
};

export type GenerationResult = {
  assignments: Placed[];
  unscheduled: GenerationFailure[];
  reasons: string[];
  stats: {
    requested: number;
    placed: number;
    nodes: number;
  };
};

type Demand = {
  offering: CourseOfferingView;
  sessionIndex: number;
};

const MAX_NODES = 50000;
const CANDIDATE_BRANCH = 10;

function roomOk(course: Course, classroom: Classroom) {
  if (classroom.availability_status !== "available") return false;
  if (course.required_room_type) return classroom.room_type === course.required_room_type;
  return ROOM_COMPATIBILITY[course.course_type].includes(classroom.room_type);
}

function tightness(demand: Demand, classrooms: Classroom[]) {
  const course = demand.offering.course;
  const compatible = classrooms.filter((room) => roomOk(course, room)).length;
  const labBias = course.course_type === "lab" || course.course_type === "practical" ? 24 : 0;
  return labBias + demand.offering.weekly_sessions * 5 + (16 - Math.min(compatible, 16));
}

export function generateTimetable(input: {
  settings: WorkspaceSettings;
  offerings: CourseOfferingView[];
  teachers: Teacher[];
  sections: Section[];
  classrooms: Classroom[];
  courses: Course[];
  existing: ScheduledClass[];
  events: EventRecord[];
  availability: TeacherAvailability[];
}): GenerationResult {
  const slots = generateTimeSlots(input.settings);
  const demands: Demand[] = input.offerings
    .filter((offering) => offering.teacher_id)
    .flatMap((offering) =>
      Array.from({ length: offering.weekly_sessions }, (_, sessionIndex) => ({
        offering,
        sessionIndex,
      })),
    )
    .sort((a, b) => tightness(b, input.classrooms) - tightness(a, input.classrooms));

  const unscheduled: GenerationFailure[] = input.offerings
    .filter((offering) => !offering.teacher_id)
    .map((offering) => ({
      offeringId: offering.id,
      courseCode: offering.course.code,
      sectionName: offering.section.name,
      reason: `${offering.course.code} for ${offering.section.name} has no assigned teacher.`,
    }));

  const lookup = {
    settings: input.settings,
    teachers: input.teachers,
    sections: input.sections,
    classrooms: input.classrooms,
    courses: input.courses,
    existing: input.existing,
    events: input.events,
    availability: input.availability,
  };

  let nodes = 0;

  function toExisting(assigned: Placed[]): ScheduledClass[] {
    return [
      ...input.existing,
      ...assigned.map((item) => ({
        id: `${item.courseOfferingId}-${item.dayOfWeek}-${item.startTime}-${item.classroomId}`,
        timetable_version_id: "draft",
        course_offering_id: item.courseOfferingId,
        course_id: item.courseId,
        teacher_id: item.teacherId,
        section_id: item.sectionId,
        classroom_id: item.classroomId,
        day_of_week: item.dayOfWeek,
        start_time: item.startTime,
        end_time: item.endTime,
        source: "generated" as const,
        warning_codes: [],
        created_at: "",
        updated_at: "",
        deleted_at: null,
      })),
    ];
  }

  function candidatesFor(demand: Demand, assigned: Placed[]) {
    const offering = demand.offering;
    const teacherId = offering.teacher_id;
    if (!teacherId) return [];
    const options: Array<{ candidate: Placed; score: number }> = [];

    for (const slot of slots) {
      if (
        !teacherIsAvailable(input.availability, teacherId, slot.dayOfWeek, slot.start, slot.end)
      ) {
        continue;
      }

      for (const classroom of input.classrooms) {
        if (!roomOk(offering.course, classroom)) continue;
        if (classroom.capacity < offering.section.capacity) continue;

        const candidate: Placed = {
          teacherId,
          sectionId: offering.section_id,
          classroomId: classroom.id,
          courseId: offering.course_id,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.start,
          endTime: slot.end,
          courseOfferingId: offering.id,
          warningCodes: [],
        };

        const hard = validateCandidate(candidate, {
          ...lookup,
          existing: toExisting(assigned),
        });
        if (hard.length > 0) continue;

        options.push({
          candidate,
          score: scoreSoftConstraints(candidate, assigned, lookup),
        });
      }
    }

    return options.sort((a, b) => b.score - a.score).slice(0, CANDIDATE_BRANCH);
  }

  function searchComplete(index: number, assigned: Placed[]): boolean {
    if (index >= demands.length) return true;
    if (nodes > MAX_NODES) return false;
    nodes += 1;
    const options = candidatesFor(demands[index], assigned);
    for (const option of options) {
      assigned.push(option.candidate);
      if (searchComplete(index + 1, assigned)) return true;
      assigned.pop();
    }
    return false;
  }

  function searchPartial(index: number, assigned: Placed[]) {
    if (index >= demands.length) return;
    const demand = demands[index];
    const options = candidatesFor(demand, assigned);
    if (options.length === 0) {
      unscheduled.push({
        offeringId: demand.offering.id,
        courseCode: demand.offering.course.code,
        sectionName: demand.offering.section.name,
        reason: `No valid period remains for ${demand.offering.course.code} / ${demand.offering.section.name}.`,
      });
      searchPartial(index + 1, assigned);
      return;
    }
    assigned.push(options[0].candidate);
    searchPartial(index + 1, assigned);
  }

  const assigned: Placed[] = [];
  const complete = searchComplete(0, assigned);
  if (!complete) {
    assigned.length = 0;
    searchPartial(0, assigned);
  }

  const reasons = summarizeFailures(unscheduled, input);

  return {
    assignments: assigned,
    unscheduled: uniqueFailures(unscheduled),
    reasons,
    stats: {
      requested: demands.length + input.offerings.filter((item) => !item.teacher_id).length,
      placed: assigned.length,
      nodes,
    },
  };
}

function uniqueFailures(failures: GenerationFailure[]) {
  const seen = new Set<string>();
  return failures.filter((item) => {
    const key = `${item.offeringId}:${item.reason}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function summarizeFailures(
  failures: GenerationFailure[],
  input: { classrooms: Classroom[]; offerings: CourseOfferingView[] },
) {
  const reasons: string[] = [];
  const labs = input.offerings.filter((item) => item.course.course_type === "lab").length;
  const labRooms = input.classrooms.filter(
    (item) => item.room_type === "computer_lab" || item.room_type === "science_lab",
  ).length;
  if (labs > 0 && labRooms === 0) {
    reasons.push("Insufficient classrooms: lab courses need a computer or science lab.");
  }
  if (input.offerings.some((item) => !item.teacher_id)) {
    reasons.push("Teacher availability conflicts: some courses have no assigned teacher.");
  }
  if (failures.some((item) => item.reason.includes("No valid period"))) {
    reasons.push("Too many required weekly sessions for the configured working hours.");
  }
  if (failures.length > 0 && reasons.length === 0) {
    reasons.push("The solver could not place every class without violating a hard constraint.");
  }
  return reasons;
}
