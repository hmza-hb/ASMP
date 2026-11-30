"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { continueSignupAction } from "@/app/actions/auth";
import { IphoneWallpaperBackdrop } from "./iphone-wallpaper-backdrop";
import { APP_LOGO_SRC } from "@/lib/brand";
import type { AppRole } from "@/lib/session/app-session";

export function SignupForm({ role }: { role: AppRole }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [pending, start] = useTransition();
  const teacher = role === "teacher";

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-hidden bg-black text-white">
      <IphoneWallpaperBackdrop />

      <div className="safe-top page-pad-x-loose safe-bottom-stack relative flex min-h-dvh flex-col pt-3">
        <header className="flex w-full items-center justify-start pt-1">
          <Link
            href="/welcome"
            className="group -ml-2 inline-flex min-h-11 min-w-11 items-center gap-0.5 px-2 text-[17px] font-normal text-white/90 active:opacity-50"
          >
            <ChevronLeft
              className="size-6 shrink-0 text-white/90 transition-transform group-active:-translate-x-0.5"
              strokeWidth={2}
            />
            <span className="pr-1">Back</span>
          </Link>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center pb-6 pt-4 text-center">
          <Image
            src={APP_LOGO_SRC}
            alt="NUML"
            width={44}
            height={44}
            className="size-11 rounded-full object-cover ring-1 ring-white/25"
            priority
          />
          <h1 className="mt-6 text-[28px] font-semibold leading-tight tracking-[-0.03em]">
            {teacher ? "Teacher sign in" : "Create your account"}
          </h1>
          <p className="mt-3 max-w-[300px] text-[15px] leading-relaxed text-white/55">
            {teacher
              ? "Use your official NUML email. No verification code needed for now."
              : "Your name and university email. We will sort out codes later."}
          </p>
        </div>

        <div className="mt-auto w-full space-y-4">
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              start(async () => {
                const result = await continueSignupAction({ fullName, email, role });
                if (result && !result.ok) toast.error(result.error);
              });
            }}
          >
            <label className="block">
              <span className="mb-1.5 block px-0.5 text-[13px] font-medium text-white/65">
                Full name
              </span>
              <input
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your name"
                className="h-[52px] w-full rounded-2xl border border-white/10 bg-[#1c1c1e] px-4 text-[17px] text-white outline-none placeholder:text-white/30 focus:border-white/25"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block px-0.5 text-[13px] font-medium text-white/65">
                Email
              </span>
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={teacher ? "you@numl.edu.pk" : "student@numl.edu.pk"}
                className="h-[52px] w-full rounded-2xl border border-white/10 bg-[#1c1c1e] px-4 text-[17px] text-white outline-none placeholder:text-white/30 focus:border-white/25"
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className="flex min-h-[var(--space-touch)] w-full items-center justify-center rounded-full bg-white text-[17px] font-semibold text-black disabled:opacity-50"
            >
              {pending ? "Working…" : "Continue"}
            </button>
          </form>

          {!teacher ? (
            <p className="pb-1 text-center text-[14px] text-white/50">
              Teaching this semester?{" "}
              <Link href="/signup?role=teacher" className="font-medium text-white">
                Sign up as a teacher
              </Link>
            </p>
          ) : (
            <p className="pb-1 text-center text-[14px] text-white/50">
              Student?{" "}
              <Link href="/signup" className="font-medium text-white">
                Go back to student sign up
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}