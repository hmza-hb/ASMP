"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { initials } from "@/lib/format";
import { avatarStorageKey } from "@/lib/profile-photo";
import { cn } from "@/lib/utils";

export function UserAvatar({
  name,
  avatarUrl,
  identityId,
  size = "md",
  className,
}: {
  name: string;
  avatarUrl?: string | null;
  identityId?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const [localUrl, setLocalUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!identityId) return;
    try {
      const stored = localStorage.getItem(avatarStorageKey(identityId));
      setLocalUrl(stored);
    } catch {
      setLocalUrl(null);
    }
  }, [identityId, avatarUrl]);

  const dims = size === "sm" ? 44 : size === "xl" ? 96 : size === "lg" ? 72 : 48;
  const box =
    size === "sm" ? "size-11" : size === "xl" ? "size-24" : size === "lg" ? "size-[72px]" : "size-12";
  const src = (localUrl || avatarUrl || "").trim();
  const local = src.startsWith("data:") || src.startsWith("blob:");

  if (src) {
    if (local) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={dims}
          height={dims}
          className={cn(box, "shrink-0 rounded-full object-cover ring-1 ring-white/15", className)}
        />
      );
    }
    return (
      <Image
        src={src}
        alt=""
        width={dims}
        height={dims}
        className={cn(box, "shrink-0 rounded-full object-cover ring-1 ring-white/15", className)}
        referrerPolicy="no-referrer"
      />
    );
  }

  const text =
    size === "sm" ? "text-[15px]" : size === "xl" ? "text-[28px]" : size === "lg" ? "text-[22px]" : "text-[16px]";

  return (
    <span
      className={cn(
        box,
        "grid shrink-0 place-items-center rounded-full bg-white/10 font-semibold ring-1 ring-white/15",
        text,
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}