"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, type ReactNode, type TouchEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TabRouteSkeleton } from "@/components/tab-route-skeleton";
import { useTabNavOptional } from "@/components/tab-nav-context";
import { tabsForRole, type TabRole } from "@/lib/tab-routes";
import { cn } from "@/lib/utils";

const SWIPE_MIN = 58;
const SWIPE_RATIO = 1.35;
const SLIDE_SPRING = { type: "spring" as const, damping: 28, stiffness: 300, mass: 0.88 };

export function TabSwipeShell({
  children,
  role,
  className,
}: {
  children: ReactNode;
  role: TabRole;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const tabNav = useTabNavOptional();
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const tabs = tabsForRole(role);
  const viewPath = tabNav?.viewPath ?? pathname;
  const slideDir = tabNav?.lastSlide ?? 0;
  const contentReady = pathname === viewPath;

  const onTouchStart = (event: TouchEvent) => {
    const idx = tabs.indexOf(viewPath);
    if (idx < 0) return;
    if ((event.target as HTMLElement | null)?.closest?.("[data-no-tab-swipe]")) return;
    const t = event.touches[0];
    if (!t) return;
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    const idx = tabs.indexOf(viewPath);
    if (!start || idx < 0) return;

    const t = event.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * SWIPE_RATIO) return;

    if (dx < 0 && idx < tabs.length - 1) {
      const next = tabs[idx + 1]!;
      if (tabNav) tabNav.navigateTab(next);
      else router.push(next);
    } else if (dx > 0 && idx > 0) {
      const prev = tabs[idx - 1]!;
      if (tabNav) tabNav.navigateTab(prev);
      else router.push(prev);
    }
  };

  return (
    <div
      className={cn("relative min-h-0 w-full min-w-0 flex-1 overflow-hidden", className)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={viewPath}
          className="absolute inset-0 flex min-h-0 w-full min-w-0 max-w-full flex-col overflow-hidden bg-background"
          initial={{ x: `${slideDir * 100}%` }}
          animate={{ x: 0 }}
          exit={{ x: `${-slideDir * 100}%` }}
          transition={SLIDE_SPRING}
        >
          {contentReady ? children : <TabRouteSkeleton path={viewPath} role={role} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}