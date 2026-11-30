"use client";

import type { ReactNode } from "react";
import { TabBar } from "@/components/tab-bar";
import { TabNavProvider } from "@/components/tab-nav-context";
import { TabNavLoadingBar } from "@/components/tab-nav-loading";
import { TabSwipeShell } from "@/components/tab-swipe-shell";
import type { TabRole } from "@/lib/tab-routes";

export function TabsChrome({ role, children }: { role: TabRole; children: ReactNode }) {
  return (
    <TabNavProvider role={role}>
      <TabNavLoadingBar />
      <TabSwipeShell role={role} className="flex min-h-0 flex-1 flex-col">
        {children}
      </TabSwipeShell>
      <TabBar role={role} />
    </TabNavProvider>
  );
}