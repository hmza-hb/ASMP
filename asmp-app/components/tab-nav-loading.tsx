"use client";

import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useTabNavOptional } from "@/components/tab-nav-context";

export function TabNavLoadingBar() {
  const nav = useTabNavOptional();
  const pathname = usePathname();
  const fetching = Boolean(nav?.pending && nav.viewPath !== pathname);

  if (!fetching) return null;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-black/5"
      aria-hidden
    >
      <motion.div
        className="h-full w-2/5 bg-blue/80"
        initial={{ x: "-100%" }}
        animate={{ x: ["-100%", "250%"] }}
        transition={{ duration: 1, ease: "linear", repeat: Infinity }}
      />
    </div>
  );
}