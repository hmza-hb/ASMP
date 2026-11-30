import {
  BookOpenIcon,
  Building2Icon,
  CalendarDaysIcon,
  CalendarRangeIcon,
  GraduationCapIcon,
  InboxIcon,
  LayoutGridIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";

export const NAV_SECTIONS = [
  {
    title: "Overview",
    items: [{ href: "", label: "Overview", icon: LayoutGridIcon }],
  },
  {
    title: "Academic",
    items: [
      { href: "/timetable", label: "Timetable", icon: CalendarRangeIcon },
      { href: "/courses", label: "Courses", icon: BookOpenIcon },
      { href: "/semesters", label: "Semesters", icon: GraduationCapIcon },
      { href: "/sections", label: "Sections", icon: LayoutGridIcon },
      { href: "/teachers", label: "Teachers", icon: UsersIcon },
      { href: "/classrooms", label: "Classrooms", icon: Building2Icon },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/requests", label: "Requests", icon: InboxIcon },
      { href: "/events", label: "Events", icon: CalendarDaysIcon },
    ],
  },
  {
    title: "System",
    items: [{ href: "/settings", label: "Workspace Settings", icon: SettingsIcon }],
  },
] as const;
