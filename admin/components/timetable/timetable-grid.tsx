"use client";

import { Loader2Icon } from "lucide-react";
import { DAY_NAMES } from "@/lib/data/catalogs";
import { formatSlotRange12h, hhmm } from "@/lib/format";
import type { TimetableGridPeriod } from "@/lib/scheduling/slots";
import { cn } from "@/lib/utils";
import type { ScheduledClassView } from "@/types/database";

const TYPE_TONE: Record<string, string> = {
  theory: "bg-[#eef0fb] text-[#3d47a5]",
  lab: "bg-[#e8f5f1] text-[#146c5a]",
  practical: "bg-[#f8f1de] text-[#8a5b00]",
  seminar: "bg-[#f3eef8] text-[#6b4ea0]",
};

const TYPE_LABEL: Record<string, string> = {
  theory: "Lecture",
  lab: "Lab",
  practical: "Practical",
  seminar: "Seminar",
};

function kindLabel(type: string) {
  return TYPE_LABEL[type] ?? "Class";
}

function sectionLabel(name: string) {
  return name.replace("·", "-");
}

const MAX_CLASSES_PER_SLOT = 8;

export type SlotTarget = {
  dayOfWeek: number;
  dayName: string;
  start: string;
  end: string;
};

export function TimetableGrid({
  title,
  subtitle,
  days,
  periods,
  classes,
  movingClassId,
  compactMeta,
  onSelectClass,
  onAddSlot,
  onDropClass,
}: {
  title?: string;
  subtitle?: string;
  days: string[];
  periods: TimetableGridPeriod[];
  classes: ScheduledClassView[];
  movingClassId: string | null;
  compactMeta?: "teacher" | "room" | "section";
  onSelectClass: (item: ScheduledClassView) => void;
  onAddSlot: (target: SlotTarget) => void;
  onDropClass: (classId: string, day: string, period: TimetableGridPeriod) => void;
}) {
  return (
    <section className="border-b border-border last:border-b-0">
      {title ? (
        <div className="sticky left-0 border-b border-border bg-muted/30 px-6 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-medium tracking-tight">{title}</h2>
              {subtitle ? <p className="text-[12px] text-muted-foreground">{subtitle}</p> : null}
            </div>
            <p className="text-[11px] text-muted-foreground">{classes.length} classes scheduled</p>
          </div>
        </div>
      ) : null}
      <div
        className="min-w-0 overflow-x-auto px-4 py-3 sm:px-6"
        style={{ overflowAnchor: "none" }}
      >
        <div
          className="grid min-w-[720px] border border-border bg-background"
          style={{ gridTemplateColumns: `80px repeat(${days.length}, minmax(148px, 1fr))` }}
        >
          <div className="sticky top-0 z-10 border-b border-border bg-background/95 px-2 py-2 text-[11px] font-medium text-muted-foreground backdrop-blur-sm">
            Time
          </div>
          {days.map((item) => (
            <div
              key={item}
              className="sticky top-0 z-10 border-b border-l border-border bg-background/95 px-2 py-2 text-center text-[12px] font-medium capitalize backdrop-blur-sm"
            >
              {item}
            </div>
          ))}
          {periods.map((period) => (
            <PeriodRow
              key={`${period.index}-${period.start}`}
              period={period}
              days={days}
              classes={classes}
              movingClassId={movingClassId}
              compactMeta={compactMeta}
              onSelectClass={onSelectClass}
              onAddSlot={onAddSlot}
              onDropClass={onDropClass}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function PeriodRow({
  period,
  days,
  classes,
  movingClassId,
  compactMeta,
  onSelectClass,
  onAddSlot,
  onDropClass,
}: {
  period: TimetableGridPeriod;
  days: string[];
  classes: ScheduledClassView[];
  movingClassId: string | null;
  compactMeta?: "teacher" | "room" | "section";
  onSelectClass: (item: ScheduledClassView) => void;
  onAddSlot: (target: SlotTarget) => void;
  onDropClass: (classId: string, day: string, period: TimetableGridPeriod) => void;
}) {
  return (
    <>
      <div className="flex items-center border-b border-border px-2 py-2 text-[11px] font-medium text-foreground tabular-nums">
        {formatSlotRange12h(period.start, period.end)}
      </div>
      {days.map((day) => {
        const dayNumber = DAY_NAMES.indexOf(day as (typeof DAY_NAMES)[number]) + 1;
        const items = classes
          .filter((item) => {
            if (item.day_of_week !== dayNumber) return false;
            const start = hhmm(item.start_time);
            return start === period.start || (start > period.start && start < period.end);
          })
          .sort((a, b) => a.course.code.localeCompare(b.course.code))
          .slice(0, MAX_CLASSES_PER_SLOT);
        return (
          <SlotCell
            key={`${day}-${period.start}`}
            day={day}
            dayNumber={dayNumber}
            period={period}
            items={items}
            movingClassId={movingClassId}
            compactMeta={compactMeta}
            onSelectClass={onSelectClass}
            onAddSlot={onAddSlot}
            onDropClass={onDropClass}
          />
        );
      })}
    </>
  );
}

function SlotCell({
  day,
  dayNumber,
  period,
  items,
  movingClassId,
  compactMeta,
  onSelectClass,
  onAddSlot,
  onDropClass,
}: {
  day: string;
  dayNumber: number;
  period: TimetableGridPeriod;
  items: ScheduledClassView[];
  movingClassId: string | null;
  compactMeta?: "teacher" | "room" | "section";
  onSelectClass: (item: ScheduledClassView) => void;
  onAddSlot: (target: SlotTarget) => void;
  onDropClass: (classId: string, day: string, period: TimetableGridPeriod) => void;
}) {
  const isDropTarget = movingClassId !== null;
  const target: SlotTarget = {
    dayOfWeek: dayNumber,
    dayName: day,
    start: period.start,
    end: period.end,
  };

  const openAdd = () => onAddSlot(target);

  return (
    <div
      role="presentation"
      className={cn(
        "min-h-[10.5rem] border-b border-l border-border p-1.5 transition-colors",
        items.length === 0 && "cursor-default",
        isDropTarget && "bg-muted/25",
      )}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const classId = event.dataTransfer.getData("text/plain");
        if (classId) onDropClass(classId, day, period);
      }}
      onClick={() => {
        if (items.length === 0) openAdd();
      }}
    >
      {items.length > 0 ? (
        <div className={cn("grid gap-1.5", items.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {items.map((item) => (
            <ClassChip
              key={item.id}
              item={item}
              compactMeta={compactMeta}
              moving={movingClassId === item.id}
              slotLabel={`${day} ${formatSlotRange12h(period.start, period.end)}`}
              onSelect={() => onSelectClass(item)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ClassChip({
  item,
  compactMeta,
  moving,
  slotLabel,
  onSelect,
}: {
  item: ScheduledClassView;
  compactMeta?: "teacher" | "room" | "section";
  moving: boolean;
  slotLabel: string;
  onSelect: () => void;
}) {
  const lecture = item.course.title || item.course.code;
  const teacher = item.teacher.full_name;
  const section = sectionLabel(item.section.name);
  const room = item.classroom.name;
  const kind = kindLabel(item.course.course_type);
  const summary = `${lecture} · ${kind}. Teacher ${teacher}. Class ${section} in ${room}. ${slotLabel}.`;

  return (
    <button
      type="button"
      title={summary}
      aria-label={summary}
      draggable={!moving}
      disabled={moving}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onMouseDown={(event) => {
        event.stopPropagation();
      }}
      onDragStart={(event) => {
        event.stopPropagation();
        event.dataTransfer.setData("text/plain", item.id);
      }}
      className={cn(
        "relative w-full rounded-md px-2 py-1.5 text-left focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none",
        TYPE_TONE[item.course.course_type] ?? TYPE_TONE.theory,
        moving && "opacity-70",
      )}
    >
      {moving ? (
        <Loader2Icon className="absolute top-1.5 right-1.5 size-3 animate-spin opacity-80" />
      ) : null}
      <p className="line-clamp-2 pr-4 text-[12px] font-semibold leading-snug">{lecture}</p>
      <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide opacity-70">{kind}</p>
      {compactMeta !== "teacher" ? (
        <p className="mt-1 truncate text-[11px] leading-tight opacity-90">{teacher}</p>
      ) : null}
      <p className="mt-0.5 truncate text-[11px] leading-tight opacity-90">
        {compactMeta === "section" ? room : compactMeta === "room" ? `Section ${section}` : `Section ${section} · ${room}`}
      </p>
    </button>
  );
}