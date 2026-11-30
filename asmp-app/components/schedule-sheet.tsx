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

/** Visible sheet height as a fraction of the home stage when collapsed. */
export const SHEET_PEEK_RATIO = 0.46;
const SPRING = { type: "spring" as const, damping: 34, stiffness: 480, mass: 0.88 };
const TAP_SLOP = 8;
const VELOCITY_EXPAND = 420;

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
  const offsetY = useMotionValue(0);
  const snapRef = useRef<Snap>("collapsed");
  const peekOffsetRef = useRef(0);

  const dragging = useRef(false);
  const pending = useRef(false);
  const animating = useRef(false);
  const dragStartY = useRef(0);
  const dragStartOffset = useRef(0);
  const dragMoved = useRef(false);
  const lastPointerY = useRef(0);
  const lastPointerTime = useRef(0);
  const pointerVelocity = useRef(0);

  const expandedHeight = Math.max(containerHeight, 1);
  const collapsedHeight = Math.round(expandedHeight * SHEET_PEEK_RATIO);
  const peekOffset = Math.max(expandedHeight - collapsedHeight, 0);
  const expanded = snap === "expanded";

  peekOffsetRef.current = peekOffset;

  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);

  const syncSheetProgress = useCallback(
    (y: number) => {
      const peek = peekOffsetRef.current;
      const node = containerRef.current;
      if (!node || peek <= 0) return;
      const progress = Math.min(1, Math.max(0, 1 - y / peek));
      node.style.setProperty("--sheet-progress", progress.toFixed(4));
      if (progress > 0.92) node.dataset.sheetCover = "full";
      else delete node.dataset.sheetCover;
    },
    [containerRef],
  );

  useMotionValueEvent(offsetY, "change", syncSheetProgress);

  const measureContainer = useCallback(() => {
    const node = containerRef.current;
    if (!node) return;
    const h = node.getBoundingClientRect().height;
    if (h > 0) setContainerHeight(h);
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
      const peek = peekOffsetRef.current;
      const target = next === "expanded" ? 0 : peek;
      setSnap(next);
      snapRef.current = next;
      if (next === "collapsed" && scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
      animating.current = true;
      void animate(offsetY, target, SPRING).then(() => {
        animating.current = false;
        syncSheetProgress(offsetY.get());
      });
    },
    [offsetY, syncSheetProgress],
  );

  const canDrag = useCallback(() => {
    if (snapRef.current === "collapsed") return true;
    return (scrollRef.current?.scrollTop ?? 0) <= 0;
  }, []);

  const startDrag = useCallback(
    (clientY: number) => {
      offsetY.stop();
      dragging.current = true;
      dragMoved.current = false;
      dragStartY.current = clientY;
      dragStartOffset.current = offsetY.get();
      lastPointerY.current = clientY;
      lastPointerTime.current = performance.now();
      pointerVelocity.current = 0;
    },
    [offsetY],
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
      const next = Math.min(peekOffsetRef.current, Math.max(0, dragStartOffset.current - delta));
      offsetY.set(next);
    },
    [offsetY],
  );

  const endDrag = useCallback(
    (toggleOnTap: boolean) => {
      if (!dragging.current) return;
      dragging.current = false;
      if (toggleOnTap && !dragMoved.current) {
        animateTo(snapRef.current === "expanded" ? "collapsed" : "expanded");
        return;
      }
      const peek = peekOffsetRef.current;
      const current = offsetY.get();
      const mid = peek * 0.38;
      const flingExpand = pointerVelocity.current > VELOCITY_EXPAND;
      const flingCollapse = pointerVelocity.current < -VELOCITY_EXPAND;
      let next: Snap = current <= mid ? "expanded" : "collapsed";
      if (flingExpand) next = "expanded";
      if (flingCollapse) next = "collapsed";
      animateTo(next);
    },
    [animateTo, offsetY],
  );

  const bindDrag = useCallback(
    (options: { toggleOnTap: boolean; fromHandle: boolean }) => ({
      onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if (isInteractiveTarget(event.target)) return;
        if (!options.fromHandle && !canDrag()) return;

        const waitForDownward = !options.fromHandle && snapRef.current === "expanded";
        if (waitForDownward) {
          pending.current = true;
          dragStartY.current = event.clientY;
          return;
        }

        startDrag(event.clientY);
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (pending.current) {
          const downward = event.clientY - dragStartY.current;
          if (downward > TAP_SLOP) {
            pending.current = false;
            event.currentTarget.setPointerCapture(event.pointerId);
            startDrag(event.clientY);
          } else if (downward < -TAP_SLOP) {
            pending.current = false;
          }
          return;
        }
        moveDrag(event.clientY);
      },
      onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (pending.current) {
          pending.current = false;
          return;
        }
        if (!dragging.current) return;
        event.currentTarget.releasePointerCapture(event.pointerId);
        endDrag(options.toggleOnTap);
      },
      onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => {
        pending.current = false;
        if (!dragging.current) return;
        event.currentTarget.releasePointerCapture(event.pointerId);
        endDrag(false);
      },
    }),
    [canDrag, endDrag, moveDrag, startDrag],
  );

  const handleDrag = bindDrag({ toggleOnTap: true, fromHandle: true });
  const bodyDrag = bindDrag({ toggleOnTap: false, fromHandle: false });

  useEffect(() => {
    const onWindowUp = () => {
      if (pending.current) pending.current = false;
      if (!dragging.current) return;
      endDrag(false);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!dragging.current) return;
      event.preventDefault();
    };
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("pointercancel", onWindowUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("pointercancel", onWindowUp);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [endDrag]);

  useLayoutEffect(() => {
    if (peekOffset <= 0 || dragging.current || animating.current) return;
    const y = snapRef.current === "expanded" ? 0 : peekOffset;
    offsetY.set(y);
    syncSheetProgress(y);
  }, [offsetY, peekOffset, syncSheetProgress]);

  const ready = containerHeight > 0;

  return (
    <motion.div
      style={{
        height: ready ? expandedHeight : collapsedHeight || 320,
        y: ready ? offsetY : 0,
      }}
      className={cn(
        "absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden overscroll-none bg-[#f5f5f7] text-foreground shadow-[0_-16px_48px_rgba(0,0,0,0.35)] will-change-transform",
        expanded ? "rounded-t-[12px]" : "rounded-t-[28px]",
        !expanded && "touch-none",
        className,
      )}
    >
      <div
        data-sheet-handle
        className={cn(
          pagePadX,
          "shrink-0 touch-none",
          expanded ? "pt-[max(10px,env(safe-area-inset-top))]" : "",
        )}
        {...handleDrag}
      >
        <button
          type="button"
          className="flex w-full touch-manipulation flex-col items-center gap-2 py-2"
          aria-label={expanded ? "Collapse schedule" : "Expand schedule to full screen"}
        >
          <span className="h-[5px] w-9 rounded-full bg-black/20" />
          <span className="text-[15px] font-medium tracking-tight">{title}</span>
        </button>
      </div>

      <div
        ref={scrollRef}
        className={cn(
          pagePadX,
          "min-h-0 flex-1 overscroll-contain pt-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
          expanded
            ? "content-scroll overflow-y-auto overflow-x-hidden touch-pan-y"
            : "overflow-hidden touch-none",
        )}
        {...bodyDrag}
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