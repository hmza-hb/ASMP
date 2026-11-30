"use client";

import { Check, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ChoiceList({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[22px] bg-white ring-1 ring-black/[0.05]">{children}</div>
  );
}

export function ChoiceRow({
  active,
  onClick,
  title,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full min-h-[52px] items-center justify-between gap-3 border-b border-black/[0.06] px-4 py-3.5 text-left last:border-b-0 active:bg-black/[0.04]",
        active && "bg-black/[0.02]",
      )}
    >
      <span className="min-w-0">
        <span className="block text-[17px] font-medium tracking-tight">{title}</span>
        {hint ? <span className="mt-0.5 block text-[13px] text-muted">{hint}</span> : null}
      </span>
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px]",
          active ? "border-black bg-black" : "border-black/20",
        )}
      >
        {active ? (
          <motion.span initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.2 }}>
            <Check className="size-3.5 text-white" strokeWidth={3} />
          </motion.span>
        ) : null}
      </span>
    </button>
  );
}

export function EmptyState({ body }: { body: string }) {
  return <p className="px-1 text-[15px] leading-relaxed text-muted">{body}</p>;
}

export function LoadingState() {
  return (
    <div className="flex items-center gap-2 px-1 py-2 text-[15px] text-muted">
      <Loader2 className="size-4 animate-spin" />
      Loading
    </div>
  );
}