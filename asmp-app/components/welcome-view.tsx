"use client";

import Image from "next/image";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { continueDemoAction } from "@/app/actions/auth";
import { startGoogleSignInAction } from "@/app/actions/google-auth";
import { APP_LOGO_SRC } from "@/lib/brand";
import { IphoneWallpaperBackdrop } from "./iphone-wallpaper-backdrop";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.2 2.8-2.5 3.7v3h4c2.3-2.1 3.5-5.2 3.5-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1 7.9-2.9l-4-3c-1.1.8-2.5 1.2-3.9 1.2-3 0-5.6-2-6.5-4.8H1.3v3.1C3.3 21.4 7.4 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.5 14.5c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H1.3C.5 8.6 0 10.2 0 12.3c0 2 .5 3.8 1.3 5.3l4.2-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.7 0 3.3.6 4.5 1.7l3.4-3.4C17.9 1.1 15.2 0 12 0 7.4 0 3.3 2.6 1.3 6.5l4.2 3.1C6.4 6.8 9 4.8 12 4.8z"
      />
    </svg>
  );
}

export function WelcomeView() {
  const [pending, start] = useTransition();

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
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              start(async () => {
                const result = await startGoogleSignInAction();
                if (result && !result.ok) {
                  toast.error(result.error);
                  toast.message("Using a demo student for now.");
                  await continueDemoAction("student");
                }
              });
            }}
            className="flex min-h-[var(--space-touch)] w-full items-center justify-center gap-2.5 rounded-full bg-white text-[17px] font-semibold text-black active:scale-[0.99]"
          >
            <GoogleMark />
            Continue with Google
          </button>
          <div className="flex items-center gap-3 px-1 text-[13px] text-white/35">
            <span className="h-px flex-1 bg-white/12" />
            or
            <span className="h-px flex-1 bg-white/12" />
          </div>
          <Link
            href="/signup"
            className="flex min-h-[var(--space-touch)] w-full items-center justify-center rounded-full bg-[#2c2c2e] text-[17px] font-semibold text-white active:scale-[0.99]"
          >
            Continue with email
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