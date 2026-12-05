"use client";

import Image from "next/image";
import Link from "next/link";
import { APP_LOGO_SRC } from "@/lib/brand";
import { IphoneWallpaperBackdrop } from "./iphone-wallpaper-backdrop";

export function WelcomeView() {
  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-hidden bg-black text-white">
      <IphoneWallpaperBackdrop />

      <div className="safe-top page-pad-x-loose safe-bottom-stack relative flex min-h-dvh flex-col pt-8 md:pt-10">
        <div className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
          <div className="flex items-center gap-2.5">
            <Image
              src={APP_LOGO_SRC}
              alt="NUML"
              width={40}
              height={40}
              className="size-10 rounded-full object-cover ring-1 ring-white/25"
              priority
            />
            <span className="text-[17px] font-semibold tracking-tight text-white/90">NUML ASMP</span>
          </div>
          <h1 className="mt-10 text-[34px] font-semibold leading-[1.1] tracking-[-0.04em]">
            Your class times, on your phone
          </h1>
          <p className="mt-4 max-w-[320px] text-[16px] leading-relaxed text-white/60">
            Timetable app for NUML students and teachers. Pick your class once, then check what
            time you start and which room you are in. No more screenshots in the group chat.
          </p>
        </div>

        <div className="mt-auto w-full space-y-3">
          <Link
            href="/signup"
            className="flex min-h-[var(--space-touch)] w-full items-center justify-center rounded-full bg-white text-[17px] font-semibold text-black active:scale-[0.99]"
          >
            Sign up as a student
          </Link>
          <p className="pb-1 text-center text-[14px] text-white/50">
            Faculty?{" "}
            <Link href="/signup?role=teacher" className="font-medium text-white">
              Sign up as a teacher
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}