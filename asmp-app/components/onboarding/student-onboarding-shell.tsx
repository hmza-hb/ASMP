"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { APP_LOGO_SRC } from "@/lib/brand";
import { pagePadX } from "@/lib/mobile-layout";
import { cn } from "@/lib/utils";

const ease = [0.32, 0.72, 0, 1] as const;

export function StudentOnboardingShell({
  step,
  stepCount,
  direction,
  title,
  description,
  children,
  footer,
}: {
  step: number;
  stepCount: number;
  /** 1 forward, -1 back */
  direction: number;
  title: string;
  description?: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#141416] text-white">
      <header
        className={cn(
          pagePadX,
          "shrink-0 pb-8 pt-[max(2.25rem,calc(env(safe-area-inset-top)+1.75rem))]",
        )}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex size-11 items-center justify-center overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10">
            <Image
              src={APP_LOGO_SRC}
              alt="NUML"
              width={36}
              height={36}
              className="size-9 rounded-full object-cover"
            />
          </div>
          <span className="text-[13px] font-medium tabular-nums text-white/45">
            {step + 1} of {stepCount}
          </span>
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={
              reduce
                ? false
                : { opacity: 0, y: direction > 0 ? 14 : -14, filter: "blur(4px)" }
            }
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={
              reduce
                ? undefined
                : { opacity: 0, y: direction > 0 ? -10 : 10, filter: "blur(4px)" }
            }
            transition={{ duration: 0.32, ease }}
            className="mt-10"
          >
            <h1 className="text-[32px] font-semibold leading-[1.08] tracking-[-0.03em]">{title}</h1>
            {description ? (
              <p className="mt-2 max-w-[28ch] text-[15px] leading-relaxed text-white/50">{description}</p>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex gap-1.5">
          {Array.from({ length: stepCount }, (_, index) => (
            <div key={index} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/20">
              <motion.div
                className="h-full w-full origin-left rounded-full bg-white"
                initial={false}
                animate={{ scaleX: index <= step ? 1 : 0 }}
                transition={{ duration: 0.4, ease, delay: index * 0.03 }}
              />
            </div>
          ))}
        </div>
      </header>

      <motion.div
        layout
        className={cn(
          pagePadX,
          "flex min-h-0 flex-1 flex-col rounded-t-[32px] bg-[#f5f5f7] pt-8 text-foreground",
        )}
      >
        <div className="content-scroll min-h-[100px] flex-1 pb-6">{children}</div>
        <div className="safe-bottom-stack shrink-0 pb-3 pt-5">{footer}</div>
      </motion.div>
    </div>
  );
}