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
const VELOCITY_SNAP = 0.55;
const COLLAPSE_PULL = 48;

type Snap = "collapsed" | "expanded";

function touchY(event: TouchEvent | PointerEvent) {
  if ("touches" in event) {
    return (event.touches[0] ?? event.changedTouches[0])?.clientY ?? 0;
  }
  return event.clientY;
}

function isControl(target: EventTarget | null) {
  return Boolean(
    (target as HTMLElement | null)?.closest?.(
      "button, a, input, select, textarea, label, [data-sheet-no-drag]",
    ),
  );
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
  const originRef = useRef<Snap>("collapsed");
  const draggingRef = useRef(false);
  const activeRef = useRef(false);
  const fromHandleRef = useRef(false);
  const movedRef = useRef(false);
  const startY = useRef(0);
  const startH = useRef(0);
  const lastY = useRef(0);
  const lastT = useRef(0);
  const velocity = useRef(0);
  const rafRef = useRef(0);
  const expandedRef = useRef(0);
  const collapsedRef = useRef(0);

  const expandedH = stageH;
  const collapsedH = stageH > 0 ? Math.round(stageH * SHEET_PEEK_RATIO) : 0;
  const expanded = snap === "expanded";
  expandedRef.current = expandedH;
  collapsedRef.current = collapsedH;

  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);

  const paint = useCallback(
    (height: number) => {
      const node = sheetRef.current;
      const span = expandedRef.current - collapsedRef.current;
      if (node) node.style.height = `${height}px`;
      const root = containerRef.current;
      if (!root || span <= 0) return;
      const progress = Math.min(1, Math.max(0, (height - collapsedRef.current) / span));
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
    if (stageH <= 0 || draggingRef.current) return;
    paint(snapRef.current === "expanded" ? expandedH : collapsedH);
  }, [collapsedH, expandedH, paint, stageH]);

  const animateTo = useCallback(
    (next: Snap) => {
      const target = next === "expanded" ? expandedRef.current : collapsedRef.current;
      const node = sheetRef.current;
      if (!node || target <= 0) return;
      setSnap(next);
      snapRef.current = next;
      if (next === "collapsed" && scrollRef.current) scrollRef.current.scrollTop = 0;
      const from = parseFloat(node.style.height) || target;
      const t0 = performance.now();
      cancelAnimationFrame(rafRef.current);
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / 280);
        const eased = 1 - (1 - t) ** 3;
        paint(from + (target - from) * eased);
        if (t < 1) rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [paint],
  );

  const finish = useCallback(() => {
    if (!activeRef.current && !draggingRef.current) return;
    const wasDragging = draggingRef.current;
    activeRef.current = false;
    draggingRef.current = false;

    if (!wasDragging) {
      if (fromHandleRef.current && !movedRef.current) {
        animateTo(snapRef.current === "expanded" ? "collapsed" : "expanded");
      }
      return;
    }

    if (!movedRef.current) {
      if (fromHandleRef.current) {
        animateTo(snapRef.current === "expanded" ? "collapsed" : "expanded");
      }
      return;
    }

    const span = Math.max(expandedRef.current - collapsedRef.current, 1);
    const current = parseFloat(sheetRef.current?.style.height || "0");
    const progress = (current - collapsedRef.current) / span;
    const pulledDown = startH.current - current;
    let next: Snap = progress >= 0.5 ? "expanded" : "collapsed";
    if (originRef.current === "expanded" && pulledDown > COLLAPSE_PULL) next = "collapsed";
    if (originRef.current === "collapsed" && progress > 0.1) next = "expanded";
    if (velocity.current > VELOCITY_SNAP) next = "expanded";
    if (velocity.current < -VELOCITY_SNAP) next = "collapsed";
    animateTo(next);
  }, [animateTo]);

  const onTouchStart = useCallback((event: TouchEvent | PointerEvent) => {
    const y = touchY(event);
    fromHandleRef.current = Boolean((event.target as HTMLElement | null)?.closest?.("[data-sheet-handle]"));
    const control = isControl(event.target);
    startY.current = y;
    lastY.current = y;
    lastT.current = performance.now();
    movedRef.current = false;
    velocity.current = 0;
    activeRef.current = true;
    originRef.current = snapRef.current;
    const current = parseFloat(sheetRef.current?.style.height || "0");
    startH.current =
      current > 0 ? current : snapRef.current === "expanded" ? expandedRef.current : collapsedRef.current;

    const canDragNow =
      fromHandleRef.current || (snapRef.current === "collapsed" && !control) || (snapRef.current === "expanded" && !control && (scrollRef.current?.scrollTop ?? 0) <= 0);

    if (snapRef.current === "expanded" && !fromHandleRef.current && (scrollRef.current?.scrollTop ?? 0) > 0) {
      activeRef.current = false;
      return;
    }

    if (canDragNow) {
      draggingRef.current = true;
      if (event.cancelable && (fromHandleRef.current || !control)) event.preventDefault();
    }
  }, []);

  const onTouchMove = useCallback(
    (event: TouchEvent | PointerEvent) => {
      if (!activeRef.current) return;
      const y = touchY(event);
      const now = performance.now();
      const dy = startY.current - y;
      if (!draggingRef.current) {
        if (y - startY.current > TAP_SLOP && (scrollRef.current?.scrollTop ?? 0) <= 0) {
          draggingRef.current = true;
          startY.current = y;
          lastY.current = y;
          startH.current = parseFloat(sheetRef.current?.style.height || "0") || expandedRef.current;
        } else {
          return;
        }
      }
      if (event.cancelable) event.preventDefault();
      const dt = Math.max(now - lastT.current, 1);
      velocity.current = (lastY.current - y) / dt;
      lastY.current = y;
      lastT.current = now;
      if (Math.abs(startY.current - y) > TAP_SLOP || Math.abs(dy) > TAP_SLOP) movedRef.current = true;
      const min = collapsedRef.current;
      const max = Math.max(expandedRef.current, min + 1);
      const next = Math.min(max, Math.max(min, startH.current + (startY.current - y)));
      paint(next);
    },
    [paint],
  );

  useEffect(() => {
    const node = sheetRef.current;
    if (!node) return;
    node.style.setProperty("touch-action", "none", "important");

    const onMouseDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      onTouchStart(event);
    };
    const onMouseMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !activeRef.current) return;
      onTouchMove(event);
    };

    node.addEventListener("touchstart", onTouchStart, { passive: false });
    node.addEventListener("touchmove", onTouchMove, { passive: false });
    node.addEventListener("touchend", finish);
    node.addEventListener("touchcancel", finish);
    node.addEventListener("pointerdown", onMouseDown);
    window.addEventListener("pointermove", onMouseMove);
    window.addEventListener("pointerup", finish);
    return () => {
      node.removeEventListener("touchstart", onTouchStart);
      node.removeEventListener("touchmove", onTouchMove);
      node.removeEventListener("touchend", finish);
      node.removeEventListener("touchcancel", finish);
      node.removeEventListener("pointerdown", onMouseDown);
      window.removeEventListener("pointermove", onMouseMove);
      window.removeEventListener("pointerup", finish);
    };
  }, [finish, onTouchMove, onTouchStart]);

  return (
    <div
      ref={sheetRef}
      className={cn(
        "schedule-sheet absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden overscroll-none bg-[#f5f5f7] text-foreground shadow-[0_-16px_48px_rgba(0,0,0,0.35)]",
        expanded ? "rounded-t-[12px]" : "rounded-t-[28px]",
        className,
      )}
    >
      <div
        data-sheet-handle
        className={cn(pagePadX, "shrink-0 select-none", expanded ? "pt-[max(10px,env(safe-area-inset-top))]" : "")}
        style={{ touchAction: "none" }}
      >
        <div className="flex w-full flex-col items-center gap-2 py-3">
          <span className="h-[5px] w-10 rounded-full bg-black/25" />
          <span className="text-[15px] font-medium tracking-tight">{title}</span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className={cn(
          pagePadX,
          "min-h-0 flex-1 overscroll-contain pt-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
          expanded ? "content-scroll overflow-y-auto overflow-x-hidden" : "overflow-hidden",
        )}
        style={{ touchAction: expanded ? "pan-y" : "none" }}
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
    </div>
  );
}
