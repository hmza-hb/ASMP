"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { updateWorkspaceSettingsAction } from "@/app/actions/workspace";
import { Field } from "@/components/app/field";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DAY_NAMES } from "@/lib/data/catalogs";
import type { DayName, WorkspaceWithRelations } from "@/types/database";

export function SettingsForm({ workspace }: { workspace: WorkspaceWithRelations }) {
  const router = useRouter();
  const settings = workspace.settings!;
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    name: workspace.name,
    semesterCount: settings.semester_count,
    workingDays: settings.working_days,
    openingTime: settings.opening_time.slice(0, 5),
    closingTime: settings.closing_time.slice(0, 5),
    lectureDurationMinutes: settings.lecture_duration_minutes,
    breakDurationMinutes: settings.break_duration_minutes,
    lunchBreakEnabled: settings.lunch_break_enabled,
    lunchBreakStart: settings.lunch_break_start?.slice(0, 5) ?? "13:00",
    lunchBreakEnd: settings.lunch_break_end?.slice(0, 5) ?? "14:00",
    slotPreference: settings.slot_preference,
    avoidTeacherBackToBack: settings.avoid_teacher_back_to_back,
    reduceStudentIdle: settings.reduce_student_idle,
    distributeLectures: settings.distribute_lectures,
    balanceTeacherWorkload: settings.balance_teacher_workload,
    maxDailyLecturesPerSection: settings.max_daily_lectures_per_section,
  });

  return (
    <div>
      <PageHeader
        title="Workspace Settings"
        description="Academic timing and scheduling preferences for this department."
      />
      <form
        className="max-w-xl space-y-4 px-6 py-6"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          const result = await updateWorkspaceSettingsAction(workspace.id, workspace.slug, form);
          setPending(false);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Settings saved.");
          router.refresh();
        }}
      >
        <Field label="Workspace name">
          <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Opening time">
            <Input
              type="time"
              value={form.openingTime}
              onChange={(event) => setForm({ ...form, openingTime: event.target.value })}
            />
          </Field>
          <Field label="Closing time">
            <Input
              type="time"
              value={form.closingTime}
              onChange={(event) => setForm({ ...form, closingTime: event.target.value })}
            />
          </Field>
          <Field label="Lecture duration">
            <Input
              type="number"
              value={form.lectureDurationMinutes}
              onChange={(event) =>
                setForm({ ...form, lectureDurationMinutes: Number(event.target.value) })
              }
            />
          </Field>
          <Field label="Break duration">
            <Input
              type="number"
              value={form.breakDurationMinutes}
              onChange={(event) =>
                setForm({ ...form, breakDurationMinutes: Number(event.target.value) })
              }
            />
          </Field>
        </div>
        <Field label="Working days">
          <div className="flex flex-wrap gap-3">
            {DAY_NAMES.map((day) => (
              <label key={day} className="flex items-center gap-2 text-[13px] capitalize">
                <Checkbox
                  checked={form.workingDays.includes(day)}
                  onCheckedChange={(checked) => {
                    const workingDays = checked
                      ? [...form.workingDays, day]
                      : form.workingDays.filter((item) => item !== day);
                    setForm({ ...form, workingDays: workingDays as DayName[] });
                  }}
                />
                {day.slice(0, 3)}
              </label>
            ))}
          </div>
        </Field>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
          <p className="text-[13px]">Lunch break</p>
          <Switch
            checked={form.lunchBreakEnabled}
            onCheckedChange={(value) => setForm({ ...form, lunchBreakEnabled: value })}
          />
        </div>
        <div className="grid gap-2 rounded-lg border border-border p-3">
          {[
            ["avoidTeacherBackToBack", "Avoid teacher back-to-back classes"],
            ["reduceStudentIdle", "Reduce student idle periods"],
            ["distributeLectures", "Distribute lectures across working days"],
            ["balanceTeacherWorkload", "Balance teacher workload"],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between text-[13px]">
              {label}
              <Switch
                checked={Boolean(form[key as keyof typeof form])}
                onCheckedChange={(value) => setForm({ ...form, [key]: value })}
              />
            </label>
          ))}
        </div>
        <Button type="submit" loading={pending}>
          {pending ? "Saving..." : "Save settings"}
        </Button>
      </form>
    </div>
  );
}
