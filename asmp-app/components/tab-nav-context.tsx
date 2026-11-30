"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { tabSlideDirection, tabsForRole, type TabRole } from "@/lib/tab-routes";

type TabNavContextValue = {
  pending: boolean;
  viewPath: string;
  lastSlide: number;
  navigateTab: (href: string) => void;
};

const TabNavContext = createContext<TabNavContextValue | null>(null);

export function TabNavProvider({ role, children }: { role: TabRole; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [viewPath, setViewPath] = useState(pathname);
  const [lastSlide, setLastSlide] = useState(0);

  useEffect(() => {
    setViewPath(pathname);
  }, [pathname]);

  useEffect(() => {
    const tabs = tabsForRole(role);
    for (const href of tabs) {
      router.prefetch(href);
    }
  }, [role, router]);

  const navigateTab = useCallback(
    (href: string) => {
      if (href === viewPath) return;
      const tabs = tabsForRole(role);
      if (tabs.indexOf(href) < 0) {
        router.push(href);
        return;
      }
      setLastSlide(tabSlideDirection(viewPath, href, role));
      setViewPath(href);
      startTransition(() => {
        router.push(href);
      });
    },
    [viewPath, role, router],
  );

  const value = useMemo(
    () => ({ pending, viewPath, lastSlide, navigateTab }),
    [pending, viewPath, lastSlide, navigateTab],
  );

  return <TabNavContext.Provider value={value}>{children}</TabNavContext.Provider>;
}

export function useTabNav() {
  const ctx = useContext(TabNavContext);
  if (!ctx) throw new Error("useTabNav must be used within TabNavProvider");
  return ctx;
}

export function useTabNavOptional() {
  return useContext(TabNavContext);
}