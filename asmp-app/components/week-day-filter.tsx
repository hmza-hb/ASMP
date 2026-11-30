"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { weekRangeLabel, weekdayStrip } from "@/lib/format";
import { cn } from "@/lib/utils";

export function WeekDayFilter({
  weekOffset,
  onWeekOffset,
  selectedDay,
  onSelectDay,
}: {
  weekOffset: number;
  onWeekOffset: (next: number) => void;
  selectedDay: number;
  onSelectDay: (day: number) => void;
}) {
  const days = weekdayStrip(new Date(), weekOffset);
  const range = weekRangeLabel(weekOffset);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onWeekOffset(weekOffset - 1)}
          className="grid size-9 place-items-center rounded-full bg-white text-foreground ring-1 ring-black/[0.06] active:scale-95"
          aria-label="Previous week"
        >
          <ChevronLeft className="size-5" strokeWidth={2} />
        </button>
        <div className="min-w-0 text-center">
          <p className="text-[13px] font-medium text-muted">Week</p>
          <p className="text-[15px] font-semibold tabular-nums tracking-tight">{range}</p>
        </div>
        <button
          type="button"
          onClick={() => onWeekOffset(weekOffset + 1)}
          className="grid size-9 place-items-center rounded-full bg-white text-foreground ring-1 ring-black/[0.06] active:scale-95"
          aria-label="Next week"
        >
          <ChevronRight className="size-5" strokeWidth={2} />
        </button>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {days.map((day) => {
          const active = day.dayOfWeek === selectedDay;
          return (
            <button
              key={`${weekOffset}-${day.dayOfWeek}`}
              type="button"
              onClick={() => onSelectDay(day.dayOfWeek)}
              className={cn(
                "flex min-w-[46px] flex-col items-center rounded-2xl px-2.5 py-2 transition-colors",
                active
                  ? "bg-[#141416] text-white shadow-sm"
                  : "bg-white text-muted ring-1 ring-black/[0.05]",
              )}
            >
              <span
                className={cn(
                  "text-[11px] font-medium",
                  active ? "text-white/70" : "",
                  day.isToday && !active && "text-blue",
                )}
              >
                {day.isToday ? "Today" : day.label}
              </span>
              <span className="mt-0.5 text-[17px] font-semibold tabular-nums tracking-tight">
                {day.number}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}