"use client";

import { useMemo } from "react";
import { UserAvatar } from "@/components/user-avatar";
import type { ProfileDrawerUser } from "@/components/profile-drawer";
import type { HomeProfileMeta } from "@/components/home-schedule";
import { pagePadX } from "@/lib/mobile-layout";
import type { ClassView } from "@/lib/db/timetable";
import { formatCountdown, todayClassSnapshot } from "@/lib/timetable/today-snapshot";
import {
  firstName,
  formatSlotTime12h,
  greeting,
  isoDayOfWeek,
  isWorkingIsoDay,
} from "@/lib/format";
import { useNow } from "@/lib/hooks/use-now";
import { cn } from "@/lib/utils";

function profileLine(meta: HomeProfileMeta) {
  return [meta.campus, meta.department, meta.semester, meta.section]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" · ");
}

export function HomeHero({
  name,
  user,
  meta,
  classes,
  onOpenProfile,
  profileOpen,
}: {
  name: string;
  user: ProfileDrawerUser;
  meta: HomeProfileMeta;
  classes: ClassView[];
  onOpenProfile: () => void;
  profileOpen: boolean;
}) {
  const now = useNow();
  const calendarToday = isoDayOfWeek(now);
  const todayDow = isWorkingIsoDay(calendarToday) ? calendarToday : 0;

  const snapshot = useMemo(
    () => todayClassSnapshot(classes, todayDow, now),
    [classes, todayDow, now],
  );

  const line = profileLine(meta);
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const timeLabel = now.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  const statusHeadline = snapshot.current
    ? "In class now"
    : snapshot.next
      ? "Next class"
      : snapshot.doneForDay
        ? "All done"
        : snapshot.totalToday === 0
          ? "No classes"
          : "Up next";

  const statusDetail = snapshot.current
    ? snapshot.current.course?.title ?? "Class"
    : snapshot.next
      ? snapshot.next.course?.title ?? "Class"
      : snapshot.doneForDay
        ? "Enjoy the rest of your day"
        : snapshot.totalToday === 0
          ? "Nothing on your timetable"
          : "Check the schedule below";

  const countdown = snapshot.current
    ? formatCountdown(snapshot.minutesLeftInCurrent)
    : formatCountdown(snapshot.minutesUntilNext);

  const countdownPrefix = snapshot.current ? "Ends in" : snapshot.next ? "Starts in" : null;
  const featured = snapshot.current ?? snapshot.next;
  const featuredLine = featured
    ? [featured.course?.code, featured.classroom?.name].filter(Boolean).join(" · ")
    : snapshot.doneForDay
      ? `${snapshot.totalToday} ${snapshot.totalToday === 1 ? "class" : "classes"} finished`
      : snapshot.totalToday === 0
        ? "Nothing on your timetable"
        : null;
  const featuredTime = snapshot.current
    ? `${formatSlotTime12h(snapshot.current.start_time)} - ${formatSlotTime12h(snapshot.current.end_time)}`
    : snapshot.next
      ? `Starts ${formatSlotTime12h(snapshot.next.start_time)}`
      : null;

  return (
    <header className={cn(pagePadX, "home-hero-backdrop")}>
      <div
        className="pointer-events-none absolute -right-16 -top-24 size-56 rounded-full bg-white/[0.07] blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-20 top-32 size-44 rounded-full bg-[#007AFF]/15 blur-3xl"
        aria-hidden
      />

      <div className="home-hero-top">
        <button
          type="button"
          onClick={onOpenProfile}
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          aria-label="Open profile and settings"
          aria-expanded={profileOpen}
        >
          <UserAvatar
            name={name}
            avatarUrl={user.avatarUrl}
            identityId={user.identityId}
            size="sm"
          />
        </button>
        <div className="text-right">
          <p className="text-[clamp(1.15rem,7.2cqh,1.375rem)] font-semibold tabular-nums tracking-tight text-white">
            {timeLabel}
          </p>
          <p className="mt-0.5 text-[clamp(0.6875rem,3.4cqh,0.75rem)] text-white/45">{dateLabel}</p>
        </div>
      </div>

      <div className="home-hero-greeting">
        <p className="text-[clamp(0.8125rem,4.2cqh,0.9375rem)] font-medium text-white/55">
          {greeting(now)}
        </p>
        <h1 className="mt-[0.4cqh] text-[clamp(1.5rem,8.4cqh,2.125rem)] font-semibold leading-tight tracking-tight">
          {firstName(name)}
        </h1>
        {line ? (
          <p className="mt-[1.2cqh] line-clamp-2 text-[clamp(0.75rem,3.6cqh,0.8125rem)] leading-relaxed text-white/50">
            {line}
          </p>
        ) : (
          <p className="mt-[1.2cqh] text-[clamp(0.75rem,3.6cqh,0.8125rem)] text-white/40">
            Complete onboarding to see your section
          </p>
        )}
      </div>

      <div className="home-hero-cards">
        <article className={cn("home-hero-next", (snapshot.current || snapshot.next) && "home-hero-next-accent")}>
          <p className="home-hero-next-kicker font-semibold uppercase tracking-wide text-white/40">
            {statusHeadline}
          </p>
          <p className="home-hero-next-title mt-[0.4cqh] font-semibold tracking-tight">{statusDetail}</p>
          {featuredLine ? (
            <p className="home-hero-next-meta mt-[0.35cqh] text-white/55">{featuredLine}</p>
          ) : null}
          {featuredTime ? (
            <p className="home-hero-next-time mt-[0.3cqh] font-medium tabular-nums text-white/70">
              {featuredTime}
            </p>
          ) : null}
        </article>

        <div className="home-hero-stats">
          <HeroStatCard
            label="Today"
            value={String(snapshot.totalToday)}
            hint={snapshot.totalToday === 1 ? "class" : "classes"}
          />
          <HeroStatCard
            label={countdownPrefix ?? statusHeadline}
            value={countdown ?? "-"}
            hint={statusDetail}
            accent={Boolean(snapshot.current || snapshot.next)}
          />
        </div>
      </div>
    </header>
  );
}

function HeroStatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "home-hero-stat ring-1",
        accent ? "bg-[#007AFF]/12 ring-[#007AFF]/25" : "bg-white/[0.06] ring-white/10",
      )}
    >
      <p className="home-hero-stat-label font-medium uppercase tracking-wide text-white/45">{label}</p>
      <p className="home-hero-stat-value mt-[0.45cqh] font-semibold tabular-nums leading-none tracking-tight">
        {value}
      </p>
      <p className="home-hero-stat-hint mt-[0.45cqh] text-white/50">{hint}</p>
    </div>
  );
}