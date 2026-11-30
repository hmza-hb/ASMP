"use client";

import { weekdayStrip } from "@/lib/format";
import { cn } from "@/lib/utils";

export function DayStrip({
  selected,
  onSelect,
  variant = "default",
}: {
  selected: number;
  onSelect: (day: number) => void;
  variant?: "default" | "sheet";
}) {
  const days = weekdayStrip();
  return (
    <div className="grid grid-cols-5 gap-2">
      {days.map((day) => {
        const active = day.dayOfWeek === selected;
        return (
          <button
            key={day.dayOfWeek}
            type="button"
            onClick={() => onSelect(day.dayOfWeek)}
            className={cn(
              "flex min-w-[44px] flex-col items-center rounded-2xl px-2 py-2 text-[12px] font-medium transition-colors",
              variant === "sheet"
                ? active
                  ? "bg-[#141416] text-white"
                  : "bg-[#f5f5f7] text-muted"
                : active
                  ? "bg-blue text-white shadow-sm"
                  : "text-muted",
            )}
          >
            <span className={cn("text-[11px]", active && variant === "sheet" ? "text-white/70" : active ? "text-white/80" : "")}>
              {day.label}
            </span>
            <span className="mt-0.5 text-[16px] font-semibold tabular-nums tracking-tight">{day.number}</span>
          </button>
        );
      })}
    </div>
  );
}
