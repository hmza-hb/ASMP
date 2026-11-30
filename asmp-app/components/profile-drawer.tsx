"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, Settings, X } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { HomeProfileMeta } from "@/components/home-schedule";
import { UserAvatar } from "@/components/user-avatar";
import { pagePadX } from "@/lib/mobile-layout";
import { cn } from "@/lib/utils";

export type ProfileDrawerUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
  identityId?: string;
  role: "student" | "teacher";
};

export function ProfileDrawer({
  open,
  onClose,
  user,
  meta,
}: {
  open: boolean;
  onClose: () => void;
  user: ProfileDrawerUser;
  meta: HomeProfileMeta;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const roleLabel = user.role === "teacher" ? "Teacher" : "Student";

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex justify-center">
          <motion.button
            type="button"
            aria-label="Close profile"
            className="absolute inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <div className="relative h-full w-full max-w-[var(--app-max-width)]">
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Profile and settings"
              className={cn(
                "absolute inset-y-0 left-0 flex w-[min(88%,21rem)] flex-col bg-[#1c1c1e] text-white shadow-2xl",
                pagePadX,
              )}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
            >
              <div className="flex items-center justify-between pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
                <p className="text-[17px] font-semibold tracking-tight">Profile</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="grid size-10 place-items-center rounded-full bg-white/10 text-white/80 active:opacity-70"
                  aria-label="Close"
                >
                  <X className="size-5" strokeWidth={2} />
                </button>
              </div>

              <div className="flex flex-col items-center pb-6 text-center">
                <UserAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  identityId={user.identityId}
                  size="lg"
                />
                <h2 className="mt-4 text-[22px] font-semibold tracking-tight">{user.name}</h2>
                <p className="mt-1 max-w-full truncate text-[15px] text-white/55">{user.email}</p>
                <p className="mt-2 text-[13px] text-white/40">{roleLabel}</p>
              </div>

              {user.role === "student" ? (
                <section className="mb-6 rounded-[20px] bg-white/[0.06] ring-1 ring-white/10">
                  <DrawerRow label="Campus" value={meta.campus} />
                  <DrawerRow label="Department" value={meta.department} />
                  <DrawerRow label="Semester" value={meta.semester} />
                  <DrawerRow label="Section" value={meta.section} last />
                </section>
              ) : meta.department ? (
                <section className="mb-6 rounded-[20px] bg-white/[0.06] ring-1 ring-white/10">
                  <DrawerRow label="Designation" value={meta.department} last />
                </section>
              ) : null}

              <section className="rounded-[20px] bg-white/[0.06] ring-1 ring-white/10">
                <Link
                  href="/me"
                  onClick={onClose}
                  className="flex min-h-[52px] items-center justify-between gap-3 px-4 active:bg-white/5"
                >
                  <span className="flex items-center gap-3 text-[17px]">
                    <Settings className="size-5 text-white/55" strokeWidth={2} />
                    Account and settings
                  </span>
                  <ChevronRight className="size-5 text-white/35" />
                </Link>
              </section>

              <div className="mt-auto pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-8">
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex h-[52px] w-full items-center justify-center rounded-full bg-white/10 text-[17px] font-semibold text-red-400 ring-1 ring-white/10 active:opacity-80"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            </motion.aside>
          </div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

function DrawerRow({
  label,
  value,
  last,
}: {
  label: string;
  value?: string;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 px-4 py-3.5",
        !last && "border-b border-white/10",
      )}
    >
      <span className="text-[15px] text-white/55">{label}</span>
      <span className="max-w-[58%] truncate text-right text-[15px] font-medium text-white">
        {value?.trim() || "Not set"}
      </span>
    </div>
  );
}