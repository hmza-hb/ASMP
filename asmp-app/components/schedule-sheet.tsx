"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { cn } from "@/lib/utils";
import { pagePadX } from "@/lib/mobile-layout";

/** Visible sheet height as a fraction of the home stage when collapsed. Near half, not exact. */
export const SHEET_PEEK_RATIO = 0.48;
const SPRING = { type: "spring" as const, damping: 34, stiffness: 380, mass: 0.85 };
const TAP_SLOP = 8;
const VELOCITY_SNAP = 420;
const COLLAPSE_PULL = 56;

type Snap = "collapsed" | "expanded";

function eventY(event: TouchEvent | PointerEvent) {
  if ("touches" in event) {
    return (event.touches[0] ?? event.changedTouches[0])?.clientY ?? 0;
  }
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
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [stageH, setStageH] = useState(0);
  const [snap, setSnap] = useState<Snap>("collapsed");
  const [dragging, setDragging] = useState(false);

  const heightPx = useMotionValue(0);
  const snapRef = useRef<Snap>("collapsed");
  const originRef = useRef<Snap>("collapsed");
  const draggingRef = useRef(false);
  const pendingRef = useRef(false);
  const animatingRef = useRef(false);
  const fromHandleRef = useRef(false);
  const dragStartY = useRef(0);
  const dragStartH = useRef(0);
  const dragMoved = useRef(false);
  const lastY = useRef(0);
  const lastT = useRef(0);
  const velocity = useRef(0);
  const expandedRef = useRef(0);
  const collapsedRef = useRef(0);

  const expandedH = stageH > 0 ? stageH : 0;
  const collapsedH = stageH > 0 ? Math.round(stageH * SHEET_PEEK_RATIO) : 0;
  const expanded = snap === "expanded";

  expandedRef.current = expandedH;
  collapsedRef.current = collapsedH;

  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);

  const syncProgress = useCallback(
    (height: number) => {
      const span = expandedRef.current - collapsedRef.current;
      const node = containerRef.current;
      if (!node || span <= 0) return;
      const progress = Math.min(1, Math.max(0, (height - collapsedRef.current) / span));
      node.style.setProperty("--sheet-progress", progress.toFixed(4));
      if (progress > 0.92) node.dataset.sheetCover = "full";
      else delete node.dataset.sheetCover;
    },
    [containerRef],
  );

  useMotionValueEvent(heightPx, "change", syncProgress);

  const measure = useCallback(() => {
    const node = containerRef.current;
    if (!node) return;
    const h = Math.round(node.getBoundingClientRect().height || node.clientHeight);
    if (h > 0) setStageH((prev) => (prev === h ? prev : h));
  }, [containerRef]);

  useLayoutEffect(() => {
    measure();
    const node = containerRef.current;
    if (!node) return;
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    window.visualViewport?.addEventListener("resize", measure);
    const id = window.setTimeout(measure, 50);
    return () => {
      ro.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
      window.clearTimeout(id);
    };
  }, [measure]);

  useLayoutEffect(() => {
    if (stageH <= 0 || draggingRef.current || animatingRef.current) return;
    const target = snapRef.current === "expanded" ? expandedH : collapsedH;
    heightPx.set(target);
    syncProgress(target);
  }, [collapsedH, expandedH, heightPx, stageH, syncProgress]);

  const animateTo = useCallback(
    (next: Snap) => {
      const target = next === "expanded" ? expandedRef.current : collapsedRef.current;
      if (target <= 0) return;
      setSnap(next);
      snapRef.current = next;
      if (next === "collapsed" && scrollRef.current) scrollRef.current.scrollTop = 0;
      animatingRef.current = true;
      const playback = animate(heightPx, target, SPRING);
      const settle = () => {
        animatingRef.current = false;
        heightPx.set(target);
        syncProgress(target);
      };
      if (playback && typeof playback.then === "function") void playback.then(settle, settle);
      else settle();
    },
    [heightPx, syncProgress],
  );

  const startDrag = useCallback(
    (clientY: number) => {
      heightPx.stop();
      animatingRef.current = false;
      draggingRef.current = true;
      pendingRef.current = false;
      setDragging(true);
      originRef.current = snapRef.current;
      dragMoved.current = false;
      dragStartY.current = clientY;
      const current = heightPx.get();
      dragStartH.current =
        current > 0 ? current : snapRef.current === "expanded" ? expandedRef.current : collapsedRef.current;
      lastY.current = clientY;
      lastT.current = performance.now();
      velocity.current = 0;
    },
    [heightPx],
  );

  const moveDrag = useCallback(
    (clientY: number) => {
      if (!draggingRef.current) return;
      const now = performance.now();
      const dt = Math.max(now - lastT.current, 1);
      velocity.current = ((lastY.current - clientY) / dt) * 1000;
      lastY.current = clientY;
      lastT.current = now;
      const delta = dragStartY.current - clientY;
      if (Math.abs(delta) > TAP_SLOP) dragMoved.current = true;
      const min = collapsedRef.current;
      const max = Math.max(expandedRef.current, min + 1);
      heightPx.set(Math.min(max, Math.max(min, dragStartH.current + delta)));
    },
    [heightPx],
  );

  const endDrag = useCallback(() => {
    pendingRef.current = false;
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);

    if (!dragMoved.current) {
      if (fromHandleRef.current) {
        animateTo(snapRef.current === "expanded" ? "collapsed" : "expanded");
      }
      return;
    }

    const span = Math.max(expandedRef.current - collapsedRef.current, 1);
    const progress = (heightPx.get() - collapsedRef.current) / span;
    const pulledDown = dragStartH.current - heightPx.get();
    let next: Snap = progress >= 0.5 ? "expanded" : "collapsed";
    if (originRef.current === "expanded" && pulledDown > COLLAPSE_PULL) next = "collapsed";
    if (originRef.current === "collapsed" && progress > 0.12) next = "expanded";
    if (velocity.current > VELOCITY_SNAP) next = "expanded";
    if (velocity.current < -VELOCITY_SNAP) next = "collapsed";
    animateTo(next);
  }, [animateTo, heightPx]);

  const beginFromTarget = useCallback(
    (target: EventTarget | null, clientY: number) => {
      fromHandleRef.current = Boolean((target as HTMLElement | null)?.closest?.("[data-sheet-handle]"));
      dragStartY.current = clientY;
      lastY.current = clientY;
      lastT.current = performance.now();
      dragMoved.current = false;
      pendingRef.current = true;

      if (fromHandleRef.current || snapRef.current === "collapsed") {
        startDrag(clientY);
        return true;
      }

      if ((scrollRef.current?.scrollTop ?? 0) > 0) {
        pendingRef.current = false;
        return false;
      }
      return true;
    },
    [startDrag],
  );

  const trackMove = useCallback(
    (clientY: number) => {
      if (pendingRef.current && snapRef.current === "expanded" && !fromHandleRef.current) {
        const downward = clientY - dragStartY.current;
        if (downward > TAP_SLOP) {
          startDrag(clientY);
          return;
        }
        if (downward < -TAP_SLOP) pendingRef.current = false;
        return;
      }
      moveDrag(clientY);
    },
    [moveDrag, startDrag],
  );

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;

    const onTouchStart = (event: TouchEvent) => {
      const y = eventY(event);
      beginFromTarget(event.target, y);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!draggingRef.current && !pendingRef.current) return;
      event.preventDefault();
      trackMove(eventY(event));
    };
    const onTouchEnd = () => endDrag();

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      beginFromTarget(event.target, event.clientY);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (!draggingRef.current && !pendingRef.current) return;
      trackMove(event.clientY);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      endDrag();
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);
    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [beginFromTarget, endDrag, trackMove]);

  return (
    <motion.div
      ref={sheetRef}
      style={{
        height: collapsedH > 0 ? heightPx : `${SHEET_PEEK_RATIO * 100}%`,
        touchAction: expanded && !dragging ? "pan-y" : "none",
      }}
      className={cn(
        "absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden overscroll-none bg-[#f5f5f7] text-foreground shadow-[0_-16px_48px_rgba(0,0,0,0.35)]",
        expanded ? "rounded-t-[12px]" : "rounded-t-[28px]",
        className,
      )}
    >
      <div
        data-sheet-handle
        className={cn(
          pagePadX,
          "shrink-0 select-none",
          expanded ? "pt-[max(10px,env(safe-area-inset-top))]" : "",
        )}
        style={{ touchAction: "none" }}
      >
        <div className="flex w-full flex-col items-center gap-2 py-2">
          <span className="h-[5px] w-9 rounded-full bg-black/20" />
          <span className="text-[15px] font-medium tracking-tight">{title}</span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className={cn(
          pagePadX,
          "min-h-0 flex-1 overscroll-contain pt-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
          expanded && !dragging
            ? "content-scroll overflow-y-auto overflow-x-hidden"
            : "overflow-hidden",
        )}
        style={{ touchAction: expanded && !dragging ? "pan-y" : "none" }}
      >
        {children}
      </div>

      {expanded ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#f5f5f7] to-transparent"
          aria-hidden
        />
      ) : (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(6.25rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-[#f5f5f7] from-35% to-transparent"
          aria-hidden
        />
      )}
    </motion.div>
  );
}
