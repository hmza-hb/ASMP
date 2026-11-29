import { z } from "zod";
import { NUML_ACADEMIC_YEARS } from "@/lib/data/academic-years";
import { NUML_CAMPUS_CITIES } from "@/lib/data/campuses";
import { DEPARTMENT_MASTER } from "@/lib/data/departments";

const dayName = z.enum([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");

const openingHoursRefine = {
  refine: (value: { closingTime: string; openingTime: string }) =>
    value.closingTime > value.openingTime,
  message: "Closing time must be after opening time",
  path: ["closingTime"] as const,
};

const onboardingBaseSchema = z.object({
  departmentId: z.string().uuid(),
  institutionId: z.string().uuid(),
  academicYearId: z.string().uuid(),
  workspaceName: z.string().min(3).max(80),
  semesterCount: z.coerce.number().int().min(1).max(16),
  workingDays: z.array(dayName).min(1, "Select at least one working day"),
  openingTime: time,
  closingTime: time,
  lectureDurationMinutes: z.coerce.number().int().min(30).max(240),
  breakDurationMinutes: z.coerce.number().int().min(0).max(60),
  lunchBreakEnabled: z.boolean(),
  lunchBreakStart: time.optional().or(z.literal("")),
  lunchBreakEnd: time.optional().or(z.literal("")),
  slotPreference: z.enum(["morning", "balanced", "afternoon"]),
  avoidTeacherBackToBack: z.boolean(),
  reduceStudentIdle: z.boolean(),
  distributeLectures: z.boolean(),
  balanceTeacherWorkload: z.boolean(),
  maxDailyLecturesPerSection: z.coerce.number().int().min(1).max(8),
});

export const onboardingSchema = onboardingBaseSchema.refine(openingHoursRefine.refine, {
  message: openingHoursRefine.message,
  path: [...openingHoursRefine.path],
});

export const teacherSchema = z.object({
  fullName: z.string().min(2).max(80),
  officialEmail: z.email(),
  designation: z.string().min(2).max(80).optional().or(z.literal("")),
  qualification: z.string().max(120).optional().or(z.literal("")),
  phone: z.string().max(30).optional().or(z.literal("")),
  avatarUrl: z.url().optional().or(z.literal("")),
  employmentStatus: z.enum(["active", "on_leave", "inactive"]),
});

export const teacherAvailabilitySchema = z.object({
  windows: z.array(
    z.object({
      dayOfWeek: z.number().int().min(1).max(7),
      startTime: time,
      endTime: time,
      isAvailable: z.boolean(),
    }),
  ),
});

export const courseSchema = z.object({
  code: z.string().min(2).max(20),
  title: z.string().min(2).max(120),
  creditHours: z.coerce.number().min(0.5).max(6),
  courseType: z.enum(["theory", "lab", "practical", "seminar"]),
  description: z.string().max(2000).optional().or(z.literal("")),
  defaultDurationMinutes: z.coerce.number().int().min(30).max(240),
  weeklySessions: z.coerce.number().int().min(1).max(8),
  requiredRoomType: z
    .enum([
      "standard_classroom",
      "computer_lab",
      "science_lab",
      "auditorium",
      "seminar_room",
    ])
    .optional()
    .or(z.literal("")),
  semesterIds: z.array(z.string().uuid()),
});

export const semesterSchema = z.object({
  number: z.coerce.number().int().min(1).max(16),
  name: z.string().min(2).max(60),
  programId: z.string().uuid(),
  academicTermId: z.string().uuid().optional().or(z.literal("")),
  semesterType: z.enum(["regular", "summer"]),
});

export const sectionSchema = z.object({
  name: z.string().min(2).max(40),
  semesterId: z.string().uuid(),
  programId: z.string().uuid(),
  capacity: z.coerce.number().int().min(1).max(500),
  studentCount: z.coerce.number().int().min(0).max(500).optional().or(z.literal("")),
});

export const classroomSchema = z.object({
  name: z.string().min(2).max(40),
  building: z.string().min(1).max(60),
  floor: z.string().min(1).max(20),
  capacity: z.coerce.number().int().min(1).max(2000),
  roomType: z.enum([
    "standard_classroom",
    "computer_lab",
    "science_lab",
    "auditorium",
    "seminar_room",
  ]),
  equipment: z.string().optional().or(z.literal("")),
  availabilityStatus: z.enum(["available", "maintenance", "unavailable"]),
});

export const offeringSchema = z.object({
  courseId: z.string().uuid(),
  semesterId: z.string().uuid(),
  sectionId: z.string().uuid(),
  teacherId: z.string().uuid().optional().or(z.literal("")),
  weeklySessions: z.coerce.number().int().min(1).max(8),
  durationMinutes: z.coerce.number().int().min(30).max(240),
});

export const scheduledClassSchema = z.object({
  courseOfferingId: z.string().uuid(),
  teacherId: z.string().uuid(),
  sectionId: z.string().uuid(),
  classroomId: z.string().uuid(),
  dayOfWeek: z.coerce.number().int().min(1).max(7),
  startTime: time,
  endTime: time,
});

export const generateTimetableSchema = z.object({
  semesterIds: z.array(z.string().uuid()).min(1),
  sectionIds: z.array(z.string().uuid()).min(1),
  replaceExisting: z.boolean(),
});

export const eventSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().max(2000).optional().or(z.literal("")),
  eventType: z.enum([
    "seminar",
    "workshop",
    "examination",
    "department_event",
    "university_event",
    "holiday",
    "other",
  ]),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  venue: z.string().max(80).optional().or(z.literal("")),
  classroomId: z.string().uuid().optional().or(z.literal("")),
  reservesClassroom: z.boolean(),
  organizer: z.string().max(80).optional().or(z.literal("")),
  visibility: z.enum(["department", "university"]),
  registrationUrl: z.url().optional().or(z.literal("")),
});

