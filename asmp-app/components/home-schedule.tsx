"use client";

import { useRef, useState, type CSSProperties } from "react";
import { DayTimeline } from "@/components/day-timeline";
import { HomeHero } from "@/components/home-hero";
import { ProfileDrawer, type ProfileDrawerUser } from "@/components/profile-drawer";
import { ScheduleSheet, SHEET_PEEK_RATIO } from "@/components/schedule-sheet";
import { WeekDayFilter } from "@/components/week-day-filter";
import type { ClassView } from "@/lib/db/timetable";
import { DEFAULT_GRID, type ScheduleGridConfig } from "@/lib/timetable/grid";
import { isoDayOfWeek, weekdayStrip, workDayIso } from "@/lib/format";

export type HomeProfileMeta = {
  campus?: string;
  department?: string;
  semester?: string;
  section?: string;
};

export function HomeSchedule({
  name,
  user,
  meta,
  classes,
  events,
  grid = DEFAULT_GRID,
}: {
  name: string;
  user: ProfileDrawerUser;
  meta: HomeProfileMeta;
  classes: ClassView[];
  events: { id: string; title: string; starts_at: string; venue: string | null }[];
  grid?: ScheduleGridConfig;
}) {
  const calendarToday = isoDayOfWeek();
  const [day, setDay] = useState(() => workDayIso(calendarToday));
  const [weekOffset, setWeekOffset] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const strip = weekdayStrip(new Date(), weekOffset);
  const selectedStripDay = strip.find((item) => item.dayOfWeek === day);
  const isToday = selectedStripDay?.isToday ?? (weekOffset === 0 && day === calendarToday);

  return (
    <div
      ref={containerRef}
      className="home-schedule-root relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#141416] text-white"
      style={
        {
          "--sheet-peek": String(SHEET_PEEK_RATIO),
          "--sheet-progress": "0",
        } as CSSProperties
      }
    >
      <HomeHero
        name={name}
        user={user}
        meta={meta}
        classes={classes}
        profileOpen={profileOpen}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <ProfileDrawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
        meta={meta}
      />

      <ScheduleSheet title="Schedule" containerRef={containerRef}>
        <WeekDayFilter
          weekOffset={weekOffset}
          onWeekOffset={setWeekOffset}
          selectedDay={day}
          onSelectDay={setDay}
        />

        <div className="mt-5">
          <DayTimeline dayOfWeek={day} classes={classes} grid={grid} isToday={isToday} />
        </div>

        {events.length > 0 ? (
          <div className="mt-6 border-t border-black/5 pt-4">
            <EventsBlock events={events} />
          </div>
        ) : null}
      </ScheduleSheet>
    </div>
  );
}

function EventsBlock({
  events,
}: {
  events: { id: string; title: string; starts_at: string; venue: string | null }[];
}) {
  return (
    <div>
      <p className="mb-2 text-[12px] font-medium text-muted">Events</p>
      <ul className="space-y-2">
        {events.map((event) => (
          <li key={event.id} className="rounded-2xl bg-white px-4 py-3 ring-1 ring-black/[0.04]">
            <p className="text-[15px] font-semibold">{event.title}</p>
            <p className="text-[13px] text-muted">
              {new Date(event.starts_at).toLocaleString(undefined, {
                weekday: "short",
                hour: "numeric",
                minute: "2-digit",
              })}
              {event.venue ? `, ${event.venue}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}