import { format, parseISO } from "date-fns";
import { isoDayName } from "@/lib/data/catalogs";

export function hhmm(value: string | null | undefined) {
  if (!value) return "";
  return value.slice(0, 5);
}

export function formatDay(dayOfWeek: number) {
  const name = isoDayName(dayOfWeek);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function formatRange(start: string, end: string) {
  return `${hhmm(start)} - ${hhmm(end)}`;
}

/** Compact 12h clock for timetable slots (e.g. 8:00, 9:15, 1:45). */
export function formatSlotTime12h(value: string) {
  const [hours, minutes] = hhmm(value).split(":").map(Number);
  const hour12 = hours % 12 || 12;
  if (minutes === 0) return `${hour12}:00`;
  return `${hour12}:${minutes.toString().padStart(2, "0")}`;
}

export function formatSlotRange12h(start: string, end: string) {
  return `${formatSlotTime12h(start)} – ${formatSlotTime12h(end)}`;
}

export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning.";
  if (hour < 17) return "Good afternoon.";
  return "Good evening.";
}

export function formatDateTime(value: string | null) {
  if (!value) return "Never";
  return format(parseISO(value), "d MMM yyyy, HH:mm");
}

export function formatDate(value: string | null) {
  if (!value) return "";
  return format(parseISO(value), "d MMM yyyy");
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function suggestedWorkspaceName(institutionCode: string, departmentName: string) {
  return `${institutionCode} / ${departmentName}`;
}

export function suggestedWorkspaceSlug(institutionCode: string, departmentSlug: string) {
  return slugify(`${institutionCode}-${departmentSlug}`);
}

export function numlWorkspaceName(campusCity: string, departmentName: string) {
  return `${campusCity} · ${departmentName}`;
}

/** e.g. lahore-computer-science */
export function numlWorkspaceSlug(campusCity: string, departmentSlug: string) {
  return slugify(`${campusCity}-${departmentSlug}`);
}
