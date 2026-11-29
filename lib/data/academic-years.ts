/** Academic years offered during onboarding (app source of truth; synced to Supabase on workspace creation). */
export const NUML_ACADEMIC_YEARS = [
  {
    key: "2024-2025",
    label: "2024 – 2025",
    startsOn: "2024-09-01",
    endsOn: "2025-06-30",
    isCurrent: false,
  },
  {
    key: "2025-2026",
    label: "2025 – 2026",
    startsOn: "2025-09-01",
    endsOn: "2026-06-30",
    isCurrent: true,
  },
  {
    key: "2026-2027",
    label: "2026 – 2027",
    startsOn: "2026-09-01",
    endsOn: "2027-06-30",
    isCurrent: false,
  },
] as const;

export type NumlAcademicYearKey = (typeof NUML_ACADEMIC_YEARS)[number]["key"];

export function getNumlAcademicYear(key: string) {
  return NUML_ACADEMIC_YEARS.find((item) => item.key === key) ?? null;
}