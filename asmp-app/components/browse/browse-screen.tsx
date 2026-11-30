"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  BrowseFilterSheet,
  type BrowseFilters,
} from "@/components/browse/browse-filter-sheet";
import { ClassCard } from "@/components/class-card";
import type { BrowsePayload } from "@/lib/db/browse";
import type { ClassView } from "@/lib/db/timetable";
import {
  WORKING_DAYS,
  dayFull,
  dayShort,
  formatSlotTime12h,
  isoDayOfWeek,
  workDayIso,
} from "@/lib/format";
import { pagePadX } from "@/lib/mobile-layout";
import { cn } from "@/lib/utils";

type ViewMode = "day" | "week";

function defaultFilters(payload: BrowsePayload): BrowseFilters {
  const departmentId =
    payload.defaultWorkspaceId &&
    payload.departments.some((d) => d.workspaceId === payload.defaultWorkspaceId)
      ? payload.defaultWorkspaceId
      : "all";
  const semesterId =
    payload.defaultSemesterId &&
    payload.semesters.some((s) => s.id === payload.defaultSemesterId)
      ? payload.defaultSemesterId
      : "all";
  return {
    departmentId,
    semesterId,
    sectionId: "all",
    teacherId: "all",
  };
}

function classMatchesFilters(
  item: ClassView,
  filters: BrowseFilters,
  meta: BrowsePayload["sectionMeta"],
) {
  const section = meta[item.section_id];
  if (!section) return false;
  if (filters.departmentId !== "all" && section.workspaceId !== filters.departmentId) return false;
  if (filters.semesterId !== "all" && section.semesterId !== filters.semesterId) return false;
  if (filters.sectionId !== "all" && item.section_id !== filters.sectionId) return false;
  if (filters.teacherId !== "all" && item.teacher_id !== filters.teacherId) return false;
  return true;
}

function filterSummary(payload: BrowsePayload, filters: BrowseFilters) {
  const parts: string[] = [];
  if (filters.departmentId === "all") parts.push("All depts");
  else {
    const dept = payload.departments.find((d) => d.workspaceId === filters.departmentId);
    if (dept) parts.push(dept.name);
  }
  if (filters.semesterId === "all") parts.push("All semesters");
  else parts.push(payload.semesters.find((s) => s.id === filters.semesterId)?.name ?? "Semester");
  if (filters.sectionId !== "all") {
    parts.push(payload.sections.find((s) => s.id === filters.sectionId)?.name ?? "Section");
  }
  if (filters.teacherId !== "all") {
    parts.push(payload.teachers.find((t) => t.id === filters.teacherId)?.name ?? "Teacher");
  }
  return parts.join(" · ");
}

