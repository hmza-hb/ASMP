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

  return (
    <header
      className={cn(
        pagePadX,
        "relative z-0 shrink-0 overflow-hidden pb-8 pt-[max(1.75rem,calc(env(safe-area-inset-top)+1.35rem))]",
      )}
    >
      <div
        className="pointer-events-none absolute -right-16 -top-24 size-56 rounded-full bg-white/[0.07] blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-20 top-32 size-44 rounded-full bg-[#007AFF]/15 blur-3xl"
        aria-hidden
      />

      <div className="relative flex items-start justify-between gap-3">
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
          <p className="text-[22px] font-semibold tabular-nums tracking-tight text-white">
            {timeLabel}
          </p>
          <p className="mt-0.5 text-[12px] text-white/45">{dateLabel}</p>
        </div>
      </div>

      <div className="relative mt-12">
        <p className="text-[15px] font-medium text-white/55">{greeting(now)}</p>
        <h1 className="mt-1 text-[clamp(1.75rem,7vw,2.125rem)] font-semibold leading-tight tracking-tight">
          {firstName(name)}
        </h1>
        {line ? (
          <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-white/50">{line}</p>
        ) : (
          <p className="mt-2.5 text-[13px] text-white/40">Complete onboarding to see your section</p>
        )}
      </div>

      <div className="relative mt-8 grid grid-cols-2 gap-2.5">
        <HeroStatCard
          label="Today"
          value={String(snapshot.totalToday)}
          hint={snapshot.totalToday === 1 ? "class" : "classes"}
        />
        <HeroStatCard
          label={countdownPrefix ?? statusHeadline}
          value={countdown ?? "—"}
          hint={statusDetail}
          accent={Boolean(snapshot.current || snapshot.next)}
        />
      </div>

      {(snapshot.current || snapshot.next) && (
        <article className="relative mt-3 rounded-[22px] bg-white/[0.08] p-4 ring-1 ring-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-white/40">
            {statusHeadline}
          </p>
          <p className="mt-1 truncate text-[17px] font-semibold tracking-tight">{statusDetail}</p>
          <p className="mt-1.5 text-[13px] text-white/55">
            {(snapshot.current ?? snapshot.next)?.course?.code}
            {(snapshot.current ?? snapshot.next)?.classroom?.name
              ? ` · ${(snapshot.current ?? snapshot.next)?.classroom?.name}`
              : ""}
          </p>
          <p className="mt-2 text-[13px] font-medium tabular-nums text-white/70">
            {snapshot.current
              ? `${formatSlotTime12h(snapshot.current.start_time)} – ${formatSlotTime12h(snapshot.current.end_time)}`
              : snapshot.next
                ? `Starts ${formatSlotTime12h(snapshot.next.start_time)}`
                : null}
            {countdownPrefix && countdown ? (
              <span className="text-white/45">
                {" "}
                · {countdownPrefix} {countdown}
              </span>
            ) : null}
          </p>
        </article>
      )}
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
        "rounded-[20px] px-3.5 py-3.5 ring-1",
        accent ? "bg-[#007AFF]/12 ring-[#007AFF]/25" : "bg-white/[0.06] ring-white/10",
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-wide text-white/45">{label}</p>
      <p className="mt-1 text-[26px] font-semibold tabular-nums leading-none tracking-tight">{value}</p>
      <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-white/50">{hint}</p>
    </div>
  );
}