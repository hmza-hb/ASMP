"use client";

import { Download, Share, X } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { STUDENT_TABS, TEACHER_TABS } from "@/lib/tab-routes";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "asmp-pwa-install-dismissed";
const DISMISS_MS = 1000 * 60 * 60 * 24 * 14;

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua);
  const webkit = /webkit/i.test(ua);
  const chromium = /crios|fxios|edgios/i.test(ua);
  return ios && webkit && !chromium;
}

function wasDismissedRecently() {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const at = Number(raw);
    return Number.isFinite(at) && Date.now() - at < DISMISS_MS;
  } catch {
    return false;
  }
}

function tabScreen(pathname: string) {
  return (
    (STUDENT_TABS as readonly string[]).includes(pathname) ||
    (TEACHER_TABS as readonly string[]).includes(pathname)
  );
}

export function PwaInstallPrompt() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [iosTip, setIosTip] = useState(false);
  const [deferred, setDeferred] = useState<InstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (isStandalone() || wasDismissedRecently()) return;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as InstallPromptEvent);
      setIosTip(false);
      setOpen(true);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);

    const timer = window.setTimeout(() => {
      if (isStandalone() || wasDismissedRecently()) return;
      if (isIosSafari()) {
        setIosTip(true);
        setOpen(true);
      }
    }, 2000);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (deferred || iosTip) setReady(true);
  }, [deferred, iosTip]);

  if (!open || !ready || isStandalone()) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  const install = async () => {
    if (!deferred) return;
    setInstalling(true);
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") setOpen(false);
    } catch {
      /* prompt already used or blocked */
    } finally {
      setInstalling(false);
      setDeferred(null);
    }
  };

  const aboveTabs = tabScreen(pathname);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[45] flex justify-center"
      role="presentation"
    >
      <div
        className={cn(
          "app-phone pointer-events-auto w-full max-w-[var(--app-max-width)] page-pad-x",
          aboveTabs
            ? "pb-[calc(6.75rem+env(safe-area-inset-bottom))]"
            : "pb-[max(1rem,env(safe-area-inset-bottom))]",
        )}
      >
        <div className="flex items-start gap-3 rounded-[22px] bg-white p-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.16)] ring-1 ring-black/[0.06]">
          <div className="relative size-11 shrink-0 overflow-hidden rounded-[12px] bg-white ring-1 ring-black/[0.06]">
            <Image src="/pwa-icon-192.png" alt="" fill className="object-contain p-0.5" sizes="44px" />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[15px] font-semibold tracking-tight">Install ASMP</p>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">
              {iosTip && !deferred
                ? "Tap Share, then Add to Home Screen for full-screen timetable access."
                : "Add ASMP to your home screen for a faster, full-screen app."}
            </p>
            {deferred ? (
              <button
                type="button"
                onClick={install}
                disabled={installing}
                className="mt-2.5 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#141416] px-4 text-[14px] font-semibold text-white active:scale-[0.98] disabled:opacity-50"
              >
                <Download className="size-4" strokeWidth={2.2} />
                {installing ? "Installing..." : "Install"}
              </button>
            ) : iosTip ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground">
                <Share className="size-4 text-blue" strokeWidth={2} />
                Use the browser Share menu
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted active:bg-fill"
            aria-label="Dismiss install prompt"
          >
            <X className="size-4" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
}