export function BrowseScreen({ payload }: { payload: BrowsePayload }) {
  const [filters, setFilters] = useState(() => defaultFilters(payload));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<ViewMode>("week");
  const [day, setDay] = useState(() => workDayIso(isoDayOfWeek()));

  const activeFilterCount = useMemo(() => {
    const defaults = defaultFilters(payload);
    let count = 0;
    if (filters.departmentId !== defaults.departmentId) count += 1;
    if (filters.semesterId !== defaults.semesterId) count += 1;
    if (filters.sectionId !== "all") count += 1;
    if (filters.teacherId !== "all") count += 1;
    return count;
  }, [filters, payload]);

  const filtered = useMemo(
    () =>
      payload.classes
        .filter((item) => classMatchesFilters(item, filters, payload.sectionMeta))
        .sort((a, b) =>
          a.day_of_week === b.day_of_week
            ? a.start_time.localeCompare(b.start_time)
            : a.day_of_week - b.day_of_week,
        ),
    [payload, filters],
  );

  const dayClasses = useMemo(
    () => filtered.filter((item) => item.day_of_week === day),
    [filtered, day],
  );

  const weekGrouped = useMemo(() => {
    const map = new Map<number, ClassView[]>();
    for (let dow = 1; dow <= WORKING_DAYS; dow += 1) {
      map.set(
        dow,
        filtered.filter((item) => item.day_of_week === dow),
      );
    }
    return map;
  }, [filtered]);

  const sectionName = (sectionId: string) =>
    payload.sections.find((s) => s.id === sectionId)?.name ?? "Section";

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden bg-[#f5f5f7]">
      <header
        className={cn(
          pagePadX,
          "z-10 shrink-0 bg-[#f5f5f7] pb-3 pt-[max(0.75rem,calc(env(safe-area-inset-top)+0.35rem))]",
        )}
      >
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[28px] font-bold tracking-tight">Browse</h1>
            <p className="truncate text-[13px] text-muted">{payload.campus}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-full bg-white p-1 ring-1 ring-black/[0.05]">
            {(["day", "week"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[13px] font-semibold capitalize transition-colors",
                  view === mode ? "bg-black text-white" : "text-muted",
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="flex min-h-10 max-w-[72%] flex-1 items-center gap-2 rounded-full bg-white px-3.5 py-2 text-left ring-1 ring-black/[0.06] active:opacity-90"
          >
            <SlidersHorizontal className="size-4 shrink-0 text-muted" />
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
              {filterSummary(payload, filters)}
            </span>
            {activeFilterCount > 0 ? (
              <span className="shrink-0 rounded-full bg-black px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
        </div>

        {view === "day" ? (
          <div className="mt-2.5 grid grid-cols-5 gap-1">
            {Array.from({ length: WORKING_DAYS }, (_, i) => i + 1).map((dow) => (
              <button
                key={dow}
                type="button"
                onClick={() => setDay(dow)}
                className={cn(
                  "rounded-xl py-2 text-center text-[12px] font-semibold",
                  day === dow ? "bg-black text-white" : "bg-white text-muted ring-1 ring-black/[0.05]",
                )}
              >
                {dayShort(dow)}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      <BrowseFilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        payload={payload}
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(defaultFilters(payload))}
      />

      <div
        className={cn(
          pagePadX,
          "content-scroll min-h-0 flex-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
        )}
      >
        {view === "day" ? (
          <DayList
            title={dayFull(day)}
            count={dayClasses.length}
            items={dayClasses}
            sectionName={sectionName}
          />
        ) : (
          <div className="space-y-5">
            {Array.from({ length: WORKING_DAYS }, (_, i) => i + 1).map((dow) => {
              const items = weekGrouped.get(dow) ?? [];
              return (
                <section key={dow}>
                  <DayList
                    title={dayFull(dow)}
                    count={items.length}
                    items={items}
                    sectionName={sectionName}
                    compact
                  />
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function DayList({
  title,
  count,
  items,
  sectionName,
  compact,
}: {
  title: string;
  count: number;
  items: ClassView[];
  sectionName: (id: string) => string;
  compact?: boolean;
}) {
  return (
    <div className={cn(compact ? "space-y-2" : "mt-3 space-y-2")}>
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        <span className="text-[12px] tabular-nums text-muted">
          {count} {count === 1 ? "class" : "classes"}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-white px-4 py-6 text-center text-[14px] text-muted ring-1 ring-black/[0.04]">
          Nothing scheduled
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <BrowseClassBlock item={item} sectionLabel={sectionName(item.section_id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BrowseClassBlock({ item, sectionLabel }: { item: ClassView; sectionLabel: string }) {
  return (
    <article className="overflow-hidden rounded-[20px] bg-white ring-1 ring-black/[0.05]">
      <div className="flex items-center justify-between gap-2 border-b border-black/[0.04] px-3.5 py-2">
        <span className="text-[12px] font-semibold tabular-nums">
          {formatSlotTime12h(item.start_time)} – {formatSlotTime12h(item.end_time)}
        </span>
        <span className="truncate text-[11px] font-medium text-muted">{sectionLabel}</span>
      </div>
      <div className="p-0.5">
        <ClassCard item={item} compact variant="row" />
      </div>
    </article>
  );
}