"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { pagePadX } from "@/lib/mobile-layout";

const SNAP_COLLAPSED = 0.44;
const SPRING = { type: "spring" as const, damping: 36, stiffness: 420, mass: 0.85 };
const TAP_SLOP = 8;
const SCROLL_UP_SLOP = 10;

type Snap = "collapsed" | "expanded";

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("button, a, input, select, textarea, label"));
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
  const [containerHeight, setContainerHeight] = useState(700);
  const [snap, setSnap] = useState<Snap>("collapsed");
  const heightPx = useMotionValue(320);
  const dragging = useRef(false);
  const dragStartY = useRef(0);
  const dragStartHeight = useRef(320);
  const dragMoved = useRef(false);
  const snapRef = useRef<Snap>("collapsed");

  const collapsedHeight = Math.round(containerHeight * SNAP_COLLAPSED);
  const expandedHeight = containerHeight;
  const expanded = snap === "expanded";

  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const measure = () => {
      const h = node.getBoundingClientRect().height;
      if (h > 0) setContainerHeight(h);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [containerRef]);

  const animateTo = useCallback(
    (next: Snap) => {
      const target = next === "expanded" ? expandedHeight : collapsedHeight;
      setSnap(next);
      snapRef.current = next;
      if (next === "collapsed" && scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
      void animate(heightPx, target, SPRING);
    },
    [collapsedHeight, expandedHeight, heightPx],
  );

  useEffect(() => {
    if (dragging.current) return;
    const target = snap === "expanded" ? expandedHeight : collapsedHeight;
    heightPx.set(target);
  }, [collapsedHeight, expandedHeight, heightPx, snap]);

  const beginDrag = (clientY: number) => {
    dragging.current = true;
    dragMoved.current = false;
    dragStartY.current = clientY;
    dragStartHeight.current = heightPx.get();
  };

  const moveDrag = (clientY: number) => {
    if (!dragging.current) return;
    const delta = dragStartY.current - clientY;
    if (Math.abs(delta) > TAP_SLOP) dragMoved.current = true;
    const next = Math.min(
      expandedHeight,
      Math.max(collapsedHeight * 0.92, dragStartHeight.current + delta),
    );
    heightPx.set(next);
  };

  const endDrag = () => {
    if (!dragging.current) return;
    dragging.current = false;
    const current = heightPx.get();
    const mid = (collapsedHeight + expandedHeight) / 2;
    const expandBias = current >= mid || current > expandedHeight * 0.82;
    animateTo(expandBias ? "expanded" : "collapsed");
  };

  const onGrabPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    beginDrag(event.clientY);
  };

  const onGrabPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    moveDrag(event.clientY);
  };

  const onGrabPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.releasePointerCapture(event.pointerId);
    if (dragMoved.current) endDrag();
    else animateTo(snap === "expanded" ? "collapsed" : "expanded");
    dragging.current = false;
  };

  const onContentPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (snapRef.current !== "expanded") return;
    const scrollTop = scrollRef.current?.scrollTop ?? 0;
    if (scrollTop > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    beginDrag(event.clientY);
  };

  const onContentPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    moveDrag(event.clientY);
  };

  const onContentPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    endDrag();
  };

  const onContentClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (snapRef.current === "expanded") return;
    if (isInteractiveTarget(event.target)) return;
    animateTo("expanded");
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    let touchStartY = 0;

    const onWheel = (event: WheelEvent) => {
      if (snapRef.current !== "expanded") {
        event.preventDefault();
        animateTo("expanded");
        return;
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY ?? touchStartY;
      const deltaUp = touchStartY - y;

      if (snapRef.current !== "expanded") {
        event.preventDefault();
        if (deltaUp > SCROLL_UP_SLOP) animateTo("expanded");
        return;
      }

      const scrollTop = el.scrollTop;
      if (scrollTop <= 0 && y - touchStartY > SCROLL_UP_SLOP) {
        event.preventDefault();
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [animateTo]);

  return (
    <motion.div
      style={{ height: heightPx }}
      className={cn(
        pagePadX,
        "absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden bg-[#f5f5f7] text-foreground shadow-[0_-20px_60px_rgba(0,0,0,0.4)] will-change-[height]",
        expanded ? "rounded-t-[14px] pt-[max(0px,env(safe-area-inset-top))]" : "rounded-t-[32px]",
        className,
      )}
    >
      <div
        className="flex shrink-0 touch-none flex-col items-center pt-2 pb-1"
        onPointerDown={onGrabPointerDown}
        onPointerMove={onGrabPointerMove}
        onPointerUp={onGrabPointerUp}
        onPointerCancel={onGrabPointerUp}
      >
        <button
          type="button"
          className="flex w-full flex-col items-center gap-2 py-2"
          aria-label={expanded ? "Collapse schedule" : "Expand schedule to full screen"}
        >
          <span className="h-[5px] w-[36px] rounded-full bg-black/20" />
          <span className="text-[15px] font-medium tracking-tight">{title}</span>
        </button>
      </div>

      <div
        ref={scrollRef}
        onClick={onContentClick}
        className={cn(
          "content-scroll min-h-0 flex-1 overscroll-contain pt-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
          expanded ? "overflow-y-auto overflow-x-hidden" : "overflow-hidden",
        )}
        onPointerDown={onContentPointerDown}
        onPointerMove={onContentPointerMove}
        onPointerUp={onContentPointerUp}
        onPointerCancel={onContentPointerUp}
      >
        {children}
      </div>

      {expanded ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#f5f5f7] to-transparent"
          aria-hidden
        />
      ) : null}
    </motion.div>
  );
}