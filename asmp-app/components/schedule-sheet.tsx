"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { cn } from "@/lib/utils";
import { pagePadX } from "@/lib/mobile-layout";

/** Visible sheet height as a fraction of the home stage when collapsed. Near half, not exact. */
export const SHEET_PEEK_RATIO = 0.48;
const FALLBACK_HEIGHT = 360;
const SPRING = { type: "spring" as const, damping: 32, stiffness: 420, mass: 0.9 };
const TAP_SLOP = 10;
const VELOCITY_SNAP = 700;

type Snap = "collapsed" | "expanded";

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest("[data-sheet-handle]")) return false;
  return Boolean(target.closest("button, a, input, select, textarea, label, [data-sheet-no-drag]"));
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(0);
  const [snap, setSnap] = useState<Snap>("collapsed");
  const heightPx = useMotionValue(FALLBACK_HEIGHT);
  const snapRef = useRef<Snap>("collapsed");
  const expandedRef = useRef(FALLBACK_HEIGHT);
  const collapsedRef = useRef(FALLBACK_HEIGHT);

  const dragging = useRef(false);
  const pendingDown = useRef(false);
  const animating = useRef(false);
  const dragStartY = useRef(0);
  const dragStartHeight = useRef(0);
  const dragMoved = useRef(false);
  const lastPointerY = useRef(0);
  const lastPointerTime = useRef(0);
  const pointerVelocity = useRef(0);
  const toggleOnRelease = useRef(false);

  const expandedHeight = containerHeight > 0 ? containerHeight : FALLBACK_HEIGHT;
  const collapsedHeight =
    containerHeight > 0 ? Math.round(containerHeight * SHEET_PEEK_RATIO) : FALLBACK_HEIGHT;
  const expanded = snap === "expanded";

  expandedRef.current = expandedHeight;
  collapsedRef.current = collapsedHeight;

  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);

  const syncSheetProgress = useCallback(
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

  useMotionValueEvent(heightPx, "change", syncSheetProgress);

  const measureContainer = useCallback(() => {
    const node = containerRef.current;
    if (!node) return;
    const h = Math.round(node.getBoundingClientRect().height);
    if (h <= 0) return;
    setContainerHeight((prev) => (prev === h ? prev : h));
  }, [containerRef]);

  useLayoutEffect(() => {
    measureContainer();
    const node = containerRef.current;
    if (!node) return;
    const ro = new ResizeObserver(measureContainer);
    ro.observe(node);
    return () => ro.disconnect();
  }, [containerRef, measureContainer]);

  const animateTo = useCallback(
    (next: Snap) => {
      const target = next === "expanded" ? expandedRef.current : collapsedRef.current;
      setSnap(next);
      snapRef.current = next;
      if (next === "collapsed" && scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
      animating.current = true;
      const playback = animate(heightPx, target, SPRING);
      const settle = () => {
        animating.current = false;
        heightPx.set(target);
        syncSheetProgress(target);
      };
      if (typeof playback.then === "function") {
        void playback.then(settle, settle);
      } else {
        settle();
      }
    },
    [heightPx, syncSheetProgress],
  );

  const startDrag = useCallback(
    (clientY: number, allowToggle: boolean) => {
      heightPx.stop();
      animating.current = false;
      dragging.current = true;
      pendingDown.current = false;
      dragMoved.current = false;
      toggleOnRelease.current = allowToggle;
      dragStartY.current = clientY;
      dragStartHeight.current = heightPx.get() || collapsedRef.current;
      lastPointerY.current = clientY;
      lastPointerTime.current = performance.now();
      pointerVelocity.current = 0;
    },
    [heightPx],
  );

  const moveDrag = useCallback(
    (clientY: number) => {
      if (!dragging.current) return;
      const now = performance.now();
      const dt = Math.max(now - lastPointerTime.current, 1);
      pointerVelocity.current = ((lastPointerY.current - clientY) / dt) * 1000;
      lastPointerY.current = clientY;
      lastPointerTime.current = now;

      const delta = dragStartY.current - clientY;
      if (Math.abs(delta) > TAP_SLOP) dragMoved.current = true;
      const next = Math.min(
        expandedRef.current,
        Math.max(collapsedRef.current, dragStartHeight.current + delta),
      );
      heightPx.set(next);
    },
    [heightPx],
  );

  const endDrag = useCallback(() => {
    if (!dragging.current) return;
    dragging.current = false;
    pendingDown.current = false;

    if (toggleOnRelease.current && !dragMoved.current) {
      animateTo(snapRef.current === "expanded" ? "collapsed" : "expanded");
      return;
    }

    const span = expandedRef.current - collapsedRef.current;
    const current = heightPx.get();
    const progress = span > 0 ? (current - collapsedRef.current) / span : 0;
    const flingExpand = pointerVelocity.current > VELOCITY_SNAP;
    const flingCollapse = pointerVelocity.current < -VELOCITY_SNAP;
    let next: Snap = progress >= 0.35 ? "expanded" : "collapsed";
    if (flingExpand) next = "expanded";
    if (flingCollapse) next = "collapsed";
    animateTo(next);
  }, [animateTo, heightPx]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (pendingDown.current) {
        const downward = event.clientY - dragStartY.current;
        if (downward > TAP_SLOP) {
          startDrag(event.clientY, false);
        } else if (downward < -TAP_SLOP) {
          pendingDown.current = false;
        }
        return;
      }
      if (!dragging.current) return;
      moveDrag(event.clientY);
    };
    const onUp = () => {
      if (pendingDown.current) {
        pendingDown.current = false;
        return;
      }
      if (!dragging.current) return;
      endDrag();
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!dragging.current) return;
      event.preventDefault();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [endDrag, moveDrag, startDrag]);

  const onHandlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.stopPropagation();
      startDrag(event.clientY, true);
    },
    [startDrag],
  );

  const onBodyPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (isInteractiveTarget(event.target)) return;

      if (snapRef.current === "collapsed") {
        startDrag(event.clientY, false);
        return;
      }

      if ((scrollRef.current?.scrollTop ?? 0) > 0) return;
      pendingDown.current = true;
      dragStartY.current = event.clientY;
    },
    [startDrag],
  );

  useLayoutEffect(() => {
    if (containerHeight <= 0 || dragging.current || animating.current) return;
    const target = snapRef.current === "expanded" ? expandedHeight : collapsedHeight;
    heightPx.set(target);
    syncSheetProgress(target);
  }, [collapsedHeight, containerHeight, expandedHeight, heightPx, syncSheetProgress]);

  return (
    <motion.div
      style={{
        height: heightPx,
        minHeight: expanded ? undefined : "calc(var(--sheet-peek) * 100%)",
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
          "shrink-0 touch-none select-none",
          expanded ? "pt-[max(10px,env(safe-area-inset-top))]" : "",
        )}
        onPointerDown={onHandlePointerDown}
      >
        <div
          role="button"
          tabIndex={0}
          className="flex w-full flex-col items-center gap-2 py-2"
          aria-label={expanded ? "Collapse schedule" : "Expand schedule to full screen"}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              animateTo(expanded ? "collapsed" : "expanded");
            }
          }}
        >
          <span className="h-[5px] w-9 rounded-full bg-black/20" />
          <span className="text-[15px] font-medium tracking-tight">{title}</span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className={cn(
          pagePadX,
          "min-h-0 flex-1 overscroll-contain pt-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
          expanded
            ? "content-scroll overflow-y-auto overflow-x-hidden"
            : "overflow-hidden touch-none",
        )}
        onPointerDown={onBodyPointerDown}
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
