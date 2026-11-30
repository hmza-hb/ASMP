import type { ReactNode } from "react";
import { NumlMark } from "@/components/app/logo";
import { INSTITUTION_MASTER } from "@/lib/data/institutions";

export function OnboardingShell({
  step,
  steps,
  children,
}: {
  step: number;
  steps: readonly string[];
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <NumlMark />
        <p className="text-[12px] text-muted-foreground">Department onboarding</p>
      </header>

      <div className="mx-auto grid min-h-[calc(100vh-53px)] w-full max-w-5xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <aside className="hidden border-r border-border bg-muted/30 px-10 py-14 lg:block">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            NUML Academic Scheduling
          </p>
          <h1 className="mt-3 text-[32px] font-medium leading-tight tracking-tight">
            Timetable operations for {INSTITUTION_MASTER.name}
          </h1>
          <p className="mt-4 max-w-sm text-[14px] leading-6 text-muted-foreground">
            Heads of department sign in with an official email, then manage faculty,
            courses, and weekly timetables for their campus.
          </p>
          <ol className="mt-10 space-y-3">
            {steps.map((label, index) => (
              <li key={label} className="flex items-center gap-3 text-[13px]">
                <span
                  className={[
                    "flex size-6 items-center justify-center rounded-full text-[11px] font-medium",
                    step >= index
                      ? "bg-foreground text-background"
                      : "bg-muted text-muted-foreground",
                  ].join(" ")}
                >
                  {index + 1}
                </span>
                <span className={step >= index ? "font-medium text-foreground" : "text-muted-foreground"}>
                  {label}
                </span>
              </li>
            ))}
          </ol>
        </aside>

        <main className="px-6 py-10 sm:px-10 lg:py-14">{children}</main>
      </div>
    </div>
  );
}