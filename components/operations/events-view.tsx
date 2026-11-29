"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteEventAction, saveEventAction } from "@/app/actions/operations";
import { ConfirmButton } from "@/components/app/confirm-button";
import { EmptyState } from "@/components/app/empty-state";
import { EntityTable } from "@/components/app/entity-table";
import { Field } from "@/components/app/field";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EVENT_TYPES } from "@/lib/data/catalogs";
import { formatDateTime } from "@/lib/format";
import type { Classroom, EventRecord } from "@/types/database";

export function EventsView({
  slug,
  workspaceId,
  institutionId,
  events,
  classrooms,
}: {
  slug: string;
  workspaceId: string;
  institutionId: string;
  events: EventRecord[];
  classrooms: Classroom[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [view, setView] = useState<"list" | "calendar">("list");
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventType: "department_event",
    startsAt: "",
    endsAt: "",
    venue: "",
    classroomId: "",
    reservesClassroom: false,
    organizer: "",
    visibility: "department",
    registrationUrl: "",
  });

  const grouped = useMemo(() => {
    const map = new Map<string, EventRecord[]>();
    for (const event of events) {
      const key = event.starts_at.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [events]);

  return (
    <div>
      <PageHeader
        title="Events"
        description="Department calendar. Events that reserve a room participate in conflict detection."
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant={view === "list" ? "default" : "outline"} onClick={() => setView("list")}>
              List
            </Button>
            <Button
              size="sm"
              variant={view === "calendar" ? "default" : "outline"}
              onClick={() => setView("calendar")}
            >
              Calendar
            </Button>
            <Button size="sm" onClick={() => setOpen(true)}>
              Add Event
            </Button>
          </div>
        }
      />
      {events.length === 0 ? (
        <EmptyState
          title="No events yet."
          description="Add seminars, examinations and holidays to the department calendar."
          actionLabel="Add Event"
          onAction={() => setOpen(true)}
        />
      ) : view === "list" ? (
        <EntityTable
          rows={events}
          search={(row, query) => row.title.toLowerCase().includes(query)}
          empty={<EmptyState title="No events yet." description="Add an event to the calendar." />}
          columns={[
            { header: "Title", cell: (row) => row.title },
            {
              header: "Type",
              cell: (row) => <StatusBadge>{row.event_type.replaceAll("_", " ")}</StatusBadge>,
            },
            { header: "Starts", cell: (row) => formatDateTime(row.starts_at) },
            { header: "Venue", cell: (row) => row.venue ?? row.classroom_id ?? "-" },
            {
              header: "",
              className: "text-right",
              cell: (row) => (
                <ConfirmButton
                  title="Delete event"
                  description="This event will be removed from the calendar."
                  size="xs"
                  onConfirm={async () => {
                    const result = await deleteEventAction(slug, row.id);
                    if (!result.ok) return toast.error(result.error);
                    toast.success("Event deleted.");
                    router.refresh();
                  }}
                >
                  Delete
                </ConfirmButton>
              ),
            },
          ]}
        />
      ) : (
        <div className="divide-y divide-border">
          {grouped.map(([date, items]) => (
            <section key={date} className="px-6 py-4">
              <h2 className="text-[13px] font-medium">{date}</h2>
              <ul className="mt-2 grid gap-2">
                {items.map((event) => (
                  <li key={event.id} className="rounded-md border border-border px-3 py-2">
                    <p className="text-[13px] font-medium">{event.title}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {formatDateTime(event.starts_at)} · {event.event_type.replaceAll("_", " ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Add event</SheetTitle>
          </SheetHeader>
          <form
            className="grid gap-3 px-4 pb-6"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                const result = await saveEventAction(slug, workspaceId, institutionId, form);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Event created.");
                setOpen(false);
                router.refresh();
              });
            }}
          >
            <Field label="Title">
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </Field>
            <Field label="Type">
              <Select value={form.eventType} onValueChange={(value) => setForm({ ...form, eventType: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts">
                <Input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(event) => setForm({ ...form, startsAt: event.target.value })}
                />
              </Field>
              <Field label="Ends">
                <Input
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(event) => setForm({ ...form, endsAt: event.target.value })}
                />
              </Field>
            </div>
            <Field label="Venue">
              <Input value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} />
            </Field>
            <Field label="Classroom">
              <Select
                value={form.classroomId || "none"}
                onValueChange={(value) => setForm({ ...form, classroomId: value === "none" ? "" : value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No room reservation</SelectItem>
                  {classrooms.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <p className="text-[13px]">Reserve classroom</p>
              <Switch
                checked={form.reservesClassroom}
                onCheckedChange={(value) => setForm({ ...form, reservesClassroom: value })}
              />
            </div>
            <Field label="Organizer">
              <Input
                value={form.organizer}
                onChange={(event) => setForm({ ...form, organizer: event.target.value })}
              />
            </Field>
            <Field label="Visibility">
              <Select value={form.visibility} onValueChange={(value) => setForm({ ...form, visibility: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="department">Department</SelectItem>
                  <SelectItem value="university">University-wide</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Registration URL">
              <Input
                value={form.registrationUrl}
                onChange={(event) => setForm({ ...form, registrationUrl: event.target.value })}
              />
            </Field>
            <Field label="Description">
              <Textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </Field>
            <SheetFooter>
              <Button type="submit" loading={pending}>
                {pending ? "Saving..." : "Save event"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
