"use client";

import { Minus, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CAMPUS_FLOORS,
  floorById,
  matchMapLocation,
  searchMapRooms,
  type FloorId,
  type MapRoom,
} from "@/lib/campus-floors";
import { cn } from "@/lib/utils";

const ZOOM_MIN = 1;
const ZOOM_MAX = 2.6;
const ZOOM_STEP = 0.8;

export type NextClassPin = {
  kind: "now" | "next";
  course: string;
  room: string;
  time: string;
};

export function CampusMap({
  queryRoom,
  queryBuilding,
  queryFloor,
  nextClass,
}: {
  queryRoom?: string | null;
  queryBuilding?: string | null;
  queryFloor?: string | null;
  nextClass?: NextClassPin | null;
}) {
  const matched = useMemo(
    () => matchMapLocation({ name: queryRoom, building: queryBuilding, floor: queryFloor }),
    [queryRoom, queryBuilding, queryFloor],
  );

  const [floorId, setFloorId] = useState<FloorId>(matched?.floorId ?? "ground");
  const [activeRoomId, setActiveRoomId] = useState<string | null>(matched?.roomId ?? null);
  const [zoom, setZoom] = useState(1);
  const [query, setQuery] = useState("");

  const floor = floorById(floorId);
  const hits = useMemo(() => searchMapRooms(query), [query]);
  const active = floor.rooms.find((room) => room.id === activeRoomId) ?? null;

  function goTo(nextFloor: FloorId, roomId: string | null) {
    setFloorId(nextFloor);
    setActiveRoomId(roomId);
    setQuery("");
  }

  function bumpZoom(delta: number) {
    setZoom((value) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round((value + delta) * 10) / 10)));
  }

  return (
    <div className="space-y-3">
      {nextClass ? (
        <button
          type="button"
          onClick={() => matched && goTo(matched.floorId, matched.roomId)}
          className="flex w-full min-h-[var(--space-touch)] items-center justify-between gap-3 rounded-[22px] bg-[#141416] px-4 py-3 text-left text-white"
        >
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-white/50">
              {nextClass.kind === "now" ? "In class now" : "Next class"}
            </p>
            <p className="truncate text-[16px] font-semibold">{nextClass.course}</p>
            <p className="truncate text-[13px] text-white/60">
              {nextClass.room}
              {matched ? ` · ${floorById(matched.floorId).title}` : ""}
            </p>
          </div>
          <span className="shrink-0 text-[13px] font-medium tabular-nums text-white/70">{nextClass.time}</span>
        </button>
      ) : null}

      <label className="flex min-h-[var(--space-touch)] items-center gap-2 rounded-full bg-white px-4 ring-1 ring-black/[0.06]">
        <Search className="size-4 shrink-0 text-muted" strokeWidth={2} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a room: 29, CS Lab, cafe..."
          className="min-w-0 flex-1 bg-transparent py-2.5 text-[16px] outline-none placeholder:text-muted"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </label>

      {query.trim() && hits.length > 0 ? (
        <ul className="overflow-hidden rounded-[22px] bg-white ring-1 ring-black/[0.05]">
          {hits.map((hit) => (
            <li key={hit.room.id}>
              <button
                type="button"
                onClick={() => goTo(hit.floor.id, hit.room.id)}
                className="flex min-h-[var(--space-touch)] w-full items-center justify-between gap-3 px-4 py-2 text-left active:bg-fill"
              >
                <span className="text-[15px] font-medium">{hit.room.label}</span>
                <span className="text-[13px] text-muted">{hit.floor.title}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {query.trim() && hits.length === 0 ? (
        <p className="px-1 text-[14px] text-muted">No room matches that search.</p>
      ) : null}

      <div
        data-no-tab-swipe
        className="-mx-[max(var(--space-page-x),env(safe-area-inset-left))] overflow-x-auto px-[max(var(--space-page-x),env(safe-area-inset-left))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex w-max gap-1.5 pr-4">
          {CAMPUS_FLOORS.map((item) => {
            const on = item.id === floorId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setFloorId(item.id);
                  if (matched?.floorId !== item.id) setActiveRoomId(null);
                  else setActiveRoomId(matched.roomId);
                }}
                className={cn(
                  "flex min-h-[40px] min-w-[46px] items-center justify-center rounded-full px-3.5 text-[14px] font-semibold",
                  on ? "bg-[#141416] text-white" : "bg-white text-muted ring-1 ring-black/[0.05]",
                )}
              >
                {item.chip}
              </button>
            );
          })}
        </div>
      </div>

      <FloorCanvas
        floorId={floor.id}
        src={floor.src}
        title={floor.title}
        rooms={floor.rooms}
        activeRoomId={activeRoomId}
        zoom={zoom}
        onZoom={setZoom}
        onSelectRoom={setActiveRoomId}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[17px] font-semibold tracking-tight">{floor.title}</p>
          <p className="text-[13px] text-muted">{active ? roomMeta(active) : floor.blurb}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => bumpZoom(-ZOOM_STEP)}
            disabled={zoom <= ZOOM_MIN}
            className="grid size-10 place-items-center rounded-full bg-white text-foreground ring-1 ring-black/[0.06] disabled:opacity-30"
            aria-label="Zoom out"
          >
            <Minus className="size-4" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={() => bumpZoom(ZOOM_STEP)}
            disabled={zoom >= ZOOM_MAX}
            className="grid size-10 place-items-center rounded-full bg-white text-foreground ring-1 ring-black/[0.06] disabled:opacity-30"
            aria-label="Zoom in"
          >
            <Plus className="size-4" strokeWidth={2.2} />
          </button>
        </div>
      </div>

      <ul className="overflow-hidden rounded-[22px] bg-white ring-1 ring-black/[0.05]">
        {floor.rooms
          .filter((item) => item.kind !== "amenity")
          .map((item) => {
            const on = item.id === activeRoomId;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setActiveRoomId(item.id)}
                  className={cn(
                    "flex min-h-[var(--space-touch)] w-full items-center justify-between gap-3 px-4 py-2 text-left",
                    on ? "bg-blue/10" : "active:bg-fill",
                  )}
                >
                  <span className={cn("text-[15px] font-medium", on && "text-blue")}>{item.label}</span>
                  <span className="text-[13px] text-muted">
                    {item.kind === "lab" ? "Lab" : item.kind === "office" ? "Office" : "Room"}
                    {item.capacity ? ` · ${item.capacity}` : ""}
                  </span>
                </button>
              </li>
            );
          })}
      </ul>
    </div>
  );
}

