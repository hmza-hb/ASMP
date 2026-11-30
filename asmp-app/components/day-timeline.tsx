"use client";

import { useMemo } from "react";
import { formatSlotTime12h } from "@/lib/format";
import { slotsForDay, type ScheduleGridConfig } from "@/lib/timetable/grid";
import { buildTimelineEntries } from "@/lib/timetable/timeline-status";
import type { ClassView } from "@/lib/db/timetable";
import { cn } from "@/lib/utils";

export function DayTimeline({
  dayOfWeek,
  classes,
  grid,
  isToday,
}: {
  dayOfWeek: number;
  classes: ClassView[];
  grid: ScheduleGridConfig;
  isToday: boolean;
}) {
  const dayClasses = useMemo(
    () =>
      classes
        .filter((item) => item.day_of_week === dayOfWeek)
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [classes, dayOfWeek],
  );

  const slots = useMemo(() => slotsForDay(dayClasses, grid), [dayClasses, grid]);
  const entries = useMemo(
    () => buildTimelineEntries(slots, dayClasses, { isToday }),
    [slots, dayClasses, isToday],
  );

  const classCount = dayClasses.length;

  return (
    <div className="space-y-1">
      <div className="mb-4 flex items-baseline justify-between gap-3 px-0.5">
        <p className="text-[13px] text-muted">
          {classCount === 0 ? "0 classes" : `${classCount} ${classCount === 1 ? "class" : "classes"}`}
        </p>
        {isToday ? (
          <p className="text-[12px] font-medium text-blue">Live</p>
        ) : (
          <p className="text-[12px] text-muted">Day view</p>
        )}
      </div>

      <ol className="relative space-y-0">
        {entries.map((entry, index) => (
          <TimelineRow key={`${entry.slot.start}-${entry.slot.end}`} entry={entry} isLast={index === entries.length - 1} />
        ))}
      </ol>
    </div>
  );
}

function TimelineRow({
  entry,
  isLast,
}: {
  entry: ReturnType<typeof buildTimelineEntries>[number];
  isLast: boolean;
}) {
  const { slot, classItem, status } = entry;
  const timeLabel = formatSlotTime12h(slot.start);
  const endLabel = formatSlotTime12h(slot.end);

  const timeTone =
    status === "past"
      ? "text-[#8E8E93]"
      : status === "now"
        ? "text-[#0E7A3D]"
        : status === "next"
          ? "text-[#0B57D0]"
          : "text-foreground";

  const dotTone =
    status === "past"
      ? "bg-[#C7C7CC] ring-[#F2F2F7]"
      : status === "now"
        ? "bg-[#34C759] ring-[#E7F8EE]"
        : status === "next"
          ? "bg-[#007AFF] ring-[#E8F1FF]"
          : "bg-white ring-[#E5E5EA]";

  const cardTone = classItem
    ? status === "past"
      ? "bg-[#F2F2F7] ring-black/[0.04]"
      : status === "now"
        ? "bg-[#E7F8EE] ring-[#34C759]/25"
        : status === "next"
          ? "bg-[#E8F1FF] ring-[#007AFF]/25"
          : "bg-white ring-black/[0.06]"
    : status === "past"
      ? "border border-dashed border-[#E5E5EA] bg-transparent"
      : status === "now"
        ? "border border-dashed border-[#34C759]/40 bg-[#E7F8EE]/40"
        : status === "next"
          ? "border border-dashed border-[#007AFF]/35 bg-[#E8F1FF]/50"
          : "border border-dashed border-[#E5E5EA] bg-white/60";

  const accent =
    status === "now"
      ? "bg-[#34C759]"
      : status === "next"
        ? "bg-[#007AFF]"
        : status === "past"
          ? "bg-[#D1D1D6]"
          : "bg-transparent";

  return (
    <li className="grid grid-cols-[52px_16px_1fr] gap-x-3 gap-y-0 pb-5">
      <div className="pt-1 text-right">
        <p className={cn("text-[13px] font-semibold tabular-nums leading-none", timeTone)}>
          {timeLabel}
        </p>
        <p className="mt-1 text-[11px] tabular-nums text-[#AEAEB2]">{endLabel}</p>
      </div>

      <div className="relative flex justify-center">
        <span
          className={cn(
            "z-[1] mt-1.5 size-3 rounded-full ring-4",
            dotTone,
          )}
          aria-hidden
        />
        {!isLast ? (
          <span
            className="absolute top-4 bottom-[-12px] w-px bg-[#E5E5EA]"
            aria-hidden
          />
        ) : null}
      </div>

      <article className={cn("relative min-w-0 overflow-hidden rounded-2xl px-3.5 py-3 ring-1", cardTone)}>
        {accent !== "bg-transparent" ? (
          <span className={cn("absolute inset-y-2 left-0 w-[3px] rounded-full", accent)} aria-hidden />
        ) : null}

        {classItem ? (
          <ClassDetail item={classItem} muted={status === "past"} />
        ) : (
          <div className="pl-1">
            <p className={cn("text-[15px] font-medium", status === "past" ? "text-[#AEAEB2]" : "text-muted")}>
              Free
            </p>
            <p className="mt-0.5 text-[12px] text-[#AEAEB2]">No class scheduled</p>
          </div>
        )}
      </article>
    </li>
  );
}

function ClassDetail({ item, muted }: { item: ClassView; muted: boolean }) {
  const room = item.classroom?.name ?? "";
  const building = item.classroom?.building ?? "";
  const roomLine = [room, building].filter(Boolean).join(" · ");

  return (
    <div className={cn("min-w-0 pl-1", muted && "opacity-85")}>
      <p className="truncate text-[16px] font-semibold tracking-tight text-foreground">
        {item.course?.title ?? "Class"}
      </p>
      <p className="mt-0.5 truncate text-[13px] font-medium text-muted">
        {item.course?.code ?? "Course"}
        {item.teacher?.full_name ? ` · ${item.teacher.full_name}` : ""}
      </p>
      {roomLine ? (
        <p className="mt-2 truncate text-[12px] text-foreground/70">{roomLine}</p>
      ) : (
        <p className="mt-2 text-[12px] text-[#AEAEB2]">Room TBA</p>
      )}
      <p className="mt-1 text-[11px] tabular-nums text-[#AEAEB2]">
        {formatSlotTime12h(item.start_time)} – {formatSlotTime12h(item.end_time)}
      </p>
    </div>
  );
}