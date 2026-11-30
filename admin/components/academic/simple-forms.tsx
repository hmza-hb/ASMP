"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  deleteClassroomAction,
  deleteSectionAction,
  deleteSemesterAction,
  saveClassroomAction,
  saveSectionAction,
  saveSemesterAction,
} from "@/app/actions/academic";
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
import { ROOM_TYPES, SEMESTER_TYPES } from "@/lib/data/catalogs";
import type {
  AcademicTerm,
  Classroom,
  Program,
  Section,
  Semester,
} from "@/types/database";

export function SemestersView({
  workspaceId,
  academicYearId,
  slug,
  semesters,
  programs,
  terms,
}: {
  workspaceId: string;
  academicYearId: string;
  slug: string;
  semesters: Array<Semester & { program: Program }>;
  programs: Program[];
  terms: AcademicTerm[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    number: semesters.length + 1,
    name: `Semester ${semesters.length + 1}`,
    programId: programs[0]?.id ?? "",
    academicTermId: terms[0]?.id ?? "",
    semesterType: "regular" as const,
  });

  return (
    <div>
      <PageHeader
        title="Semesters"
        description="Academic structure for this workspace. Counts are not hardcoded."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            Add Semester
          </Button>
        }
      />
      <EntityTable
        rows={semesters}
        search={(row, query) => row.name.toLowerCase().includes(query)}
        onRowClick={(row) => router.push(`/w/${slug}/semesters/${row.id}`)}
        empty={
          <EmptyState
            title="No semesters yet."
            description="Create the semesters this department needs to teach this year."
            actionLabel="Add Semester"
            onAction={() => setOpen(true)}
          />
        }
        columns={[
          { header: "Name", cell: (row) => row.name },
          { header: "Number", cell: (row) => row.number },
          { header: "Program", cell: (row) => row.program.code },
          {
            header: "Type",
            cell: (row) => (
              <StatusBadge tone={row.semester_type === "summer" ? "warning" : "neutral"}>
                {row.semester_type === "summer" ? "Summer" : "Regular"}
              </StatusBadge>
            ),
          },
        ]}
      />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Add semester</SheetTitle>
          </SheetHeader>
          <form
            className="grid gap-3 px-4"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                const result = await saveSemesterAction(workspaceId, academicYearId, slug, form);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Semester created.");
                setOpen(false);
                router.refresh();
              });
            }}
          >
            <Field label="Name">
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Number">
              <Input
                type="number"
                value={form.number}
                onChange={(event) => setForm({ ...form, number: Number(event.target.value) })}
              />
            </Field>
            <Field label="Program">
              <Select value={form.programId} onValueChange={(value) => setForm({ ...form, programId: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {programs.map((program) => (
                    <SelectItem key={program.id} value={program.id}>
                      {program.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Semester type">
              <Select
                value={form.semesterType}
                onValueChange={(value) =>
                  setForm({ ...form, semesterType: value as typeof form.semesterType })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEMESTER_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <SheetFooter>
              <Button type="submit" loading={pending}>
                {pending ? "Saving..." : "Save semester"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function SectionsView({
  workspaceId,
  slug,
  sections,
  semesters,
  programs,
  openCreate = false,
}: {
  workspaceId: string;
  slug: string;
  sections: Array<Section & { semester: Semester; program: Program }>;
  semesters: Semester[];
  programs: Program[];
  openCreate?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(openCreate);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    name: "",
    semesterId: semesters[0]?.id ?? "",
    programId: programs[0]?.id ?? "",
    capacity: 40,
    studentCount: "",
  });

  return (
    <div>
      <PageHeader
        title="Sections"
        description="Section capacity is used during classroom allocation."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            Add Section
          </Button>
        }
      />
      <EntityTable
        rows={sections}
        search={(row, query) => row.name.toLowerCase().includes(query)}
        onRowClick={(row) => router.push(`/w/${slug}/sections/${row.id}`)}
        empty={
          <EmptyState
            title="No sections yet."
            description="Create sections such as BSCS-1A before generating a timetable."
            actionLabel="Add Section"
            onAction={() => setOpen(true)}
          />
        }
        columns={[
          { header: "Name", cell: (row) => row.name },
          { header: "Semester", cell: (row) => row.semester.name },
          { header: "Program", cell: (row) => row.program.code },
          { header: "Capacity", cell: (row) => row.capacity },
          { header: "Students", cell: (row) => row.student_count ?? "-" },
        ]}
      />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Add section</SheetTitle>
          </SheetHeader>
          <form
            className="grid gap-3 px-4"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                const result = await saveSectionAction(workspaceId, slug, form);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Section created.");
                setOpen(false);
                router.refresh();
              });
            }}
          >
            <Field label="Section name" hint="Example: BSCS-1A">
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Semester">
              <Select value={form.semesterId} onValueChange={(value) => setForm({ ...form, semesterId: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {semesters.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Program">
              <Select value={form.programId} onValueChange={(value) => setForm({ ...form, programId: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {programs.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Capacity">
                <Input
                  type="number"
                  value={form.capacity}
                  onChange={(event) => setForm({ ...form, capacity: Number(event.target.value) })}
                />
              </Field>
              <Field label="Student count">
                <Input
                  value={form.studentCount}
                  onChange={(event) => setForm({ ...form, studentCount: event.target.value })}
                />
              </Field>
            </div>
            <SheetFooter>
              <Button type="submit" loading={pending}>
                {pending ? "Saving..." : "Save section"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function ClassroomsView({
  institutionId,
  slug,
  classrooms,
  openCreate = false,
}: {
  institutionId: string;
  slug: string;
  classrooms: Classroom[];
  openCreate?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(openCreate);
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState("all");
  const [minCapacity, setMinCapacity] = useState("");
  const filtered = classrooms.filter((item) => {
    if (type !== "all" && item.room_type !== type) return false;
    if (minCapacity && item.capacity < Number(minCapacity)) return false;
    return true;
  });
  const [form, setForm] = useState({
    name: "",
    building: "Academic Block A",
    floor: "1",
    capacity: 40,
    roomType: "standard_classroom",
    equipment: "projector, whiteboard",
    availabilityStatus: "available",
  });

  return (
    <div>
      <PageHeader
        title="Classrooms"
        description="University-wide rooms. Conflicts are checked across every workspace."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            Add Classroom
          </Button>
        }
      />
      <EntityTable
        rows={filtered}
        search={(row, query) =>
          row.name.toLowerCase().includes(query) || row.building.toLowerCase().includes(query)
        }
        onRowClick={(row) => router.push(`/w/${slug}/classrooms/${row.id}`)}
        toolbar={
          <div className="flex gap-2">
            <Input
              className="w-28"
              placeholder="Min seats"
              value={minCapacity}
              onChange={(event) => setMinCapacity(event.target.value)}
            />
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-44" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {ROOM_TYPES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
        empty={
          <EmptyState
            title="No classrooms yet."
            description="Add shared university rooms so schedules can allocate space."
            actionLabel="Add Classroom"
            onAction={() => setOpen(true)}
          />
        }
        columns={[
          { header: "Room", cell: (row) => row.name },
          { header: "Building", cell: (row) => `${row.building} · ${row.floor}` },
          { header: "Type", cell: (row) => row.room_type.replaceAll("_", " ") },
          { header: "Capacity", cell: (row) => row.capacity },
          {
            header: "Status",
            cell: (row) => (
              <StatusBadge tone={row.availability_status === "available" ? "success" : "warning"}>
                {row.availability_status}
              </StatusBadge>
            ),
          },
        ]}
      />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Add classroom</SheetTitle>
          </SheetHeader>
          <form
            className="grid gap-3 px-4"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                const result = await saveClassroomAction(institutionId, slug, form);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Classroom created.");
                setOpen(false);
                router.refresh();
              });
            }}
          >
            <Field label="Name / number">
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Building">
                <Input value={form.building} onChange={(event) => setForm({ ...form, building: event.target.value })} />
              </Field>
              <Field label="Floor">
                <Input value={form.floor} onChange={(event) => setForm({ ...form, floor: event.target.value })} />
              </Field>
            </div>
            <Field label="Capacity">
              <Input
                type="number"
                value={form.capacity}
                onChange={(event) => setForm({ ...form, capacity: Number(event.target.value) })}
              />
            </Field>
            <Field label="Room type">
              <Select value={form.roomType} onValueChange={(value) => setForm({ ...form, roomType: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROOM_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Equipment" hint="Comma-separated.">
              <Input value={form.equipment} onChange={(event) => setForm({ ...form, equipment: event.target.value })} />
            </Field>
            <SheetFooter>
              <Button type="submit" loading={pending}>
                {pending ? "Saving..." : "Save classroom"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function ResourceDelete({
  kind,
  id,
  slug,
  href,
}: {
  kind: "semester" | "section" | "classroom";
  id: string;
  slug: string;
  href: string;
}) {
  const router = useRouter();
  return (
    <ConfirmButton
      title={`Delete ${kind}`}
      description="This record will be hidden from future scheduling."
      onConfirm={async () => {
        const result =
          kind === "semester"
            ? await deleteSemesterAction(id, slug)
            : kind === "section"
              ? await deleteSectionAction(id, slug)
              : await deleteClassroomAction(id, slug);
        if (!result.ok) return toast.error(result.error);
        toast.success("Deleted.");
        router.push(href);
        router.refresh();
      }}
    >
      Delete
    </ConfirmButton>
  );
}
