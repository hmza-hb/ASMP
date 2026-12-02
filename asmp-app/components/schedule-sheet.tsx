"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { pagePadX } from "@/lib/mobile-layout";

/** Visible sheet height as a fraction of the home stage when collapsed. Near half, not exact. */
export const SHEET_PEEK_RATIO = 0.48;
const TAP_SLOP = 8;
const VELOCITY_SNAP = 0.65;
const COLLAPSE_PULL = 36;
const SNAP_MS = 340;

type Snap = "collapsed" | "expanded";

function pointY(event: TouchEvent | PointerEvent) {
  if ("touches" in event) return (event.touches[0] ?? event.changedTouches[0])?.clientY ?? 0;
  return event.clientY;
}

export function ScheduleSheet({
  title,
  children,
  className,
  containerRef,
}: {
  title: string;
  children: ReactNode;
  className?: string;
  containerRef: React.RefObject<HTMLElement | null>;
}) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [stageH, setStageH] = useState(0);
  const [snap, setSnap] = useState<Snap>("collapsed");

  const snapRef = useRef<Snap>("collapsed");
  const draggingRef = useRef(false);
  const trackingRef = useRef(false);
  const fromHandleRef = useRef(false);
  const movedRef = useRef(false);
  const startY = useRef(0);
  const startOffset = useRef(0);
  const lastY = useRef(0);
  const lastT = useRef(0);
  const velocity = useRef(0);
  const offsetRef = useRef(0);
  const animRef = useRef<Animation | null>(null);
  const expandedRef = useRef(0);
  const collapsedRef = useRef(0);

  const expandedH = stageH;
  const collapsedH = stageH > 0 ? Math.round(stageH * SHEET_PEEK_RATIO) : 0;
  const expanded = snap === "expanded";
  expandedRef.current = expandedH;
  collapsedRef.current = collapsedH;

  const peek = () => Math.max(expandedRef.current - collapsedRef.current, 0);

  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);

  const applyOffset = useCallback(
    (offset: number) => {
      const max = peek();
      const y = Math.min(max, Math.max(0, offset));
      offsetRef.current = y;
      const node = sheetRef.current;
      if (node) node.style.transform = `translate3d(0,${y}px,0)`;
      const root = containerRef.current;
      if (!root || max <= 0) return;
      const progress = 1 - y / max;
      root.style.setProperty("--sheet-progress", progress.toFixed(4));
      if (progress > 0.92) root.dataset.sheetCover = "full";
      else delete root.dataset.sheetCover;
    },
    [containerRef],
  );

  const measure = useCallback(() => {
    const node = containerRef.current;
    const h = Math.round(node?.getBoundingClientRect().height || node?.clientHeight || window.innerHeight);
    if (h > 0) setStageH((prev) => (prev === h ? prev : h));
  }, [containerRef]);

  useLayoutEffect(() => {
    measure();
    const node = containerRef.current;
    if (!node) return;
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [measure]);

  useLayoutEffect(() => {
    if (stageH <= 0 || draggingRef.current || animRef.current) return;
    applyOffset(snapRef.current === "expanded" ? 0 : peek());
  }, [applyOffset, collapsedH, expandedH, stageH]);

  const animateTo = useCallback(
    (next: Snap) => {
      const node = sheetRef.current;
      const max = peek();
      if (!node || max <= 0) return;
      const target = next === "expanded" ? 0 : max;
      setSnap(next);
      snapRef.current = next;
      if (next === "collapsed" && scrollRef.current) scrollRef.current.scrollTop = 0;
      animRef.current?.cancel();
      const from = offsetRef.current;
      const anim = node.animate(
        [
          { transform: `translate3d(0,${from}px,0)` },
          { transform: `translate3d(0,${target}px,0)` },
        ],
        { duration: SNAP_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
      );
      animRef.current = anim;
      const t0 = performance.now();
      const tick = (now: number) => {
        if (animRef.current !== anim) return;
        const t = Math.min(1, (now - t0) / SNAP_MS);
        const eased = 1 - (1 - t) ** 3;
        const y = from + (target - from) * eased;
        offsetRef.current = y;
        const root = containerRef.current;
        if (root && max > 0) {
          const progress = 1 - y / max;
          root.style.setProperty("--sheet-progress", progress.toFixed(4));
          if (progress > 0.92) root.dataset.sheetCover = "full";
          else delete root.dataset.sheetCover;
        }
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      void anim.finished.then(() => {
        if (animRef.current !== anim) return;
        anim.cancel();
        animRef.current = null;
        applyOffset(target);
      });
    },
    [applyOffset, containerRef],
  );

  const finish = useCallback(() => {
    if (!trackingRef.current && !draggingRef.current) return;
    const dragged = draggingRef.current && movedRef.current;
    const fromHandle = fromHandleRef.current;
    trackingRef.current = false;
    draggingRef.current = false;

    if (!dragged) {
      if (fromHandle) animateTo(snapRef.current === "expanded" ? "collapsed" : "expanded");
      return;
    }

    const max = Math.max(peek(), 1);
    const y = offsetRef.current;
    const pulledDown = y - startOffset.current;
    let next: Snap = y < max * 0.5 ? "expanded" : "collapsed";
    if (startOffset.current < 8 && pulledDown > COLLAPSE_PULL) next = "collapsed";
    if (startOffset.current > max - 8 && pulledDown < -COLLAPSE_PULL) next = "expanded";
    if (velocity.current > VELOCITY_SNAP) next = "collapsed";
    if (velocity.current < -VELOCITY_SNAP) next = "expanded";
    animateTo(next);
  }, [animateTo]);

  const onTouchStart = useCallback((event: TouchEvent | PointerEvent) => {
    const y = pointY(event);
    fromHandleRef.current = Boolean((event.target as HTMLElement | null)?.closest?.("[data-sheet-handle]"));
    const onScrollBody = Boolean((event.target as HTMLElement | null)?.closest?.("[data-sheet-scroll]"));
    const scrollTop = scrollRef.current?.scrollTop ?? 0;

    if (snapRef.current === "expanded" && onScrollBody && !fromHandleRef.current) {
      trackingRef.current = scrollTop <= 0;
      draggingRef.current = false;
      movedRef.current = false;
      startY.current = y;
      lastY.current = y;
      lastT.current = performance.now();
      startOffset.current = offsetRef.current;
      return;
    }

    animRef.current?.cancel();
    animRef.current = null;
    trackingRef.current = true;
    draggingRef.current = true;
    movedRef.current = false;
    startY.current = y;
    lastY.current = y;
    lastT.current = performance.now();
    velocity.current = 0;
    startOffset.current = offsetRef.current;
    const fromScroll = (event.target as HTMLElement | null)?.closest?.("[data-sheet-scroll]");
    if (!fromScroll && event.cancelable) event.preventDefault();
  }, []);

  const onTouchMove = useCallback(
    (event: TouchEvent | PointerEvent) => {
      if (!trackingRef.current) return;
      const y = pointY(event);
      const down = y - startY.current;

      if (!draggingRef.current) {
        if (down > TAP_SLOP && (scrollRef.current?.scrollTop ?? 0) <= 0) {
          draggingRef.current = true;
          startY.current = y;
          lastY.current = y;
          startOffset.current = offsetRef.current;
          animRef.current?.cancel();
          animRef.current = null;
        } else if (down < -TAP_SLOP) {
          trackingRef.current = false;
          return;
        } else {
          return;
        }
      }

      const fromScroll = (event.target as HTMLElement | null)?.closest?.("[data-sheet-scroll]");
      if (!fromScroll && event.cancelable) event.preventDefault();
      const now = performance.now();
      const dt = Math.max(now - lastT.current, 1);
      velocity.current = (y - lastY.current) / dt;
      lastY.current = y;
      lastT.current = now;
      if (Math.abs(y - startY.current) > TAP_SLOP) movedRef.current = true;
      applyOffset(startOffset.current + (y - startY.current));
    },
    [applyOffset],
  );

  useEffect(() => {
    const sheet = sheetRef.current;
    const handle = sheet?.querySelector<HTMLElement>("[data-sheet-handle]");
    const scroller = scrollRef.current;
    if (!sheet || !handle) return;

    const onMouseDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      onTouchStart(event);
    };
    const onMouseMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      onTouchMove(event);
    };
    const onMouseUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      finish();
    };

    const bind = (target: HTMLElement, passive: boolean) => {
      target.addEventListener("touchstart", onTouchStart, { passive });
      target.addEventListener("touchmove", onTouchMove, { passive });
      target.addEventListener("touchend", finish);
      target.addEventListener("touchcancel", finish);
      target.addEventListener("pointerdown", onMouseDown);
    };
    const unbind = (target: HTMLElement) => {
      target.removeEventListener("touchstart", onTouchStart);
      target.removeEventListener("touchmove", onTouchMove);
      target.removeEventListener("touchend", finish);
      target.removeEventListener("touchcancel", finish);
      target.removeEventListener("pointerdown", onMouseDown);
    };

    bind(handle, false);
    if (scroller) bind(scroller, true);
    window.addEventListener("pointermove", onMouseMove);
    window.addEventListener("pointerup", onMouseUp);
    return () => {
      unbind(handle);
      if (scroller) unbind(scroller);
      window.removeEventListener("pointermove", onMouseMove);
      window.removeEventListener("pointerup", onMouseUp);
    };
  }, [finish, onTouchMove, onTouchStart]);

  return (
    <div
      ref={sheetRef}
      className={cn(
        "schedule-sheet absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden bg-[#f5f5f7] text-foreground shadow-[0_-16px_48px_rgba(0,0,0,0.35)]",
        expanded ? "rounded-t-[12px]" : "rounded-t-[28px]",
        className,
      )}
    >
      <div
        data-sheet-handle
        className={cn(
          "schedule-sheet-handle shrink-0 select-none",
          pagePadX,
          expanded ? "pt-[max(10px,env(safe-area-inset-top))]" : "",
        )}
      >
        <div className="flex w-full flex-col items-center gap-2 py-3">
          <span className="h-[5px] w-10 rounded-full bg-black/25" />
          <span className="text-[15px] font-medium tracking-tight">{title}</span>
        </div>
      </div>

      <div
        ref={scrollRef}
        data-sheet-scroll
        className={cn(
          pagePadX,
          "min-h-0 flex-1 overscroll-contain pt-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
          expanded ? "content-scroll overflow-y-auto overflow-x-hidden" : "overflow-hidden",
        )}
        style={{ touchAction: expanded ? "pan-y" : "none" }}
      >
        {children}
      </div>
    </div>
  );
}
