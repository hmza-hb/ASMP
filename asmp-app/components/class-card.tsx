import { MapPin } from "lucide-react";
import { formatSlotTime12h } from "@/lib/format";
import type { ClassView } from "@/lib/db/timetable";
import { cn } from "@/lib/utils";

const TONES = [
  { bg: "bg-[#E8F1FF]", text: "text-[#0B57D0]", chip: "bg-[#007AFF]" },
  { bg: "bg-[#E7F8EE]", text: "text-[#0E7A3D]", chip: "bg-[#34C759]" },
  { bg: "bg-[#FFF3E0]", text: "text-[#9A5B00]", chip: "bg-[#FF9F0A]" },
  { bg: "bg-[#F3E8FF]", text: "text-[#6B21A8]", chip: "bg-[#AF52DE]" },
  { bg: "bg-[#E5F7FB]", text: "text-[#0F6E82]", chip: "bg-[#30B0C7]" },
];

export function classTone(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash + char.charCodeAt(0)) % TONES.length;
  return TONES[hash] ?? TONES[0];
}

export function ClassCard({
  item,
  compact,
  variant = "card",
}: {
  item: ClassView;
  compact?: boolean;
  variant?: "card" | "row";
}) {
  const tone = classTone(item.course_id || item.id);

  if (variant === "row") {
    return (
      <article className="flex items-center gap-3 rounded-2xl bg-white px-3 py-3.5 ring-1 ring-black/[0.05]">
        <span className={cn("size-10 shrink-0 rounded-full", tone.chip)} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold">{item.course?.title ?? "Class"}</p>
          <p className="mt-0.5 truncate text-[13px] text-muted">
            {item.course?.code}
            {item.classroom?.name ? ` · ${item.classroom.name}` : ""}
          </p>
        </div>
        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-foreground">
          {formatSlotTime12h(item.start_time)}
        </span>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-[22px] p-4",
        tone.bg,
        compact ? "p-3.5" : "p-4",
      )}
    >
      <div className={cn("absolute left-0 top-0 h-full w-1.5", tone.chip)} />
      <div className="flex items-start justify-between gap-3 pl-2">
        <div className="min-w-0">
          <p className={cn("text-[13px] font-semibold", tone.text)}>
            {formatSlotTime12h(item.start_time)} to {formatSlotTime12h(item.end_time)}
          </p>
          <h3 className="mt-1 truncate text-[17px] font-semibold tracking-tight text-foreground">
            {item.course?.title ?? "Class"}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted">
            {item.course?.code}
            {item.teacher?.full_name ? ` · ${item.teacher.full_name}` : ""}
          </p>
          {item.classroom ? (
            <p className="mt-2 flex items-center gap-1 text-[13px] text-foreground/70">
              <MapPin className="size-3.5" />
              {item.classroom.name}
              {item.classroom.building ? ` · ${item.classroom.building}` : ""}
            </p>
          ) : null}
        </div>
        {item.section?.name ? (
          <span className="shrink-0 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-medium">
            {item.section.name}
          </span>
        ) : null}
      </div>
    </article>
  );
}
