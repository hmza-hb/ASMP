"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteCourseAction, saveCourseAction, saveOfferingAction } from "@/app/actions/academic";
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
import { Textarea } from "@/components/ui/textarea";
import { COURSE_TYPES, ROOM_TYPES } from "@/lib/data/catalogs";
import type { Course, Semester, Teacher } from "@/types/database";

export function CoursesView({
  workspaceId,
  departmentId,
  slug,
  courses,
  semesters,
  links,
  openCreate = false,
}: {
  workspaceId: string;
  departmentId: string;
  slug: string;
  courses: Course[];
  semesters: Semester[];
  links: Record<string, string[]>;
  openCreate?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(openCreate);
  const [type, setType] = useState("all");
  const [semesterId, setSemesterId] = useState("all");
  const rows = useMemo(
    () =>
      courses.filter((course) => {
        if (type !== "all" && course.course_type !== type) return false;
        if (semesterId !== "all" && !(links[course.id] ?? []).includes(semesterId)) return false;
        return true;
      }),
    [courses, links, semesterId, type],
  );

  return (
    <div>
      <PageHeader
        title="Courses"
        description="Create once and associate a course with multiple semesters."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            Add Course
          </Button>
        }
      />
      <EntityTable
        rows={rows}
        searchPlaceholder="Search courses"
        search={(row, query) =>
          row.code.toLowerCase().includes(query) || row.title.toLowerCase().includes(query)
        }
        onRowClick={(row) => router.push(`/w/${slug}/courses/${row.id}`)}
        toolbar={
          <div className="flex gap-2">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-36" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {COURSE_TYPES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={semesterId} onValueChange={setSemesterId}>
              <SelectTrigger className="w-40" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All semesters</SelectItem>
                {semesters.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
        empty={
          <EmptyState
            title="No courses yet."
            description="Add the department catalog, then assign courses to sections."
            actionLabel="Add Course"
            onAction={() => setOpen(true)}
          />
        }
        columns={[
          { header: "Code", cell: (row) => row.code },
          { header: "Title", cell: (row) => row.title },
          {
            header: "Type",
            cell: (row) => <StatusBadge tone="brand">{row.course_type}</StatusBadge>,
          },
          { header: "Credits", cell: (row) => row.credit_hours },
          { header: "Weekly", cell: (row) => row.weekly_sessions },
        ]}
      />
      <CourseSheet
        open={open}
        onOpenChange={setOpen}
        semesters={semesters}
        onSubmit={async (input) => {
          const result = await saveCourseAction(workspaceId, departmentId, slug, input);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Course created.");
          setOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}

export function CourseSheet({
  open,
  onOpenChange,
  course,
  selectedSemesterIds = [],
  semesters,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course?: Course | null;
  selectedSemesterIds?: string[];
  semesters: Semester[];
  onSubmit: (input: Record<string, unknown>) => Promise<unknown>;
}) {
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    code: course?.code ?? "",
    title: course?.title ?? "",
    creditHours: course?.credit_hours ?? 3,
    courseType: course?.course_type ?? "theory",
    description: course?.description ?? "",
    defaultDurationMinutes: course?.default_duration_minutes ?? 90,
    weeklySessions: course?.weekly_sessions ?? 2,
    requiredRoomType: course?.required_room_type ?? "",
    semesterIds: selectedSemesterIds,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{course ? "Edit course" : "Add course"}</SheetTitle>
        </SheetHeader>
        <form
          className="grid gap-3 px-4 pb-6"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () => {
              await onSubmit(form);
            });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Code">
              <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} required />
            </Field>
            <Field label="Credits">
              <Input
                type="number"
                step="0.5"
                value={form.creditHours}
                onChange={(event) => setForm({ ...form, creditHours: Number(event.target.value) })}
              />
            </Field>
          </div>
          <Field label="Title">
            <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
          </Field>
          <Field label="Type">
            <Select value={form.courseType} onValueChange={(value) => setForm({ ...form, courseType: value as Course["course_type"] })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COURSE_TYPES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Required room type">
            <Select
              value={form.requiredRoomType || "none"}
              onValueChange={(value) => setForm({ ...form, requiredRoomType: value === "none" ? "" : value })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Derived from course type</SelectItem>
                {ROOM_TYPES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Duration (min)">
              <Input
                type="number"
                value={form.defaultDurationMinutes}
                onChange={(event) => setForm({ ...form, defaultDurationMinutes: Number(event.target.value) })}
              />
            </Field>
            <Field label="Weekly sessions">
              <Input
                type="number"
                value={form.weeklySessions}
                onChange={(event) => setForm({ ...form, weeklySessions: Number(event.target.value) })}
              />
            </Field>
          </div>
          <Field label="Semesters" hint="Associate this course with one or more semesters.">
            <div className="grid gap-1.5 rounded-md border border-border p-2">
              {semesters.map((semester) => {
                const checked = form.semesterIds.includes(semester.id);
                return (
                  <label key={semester.id} className="flex items-center gap-2 text-[13px]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        setForm({
                          ...form,
                          semesterIds: event.target.checked
                            ? [...form.semesterIds, semester.id]
                            : form.semesterIds.filter((id) => id !== semester.id),
                        });
                      }}
                    />
                    {semester.name}
                  </label>
                );
              })}
            </div>
          </Field>
          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </Field>
          <SheetFooter>
            <Button type="submit" loading={pending}>
              {pending ? "Saving..." : "Save course"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function CourseDelete({ id, slug }: { id: string; slug: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      title="Delete course"
      description="The course will be hidden from new scheduling. Existing timetable versions are preserved."
      onConfirm={async () => {
        const result = await deleteCourseAction(id, slug);
        if (!result.ok) return toast.error(result.error);
        toast.success("Course deleted.");
        router.push(`/w/${slug}/courses`);
        router.refresh();
      }}
    >
      Delete
    </ConfirmButton>
  );
}

export function OfferingForm({
  workspaceId,
  slug,
  courseId,
  semesterId,
  sections,
  teachers,
  weeklySessions,
  durationMinutes,
}: {
  workspaceId: string;
  slug: string;
  courseId: string;
  semesterId: string;
  sections: Array<{ id: string; name: string }>;
  teachers: Teacher[];
  weeklySessions: number;
  durationMinutes: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [sectionId, setSectionId] = useState(sections[0]?.id ?? "");
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? "");

  if (sections.length === 0) {
    return <p className="text-[13px] text-muted-foreground">Create a section in this semester first.</p>;
  }

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await saveOfferingAction(workspaceId, slug, {
            courseId,
            semesterId,
            sectionId,
            teacherId,
            weeklySessions,
            durationMinutes,
          });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Course assigned to section.");
          router.refresh();
        });
      }}
    >
      <Field label="Section">
        <Select value={sectionId} onValueChange={setSectionId}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sections.map((section) => (
              <SelectItem key={section.id} value={section.id}>
                {section.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Teacher">
        <Select value={teacherId} onValueChange={setTeacherId}>
          <SelectTrigger className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {teachers.map((teacher) => (
              <SelectItem key={teacher.id} value={teacher.id}>
                {teacher.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Button type="submit" size="sm" loading={pending}>
        {pending ? "Assigning..." : "Assign"}
      </Button>
    </form>
  );
}

