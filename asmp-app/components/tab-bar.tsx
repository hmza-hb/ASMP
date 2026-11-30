"use client";

import { CalendarDays, House, Map, UserRound, Inbox } from "lucide-react";
import { usePathname } from "next/navigation";
import { LayoutGroup, motion } from "motion/react";
import { useTabNav } from "@/components/tab-nav-context";
import { cn } from "@/lib/utils";

type Tab = {
  href: string;
  label: string;
  icon: typeof House;
};

const DOCK_SPRING = { type: "spring" as const, damping: 26, stiffness: 340 };

export function TabBar({ role }: { role: "student" | "teacher" }) {
  const pathname = usePathname();
  const { navigateTab, viewPath } = useTabNav();
  const tabs: Tab[] =
    role === "teacher"
      ? [
          { href: "/home", label: "Home", icon: House },
          { href: "/requests", label: "Requests", icon: Inbox },
          { href: "/map", label: "Map", icon: Map },
          { href: "/me", label: "Me", icon: UserRound },
        ]
      : [
          { href: "/home", label: "Home", icon: House },
          { href: "/browse", label: "Browse", icon: CalendarDays },
          { href: "/map", label: "Map", icon: Map },
          { href: "/me", label: "Me", icon: UserRound },
        ];

  return (
    <nav className="pointer-events-none absolute inset-x-0 bottom-0 z-40 w-full max-w-full overflow-visible bg-transparent pb-[max(10px,env(safe-area-inset-bottom))] page-pad-x">
      <LayoutGroup id="tab-dock">
        <div className="pointer-events-auto relative w-full max-w-full pt-5">
          <div className="relative flex h-[58px] items-end justify-between overflow-visible rounded-[28px] bg-white px-1 pb-1.5 pt-1 shadow-[0_12px_40px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.06]">
            {tabs.map((tab) => {
              const active =
                viewPath === tab.href ||
                pathname === tab.href ||
                pathname.startsWith(`${tab.href}/`);
              const Icon = tab.icon;
              return (
                <button
                  key={tab.href}
                  type="button"
                  onClick={() => navigateTab(tab.href)}
                  className="relative z-10 flex min-h-[var(--space-touch)] min-w-0 flex-1 flex-col items-center justify-end gap-0.5 px-1 pb-0.5 pt-5"
                  aria-current={active ? "page" : undefined}
                >
                  {active ? (
                    <motion.div
                      layoutId="tab-dock-bubble"
                      transition={DOCK_SPRING}
                      className="absolute top-0 grid size-12 -translate-y-[42%] place-items-center rounded-full bg-black text-white shadow-[0_10px_28px_rgba(0,0,0,0.22)]"
                    >
                      <Icon className="size-[21px]" strokeWidth={2.2} />
                    </motion.div>
                  ) : (
                    <Icon className="mb-0.5 size-[20px] text-[#AEAEB2]" strokeWidth={1.75} />
                  )}
                  <span
                    className={cn(
                      "max-w-full truncate text-[10px] tracking-tight",
                      active ? "font-semibold text-foreground" : "font-medium text-[#AEAEB2]",
                    )}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </LayoutGroup>
    </nav>
  );
}