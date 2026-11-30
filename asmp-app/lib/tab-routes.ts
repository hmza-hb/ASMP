export const STUDENT_TABS = ["/home", "/browse", "/map", "/me"] as const;
export const TEACHER_TABS = ["/home", "/requests", "/map", "/me"] as const;

export type TabRole = "student" | "teacher";

export function tabsForRole(role: TabRole): string[] {
  return role === "student" ? [...STUDENT_TABS] : [...TEACHER_TABS];
}

export function tabSlideDirection(from: string, to: string, role: TabRole) {
  const tabs = tabsForRole(role);
  const prevIdx = tabs.indexOf(from);
  const nextIdx = tabs.indexOf(to);
  if (prevIdx < 0 || nextIdx < 0 || prevIdx === nextIdx) return 0;
  return nextIdx > prevIdx ? 1 : -1;
}