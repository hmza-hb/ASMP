"use client";

import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  firstVersionOfKind,
  orderVersions,
  versionKind,
  versionKindLabel,
  versionKindTone,
  type VersionKind,
} from "@/lib/timetable-versions";
import type { TimetableVersion } from "@/types/database";

const KINDS: VersionKind[] = ["draft", "published", "planned"];

export function VersionSwitcher({
  slug,
  versions,
  activeId,
}: {
  slug: string;
  versions: TimetableVersion[];
  activeId: string | null;
}) {
  const router = useRouter();
  const ordered = orderVersions(versions);
  const index = Math.max(0, ordered.findIndex((item) => item.id === activeId));
  const current = ordered[index] ?? null;
  const kind = current ? versionKind(current.status) : "published";
  const prev = ordered[index - 1] ?? null;
  const next = ordered[index + 1] ?? null;

  function go(id: string) {
    const params = new URLSearchParams(window.location.search);
    params.set("version", id);
    params.delete("generate");
    router.push(`/w/${slug}/timetable?${params.toString()}`);
  }

  function goKind(nextKind: VersionKind) {
    const match = firstVersionOfKind(ordered, nextKind);
    if (match) go(match.id);
  }

  if (ordered.length === 0) {
    return <StatusBadge tone="neutral">Empty</StatusBadge>;
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        size="icon-sm"
        variant="outline"
        disabled={!prev}
        aria-label="Previous timetable version"
        onClick={() => prev && go(prev.id)}
      >
        <ChevronLeftIcon />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          className="inline-flex items-center gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          aria-label="Choose timetable version"
        >
          <StatusBadge tone={versionKindTone(kind)}>{versionKindLabel(kind)}</StatusBadge>
          <ChevronDownIcon className="size-3.5 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-56">
          <DropdownMenuLabel>Version type</DropdownMenuLabel>
          {KINDS.map((item) => {
            const match = firstVersionOfKind(ordered, item);
            return (
              <DropdownMenuItem
                key={item}
                disabled={!match}
                onClick={() => match && goKind(item)}
              >
                {versionKindLabel(item)}
                {!match ? (
                  <span className="ml-auto text-[11px] text-muted-foreground">None</span>
                ) : current && match.id === current.id ? (
                  <span className="ml-auto text-[11px] text-muted-foreground">Current</span>
                ) : null}
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuSeparator />
          <DropdownMenuLabel>All versions</DropdownMenuLabel>
          {ordered.map((item) => (
            <DropdownMenuItem key={item.id} onClick={() => go(item.id)}>
              <span className="min-w-0 truncate">{item.label || versionKindLabel(versionKind(item.status))}</span>
              <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
                {versionKindLabel(versionKind(item.status))}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        type="button"
        size="icon-sm"
        variant="outline"
        disabled={!next}
        aria-label="Next timetable version"
        onClick={() => next && go(next.id)}
      >
        <ChevronRightIcon />
      </Button>
    </div>
  );
}
