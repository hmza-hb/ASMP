import type { ReactNode } from "react";
import { pagePadX } from "@/lib/mobile-layout";
import { cn } from "@/lib/utils";

const tabBarClearance = "pb-[calc(6.5rem+env(safe-area-inset-bottom))]";

/** Standard scrollable tab screen (Map, Me, etc.) inside the phone frame. */
export function TabPage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
      <div
        className={cn(
          pagePadX,
          "content-scroll min-h-0 flex-1 w-full max-w-full pt-[max(0.75rem,calc(env(safe-area-inset-top)+0.35rem))]",
          tabBarClearance,
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}