export const requestSchema = z.object({
  requestType: z.enum([
    "makeup_class",
    "class_cancellation",
    "room_change",
    "schedule_change",
    "availability_request",
  ]),
  title: z.string().min(2).max(120),
  description: z.string().max(2000).optional().or(z.literal("")),
  requesterName: z.string().min(2).max(80),
  requesterRole: z.enum(["admin", "teacher", "student"]),
});

export const workspaceSettingsSchema = onboardingBaseSchema
  .omit({
    departmentId: true,
    institutionId: true,
    academicYearId: true,
    workspaceName: true,
    semesterCount: true,
  })
  .extend({
    name: z.string().min(3).max(80),
    semesterCount: z.coerce.number().int().min(1).max(16),
  })
  .refine(openingHoursRefine.refine, {
    message: openingHoursRefine.message,
    path: [...openingHoursRefine.path],
  });

const departmentSlugs = DEPARTMENT_MASTER.map((item) => item.slug) as [string, ...string[]];
const academicYearKeys = NUML_ACADEMIC_YEARS.map((item) => item.key) as [string, ...string[]];

const schedulingPreferencesSchema = onboardingBaseSchema.omit({
  departmentId: true,
  institutionId: true,
  academicYearId: true,
  workspaceName: true,
});

export const hodEmailSchema = z.object({
  hodEmail: z.email("Enter the official head-of-department email."),
});

export const numlOnboardingSchema = z
  .object({
    campusCity: z.enum(NUML_CAMPUS_CITIES),
    departmentSlug: z.enum(departmentSlugs),
    academicYearKey: z.enum(academicYearKeys),
    hodEmail: z.email("Enter the official head-of-department email."),
    verificationCode: z.string().trim().min(1, "Enter the verification code from your email."),
    workspaceName: z.string().min(3).max(80).optional(),
  })
  .merge(schedulingPreferencesSchema)
  .refine(openingHoursRefine.refine, {
    message: openingHoursRefine.message,
    path: [...openingHoursRefine.path],
  });

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type NumlOnboardingInput = z.infer<typeof numlOnboardingSchema>;
export type TeacherInput = z.infer<typeof teacherSchema>;
export type CourseInput = z.infer<typeof courseSchema>;
export type SemesterInput = z.infer<typeof semesterSchema>;
export type SectionInput = z.infer<typeof sectionSchema>;
export type ClassroomInput = z.infer<typeof classroomSchema>;
export type OfferingInput = z.infer<typeof offeringSchema>;
export type ScheduledClassInput = z.infer<typeof scheduledClassSchema>;
export type GenerateTimetableInput = z.infer<typeof generateTimetableSchema>;
export type EventInput = z.infer<typeof eventSchema>;
export type RequestInput = z.infer<typeof requestSchema>;
