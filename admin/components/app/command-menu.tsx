"use client";

import {
  BookOpenIcon,
  Building2Icon,
  CalendarRangeIcon,
  PlusIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { searchAction } from "@/app/actions/operations";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import type { SearchHit } from "@/lib/db/search";

export function CommandMenu({ slug }: { slug: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [pending, startTransition] = useTransition();
  const base = `/w/${slug}`;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    startTransition(async () => {
      const result = await searchAction(slug, query);
      if (result.ok) setHits(result.data);
    });
  }, [open, query, slug]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} className="sm:max-w-lg">
      <CommandInput
        placeholder="Search or jump to..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>{pending ? "Searching..." : "No matching records."}</CommandEmpty>
        <CommandGroup heading="Navigate">
          <CommandItem onSelect={() => go(base)}>Overview</CommandItem>
          <CommandItem onSelect={() => go(`${base}/timetable`)}>
            <CalendarRangeIcon /> Open timetable
          </CommandItem>
          <CommandItem onSelect={() => go(`${base}/timetable?generate=1`)}>
            <SparklesIcon /> Generate timetable
          </CommandItem>
          <CommandItem onSelect={() => go(`${base}/teachers`)}>Teachers</CommandItem>
          <CommandItem onSelect={() => go(`${base}/courses`)}>Courses</CommandItem>
          <CommandItem onSelect={() => go(`${base}/classrooms`)}>Classrooms</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Create">
          <CommandItem onSelect={() => go(`${base}/teachers?new=1`)}>
            <PlusIcon />
            <UsersIcon /> Add teacher
          </CommandItem>
          <CommandItem onSelect={() => go(`${base}/courses?new=1`)}>
            <PlusIcon />
            <BookOpenIcon /> Add course
          </CommandItem>
          <CommandItem onSelect={() => go(`${base}/classrooms?new=1`)}>
            <PlusIcon />
            <Building2Icon /> Add classroom
          </CommandItem>
        </CommandGroup>
        {hits.length > 0 ? (
          <CommandGroup heading="Records">
            {hits.map((hit) => (
              <CommandItem key={`${hit.type}-${hit.id}`} onSelect={() => go(hit.href)}>
                <span className="truncate">{hit.title}</span>
                <span className="ml-auto text-xs text-muted-foreground">{hit.type}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </CommandDialog>
  );
}
