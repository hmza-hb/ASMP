import type { ReactNode } from "react";
import { phoneInner, phoneOuter } from "@/lib/mobile-layout";
import { cn } from "@/lib/utils";

export function PhoneFrame({
  children,
  className,
  innerClassName,
  framedOnDesktop = true,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  /** Gray margin + rounded device on md+ screens. */
  framedOnDesktop?: boolean;
}) {
  if (!framedOnDesktop) {
    return <div className={cn("app-phone mx-auto w-full", className)}>{children}</div>;
  }

  return (
    <div className={cn(phoneOuter, className)}>
      <div className={cn(phoneInner, innerClassName)}>{children}</div>
    </div>
  );
}