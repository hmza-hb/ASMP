"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { completeTeacherOnboardingAction } from "@/app/actions/onboarding";
import { pagePadX, primaryButton, touchHeight } from "@/lib/mobile-layout";
import type { CampusOption, DepartmentOption } from "@/lib/db/catalog";
import { firstName } from "@/lib/format";
import { cn } from "@/lib/utils";

type TeacherOption = {
  id: string;
  full_name: string;
  official_email: string;
  designation: string;
};

export function TeacherOnboarding({
  name,
  email,
  campuses,
  initialDepartments,
}: {
  name: string;
  email: string;
  campuses: CampusOption[];
  initialDepartments: Record<string, DepartmentOption[]>;
}) {
  const [city, setCity] = useState(campuses[0]?.city ?? "");
  const [workspaceId, setWorkspaceId] = useState("");
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [teacherId, setTeacherId] = useState("");
  const [loading, setLoading] = useState(false);
  const [pending, start] = useTransition();
  const departments = initialDepartments[city] ?? [];

  async function loadTeachers(nextWorkspace: string) {
    setLoading(true);
    try {
      const response = await fetch(`/api/catalog?kind=teachers&workspaceId=${nextWorkspace}`);
      const json = (await response.json()) as { items: TeacherOption[] };
      const items = json.items ?? [];
      setTeachers(items);
      const matched = items.find(
        (item) => item.official_email.toLowerCase() === email.toLowerCase(),
      );
      setTeacherId(matched?.id ?? items[0]?.id ?? "");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn(pagePadX, "safe-top flex min-h-dvh w-full flex-col bg-background pt-2")}>
      <p className="mt-4 text-[15px] text-muted">Hey {firstName(name)}</p>
      <h1 className="mt-1 text-[clamp(1.75rem,6vw,2.125rem)] font-bold tracking-tight">Find your profile</h1>
      <p className="mt-2 text-[15px] leading-[1.45] text-muted">
        We look you up in the department the HoD already created. If your email is not on the list,
        pick yourself for now.
      </p>

      <div className="mt-6 space-y-3">
        <select
          value={city}
          onChange={(event) => {
            setCity(event.target.value);
            setWorkspaceId("");
            setTeachers([]);
          }}
          className={cn(touchHeight, "w-full rounded-2xl bg-white px-4 text-[17px] outline-none ring-1 ring-black/5")}
        >
          {campuses.map((item) => (
            <option key={item.city} value={item.city}>
              {item.city}
            </option>
          ))}
        </select>
        <select
          value={workspaceId}
          onChange={(event) => {
            const value = event.target.value;
            setWorkspaceId(value);
            if (value) void loadTeachers(value);
          }}
          className={cn(touchHeight, "w-full rounded-2xl bg-white px-4 text-[17px] outline-none ring-1 ring-black/5")}
        >
          <option value="">Department</option>
          {departments.map((item) => (
            <option key={item.workspaceId} value={item.workspaceId}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <div className="content-scroll mt-4 space-y-2 pb-4">
        {loading ? <p className="text-[15px] text-muted">Loading faculty…</p> : null}
        {teachers.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTeacherId(item.id)}
            className={cn(
              touchHeight,
              "w-full rounded-2xl bg-white px-4 py-3 text-left ring-1 active:scale-[0.99]",
              teacherId === item.id ? "ring-2 ring-blue" : "ring-black/5",
            )}
          >
            <div className="text-[17px] font-semibold">{item.full_name}</div>
            <div className="text-[13px] text-muted">
              {item.designation} · {item.official_email}
            </div>
          </button>
        ))}
        {workspaceId && !loading && teachers.length === 0 ? (
          <p className="rounded-2xl bg-white px-4 py-6 text-[15px] leading-relaxed text-muted ring-1 ring-black/5">
            No teachers in this workspace yet. Ask the HoD to add you from the admin app.
          </p>
        ) : null}
      </div>

      <div className="safe-bottom-stack shrink-0 pt-2">
        <button
          type="button"
          disabled={!teacherId || pending}
          className={cn(primaryButton, "bg-black text-white")}
          onClick={() => {
            start(async () => {
              const result = await completeTeacherOnboardingAction({ teacherId });
              if (result && !result.ok) toast.error(result.error);
            });
          }}
        >
          {pending ? "Saving…" : "Open my timetable"}
        </button>
      </div>
    </div>
  );
}