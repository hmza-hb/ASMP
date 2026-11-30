"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveTeacherAvailabilityAction } from "@/app/actions/academic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatDay, hhmm } from "@/lib/format";
import type { TeacherAvailability } from "@/types/database";

export function AvailabilityEditor({
  teacherId,
  slug,
  windows,
}: {
  teacherId: string;
  slug: string;
  windows: TeacherAvailability[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rows, setRows] = useState(
    windows.map((item) => ({
      dayOfWeek: item.day_of_week,
      startTime: hhmm(item.start_time),
      endTime: hhmm(item.end_time),
      isAvailable: item.is_available,
    })),
  );

  return (
    <form
      className="grid gap-2 px-6 pb-6"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await saveTeacherAvailabilityAction(teacherId, slug, { windows: rows });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Availability saved.");
          router.refresh();
        });
      }}
    >
      {rows.map((row, index) => (
        <div key={`${row.dayOfWeek}-${index}`} className="grid grid-cols-[80px_1fr_1fr_auto] items-center gap-2">
          <span className="text-[12px]">{formatDay(row.dayOfWeek)}</span>
          <Input
            type="time"
            value={row.startTime}
            onChange={(event) => {
              const next = [...rows];
              next[index] = { ...row, startTime: event.target.value };
              setRows(next);
            }}
          />
          <Input
            type="time"
            value={row.endTime}
            onChange={(event) => {
              const next = [...rows];
              next[index] = { ...row, endTime: event.target.value };
              setRows(next);
            }}
          />
          <Switch
            checked={row.isAvailable}
            onCheckedChange={(value) => {
              const next = [...rows];
              next[index] = { ...row, isAvailable: value };
              setRows(next);
            }}
          />
        </div>
      ))}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setRows([
              ...rows,
              { dayOfWeek: 1, startTime: "08:00", endTime: "16:00", isAvailable: true },
            ])
          }
        >
          Add window
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          {pending ? "Saving..." : "Save availability"}
        </Button>
      </div>
      <p className="text-[12px] text-muted-foreground">
        Empty availability means the teacher is free during configured working hours.
      </p>
    </form>
  );
}
