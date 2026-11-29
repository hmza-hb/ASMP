"use client";

import Image from "next/image";
import { APP_LOGO_SRC } from "@/lib/brand";
import { cn } from "@/lib/utils";

export { APP_LOGO_SRC } from "@/lib/brand";

export function AppLogo({
  size = 24,
  className,
  priority,
}: {
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={APP_LOGO_SRC}
      alt="NUML ASMP"
      width={size}
      height={size}
      className={cn("shrink-0 rounded-[6px] object-cover", className)}
      priority={priority}
    />
  );
}

export function NumlMark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <AppLogo size={24} priority />
      <span
        className={cn(
          "text-[13px] font-medium tracking-tight text-foreground transition-opacity",
          collapsed && "sr-only",
        )}
      >
        NUML ASMP
      </span>
    </div>
  );
}