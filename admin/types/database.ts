export type Uuid = string;
export type IsoTime = string;
export type IsoDateTime = string;

export type DayName =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type CourseType = "theory" | "lab" | "practical" | "seminar";

export type RoomType =
  | "standard_classroom"
  | "computer_lab"
  | "science_lab"
  | "auditorium"
  | "seminar_room";

export type EmploymentStatus = "active" | "on_leave" | "inactive";
export type SemesterType = "regular" | "summer";
export type ClassroomStatus = "available" | "maintenance" | "unavailable";
export type TimetableStatus = "draft" | "published" | "archived";
export type EventType =
  | "seminar"
  | "workshop"
  | "examination"
  | "department_event"
  | "university_event"
  | "holiday"
  | "other";
export type EventVisibility = "department" | "university";
export type RequestType =
  | "makeup_class"
  | "class_cancellation"
  | "room_change"
  | "schedule_change"
  | "availability_request";
export type RequestStatus = "pending" | "approved" | "rejected";
export type SlotPreference = "morning" | "balanced" | "afternoon";

export type Institution = {
  id: Uuid;
  name: string;
  code: string;
  city: string | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type Department = {
  id: Uuid;
  institution_id: Uuid;
  name: string;
  code: string;
  slug: string;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type AcademicYear = {
  id: Uuid;
  institution_id: Uuid;
  label: string;
  starts_on: string;
  ends_on: string;
  is_current: boolean;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type AcademicTerm = {
  id: Uuid;
  academic_year_id: Uuid;
  name: string;
  starts_on: string;
  ends_on: string;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type Program = {
  id: Uuid;
  department_id: Uuid;
  name: string;
  code: string;
  degree_level: string;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type DevIdentity = {
  id: Uuid;
  display_name: string;
  email: string;
  role: string;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
};

export type Workspace = {
  id: Uuid;
  institution_id: Uuid;
  department_id: Uuid;
  academic_year_id: Uuid;
  name: string;
  slug: string;
  created_by: Uuid | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type WorkspaceSettings = {
  id: Uuid;
  workspace_id: Uuid;
  semester_count: number;
  working_days: DayName[];
  opening_time: IsoTime;
  closing_time: IsoTime;
  lecture_duration_minutes: number;
  break_duration_minutes: number;
  lunch_break_enabled: boolean;
  lunch_break_start: IsoTime | null;
  lunch_break_end: IsoTime | null;
  slot_preference: SlotPreference;
  avoid_teacher_back_to_back: boolean;
  reduce_student_idle: boolean;
  distribute_lectures: boolean;
  balance_teacher_workload: boolean;
  max_daily_lectures_per_section: number;
  treat_back_to_back_as_hard: boolean;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
};

export type Semester = {
  id: Uuid;
  workspace_id: Uuid;
  program_id: Uuid;
  academic_year_id: Uuid;
  academic_term_id: Uuid | null;
  number: number;
  name: string;
  semester_type: SemesterType;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type Section = {
  id: Uuid;
  workspace_id: Uuid;
  semester_id: Uuid;
  program_id: Uuid;
  name: string;
  capacity: number;
  student_count: number | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type Student = {
  id: Uuid;
  identity_id: Uuid;
  full_name: string;
  email: string;
  campus_city: string;
  institution_id: Uuid | null;
  department_id: Uuid;
  workspace_id: Uuid;
  program_id: Uuid | null;
  semester_id: Uuid;
  section_id: Uuid;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type Teacher = {
  id: Uuid;
  workspace_id: Uuid;
  department_id: Uuid;
  full_name: string;
  official_email: string;
  designation: string;
  qualification: string;
  avatar_url: string | null;
  phone: string | null;
  employment_status: EmploymentStatus;
  claimed_at: IsoDateTime | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type TeacherInvite = {
  id: Uuid;
  teacher_id: Uuid;
  workspace_id: Uuid;
  token_hash: string;
  expires_at: IsoDateTime;
  used_at: IsoDateTime | null;
  revoked_at: IsoDateTime | null;
  created_by: Uuid | null;
  created_at: IsoDateTime;
};

export type TeacherAvailability = {
  id: Uuid;
  teacher_id: Uuid;
  day_of_week: number;
  start_time: IsoTime;
  end_time: IsoTime;
  is_available: boolean;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
};

export type Course = {
  id: Uuid;
  workspace_id: Uuid;
  department_id: Uuid;
  code: string;
  title: string;
  credit_hours: number;
  course_type: CourseType;
  description: string | null;
  default_duration_minutes: number;
  weekly_sessions: number;
  required_room_type: RoomType | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type CourseOffering = {
  id: Uuid;
  workspace_id: Uuid;
  course_id: Uuid;
  semester_id: Uuid;
  section_id: Uuid;
  teacher_id: Uuid | null;
  weekly_sessions: number;
  duration_minutes: number;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type Classroom = {
  id: Uuid;
  institution_id: Uuid;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  room_type: RoomType;
  equipment: string[];
  availability_status: ClassroomStatus;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type TimetableVersion = {
  id: Uuid;
  workspace_id: Uuid;
  academic_term_id: Uuid | null;
  label: string;
  status: TimetableStatus;
  notes: string | null;
  generation_meta: Record<string, unknown>;
  published_at: IsoDateTime | null;
  published_by: Uuid | null;
  supersedes_id: Uuid | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type ScheduledClass = {
  id: Uuid;
  timetable_version_id: Uuid;
  course_offering_id: Uuid;
  course_id: Uuid;
  teacher_id: Uuid;
  section_id: Uuid;
  classroom_id: Uuid;
  day_of_week: number;
  start_time: IsoTime;
  end_time: IsoTime;
  source: "manual" | "generated";
  warning_codes: string[];
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type EventRecord = {
  id: Uuid;
  institution_id: Uuid;
  workspace_id: Uuid | null;
  title: string;
  description: string | null;
  event_type: EventType;
  starts_at: IsoDateTime;
  ends_at: IsoDateTime;
  venue: string | null;
  classroom_id: Uuid | null;
  reserves_classroom: boolean;
  organizer: string | null;
  visibility: EventVisibility;
  registration_url: string | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type RequestRecord = {
  id: Uuid;
  workspace_id: Uuid;
  request_type: RequestType;
  status: RequestStatus;
  title: string;
  description: string | null;
  requester_name: string;
  requester_role: "admin" | "teacher" | "student";
  scheduled_class_id: Uuid | null;
  payload: Record<string, unknown>;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
  deleted_at: IsoDateTime | null;
};

export type RequestDecision = {
  id: Uuid;
  request_id: Uuid;
  decision: "approved" | "rejected";
  decided_by: Uuid | null;
  note: string | null;
  created_at: IsoDateTime;
};

export type WorkspaceWithRelations = Workspace & {
  department: Department;
  institution: Institution;
  academic_year: AcademicYear;
  settings: WorkspaceSettings | null;
};

export type ScheduledClassView = ScheduledClass & {
  course: Pick<Course, "id" | "code" | "title" | "course_type">;
  teacher: Pick<Teacher, "id" | "full_name">;
  section: Pick<Section, "id" | "name">;
  classroom: Pick<Classroom, "id" | "name" | "capacity" | "room_type" | "floor" | "building">;
};

export type CourseOfferingView = CourseOffering & {
  course: Course;
  section: Section;
  teacher: Teacher | null;
  semester: Semester;
};