function roomMeta(room: MapRoom) {
  const bits = [room.label];
  if (room.kind === "lab") bits.push("Lab");
  if (room.capacity) bits.push(`${room.capacity} seats`);
  return bits.join(" · ");
}

function FloorCanvas({
  floorId,
  src,
  title,
  rooms,
  activeRoomId,
  zoom,
  onZoom,
  onSelectRoom,
}: {
  floorId: FloorId;
  src: string;
  title: string;
  rooms: MapRoom[];
  activeRoomId: string | null;
  zoom: number;
  onZoom: (value: number) => void;
  onSelectRoom: (id: string) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const lastTap = useRef(0);

  useEffect(() => {
    const node = scrollerRef.current?.querySelector<HTMLElement>("[data-active-room]");
    node?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
  }, [floorId, activeRoomId]);

  return (
    <div
      ref={scrollerRef}
      data-no-tab-swipe
      className="max-h-[min(52dvh,420px)] overflow-auto overscroll-contain rounded-[22px] bg-white ring-1 ring-black/[0.05]"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("[data-room-id]")) return;
        const now = Date.now();
        if (now - lastTap.current < 280) onZoom(zoom > 1 ? 1 : 1.8);
        lastTap.current = now;
      }}
    >
      <div className="relative" style={{ width: `${zoom * 100}%` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`${title} plan`} draggable={false} className="block h-auto w-full select-none" />
        {rooms.map((room) => {
          const on = room.id === activeRoomId;
          return (
            <button
              key={room.id}
              type="button"
              data-room-id={room.id}
              data-active-room={on ? "" : undefined}
              aria-label={room.label}
              onClick={(event) => {
                event.stopPropagation();
                onSelectRoom(room.id);
              }}
              className={cn(
                "absolute rounded-[4px]",
                on ? "map-room-active bg-blue/25 ring-2 ring-blue" : "bg-transparent",
              )}
              style={{
                left: `${room.box.x}%`,
                top: `${room.box.y}%`,
                width: `${room.box.w}%`,
                height: `${room.box.h}%`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
