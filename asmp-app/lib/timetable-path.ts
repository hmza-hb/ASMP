import { NUML_CAMPUSES } from "@/lib/data/campuses";
import { DEPARTMENT_MASTER } from "@/lib/data/departments";

const CAMPUS_CODE: Record<string, string> = Object.fromEntries(
  NUML_CAMPUSES.map((item) => [item.city, item.code]),
);

export function campusShortCode(city: string | null | undefined) {
  const key = (city ?? "").trim();
  if (!key) return "";
  return CAMPUS_CODE[key] ?? key.toLowerCase().slice(0, 3);
}

export function programShortCode(input: {
  programCode?: string | null;
  departmentSlug?: string | null;
  departmentCode?: string | null;
}) {
  const direct = (input.programCode ?? "").trim();
  if (direct) return direct.toLowerCase();

  const slug = (input.departmentSlug ?? "").trim();
  if (slug) {
    const master = DEPARTMENT_MASTER.find((item) => item.slug === slug);
    if (master) return master.defaultProgram.code.toLowerCase();
  }

  const deptCode = (input.departmentCode ?? "").trim();
  if (deptCode) {
    const master = DEPARTMENT_MASTER.find((item) => item.code === deptCode);
    if (master) return master.defaultProgram.code.toLowerCase();
  }

  return "";
}

export function semesterShortNumber(number: number | null | undefined, name?: string | null) {
  if (typeof number === "number" && Number.isFinite(number)) return String(number);
  const match = (name ?? "").match(/\d+/);
  return match?.[0] ?? "";
}

export function sectionShortCode(name: string | null | undefined) {
  const raw = (name ?? "").trim();
  if (!raw) return "";
  const letter = raw.match(/(?:section\s*)?([a-z])\b/i)?.[1] ?? raw.match(/^([a-z])$/i)?.[1];
  if (letter) return letter.toLowerCase();
  return raw.toLowerCase().replace(/\s+/g, "");
}

export type TimetablePathParts = {
  campusCity?: string | null;
  campusCode?: string | null;
  programCode?: string | null;
  departmentSlug?: string | null;
  departmentCode?: string | null;
  semesterNumber?: number | null;
  semesterName?: string | null;
  sectionName?: string | null;
};

export function formatTimetablePath(parts: TimetablePathParts) {
  const campus =
    (parts.campusCode ?? "").trim().toLowerCase() || campusShortCode(parts.campusCity);
  const program = programShortCode(parts);
  const semester = semesterShortNumber(parts.semesterNumber, parts.semesterName);
  const section = sectionShortCode(parts.sectionName);
  const segments = [campus, program, semester, section].filter(Boolean);
  return segments.join("/");
}