"use client";

import {
  AlertTriangleIcon,
  BellIcon,
  Building2Icon,
  ListXIcon,
  PrinterIcon,
  Settings2Icon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  deleteScheduledClassAction,
  generateTimetableAction,
  publishTimetableAction,
  saveScheduledClassAction,
  moveScheduledClassAction,
} from "@/app/actions/timetable";
import { ConfirmButton } from "@/components/app/confirm-button";
import { EmptyState } from "@/components/app/empty-state";
import { Field } from "@/components/app/field";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VersionSwitcher } from "@/components/timetable/version-switcher";
import { DAY_NAMES } from "@/lib/data/catalogs";
import { formatDay, formatRange, formatSlotRange12h, hhmm } from "@/lib/format";
import { versionKind } from "@/lib/timetable-versions";
import { generateGridPeriods, generateTimeSlots, type TimeSlot } from "@/lib/scheduling/slots";
import {
  TimetableGrid,
  type SlotTarget,
} from "@/components/timetable/timetable-grid";
import type {
  Classroom,
  Course,
  CourseOfferingView,
  ScheduledClassView,
  Section,
  Semester,
  Teacher,
  TimetableVersion,
  WorkspaceSettings,
} from "@/types/database";

type ViewMode = "weekly" | "daily" | "semester" | "section" | "teacher" | "classroom";

type GridPartition = {
  id: string;
  title?: string;
  subtitle?: string;
  compactMeta?: "teacher" | "room" | "section";
  classes: ScheduledClassView[];
};

export function TimetableBoard({
  slug,
  settings,
  draft,
  published,
  classes,
  offerings,
  teachers,
  sections,
  classrooms,
  semesters,
  courses,
  openGenerate = false,
  initialFilters,
  displaySource = "empty",
  versions = [],
  activeVersion = null,
}: {
  slug: string;
  settings: WorkspaceSettings;
  draft: TimetableVersion | null;
  published: TimetableVersion | null;
  versions?: TimetableVersion[];
  activeVersion?: TimetableVersion | null;
  classes: ScheduledClassView[];
  displaySource?: "draft" | "published" | "planned" | "empty";
  offerings: CourseOfferingView[];
  teachers: Teacher[];
  sections: Section[];
  classrooms: Classroom[];
  semesters: Semester[];
  courses: Course[];
  openGenerate?: boolean;
  initialFilters: {
    semester?: string;
    section?: string;
    teacher?: string;
    classroom?: string;
    course?: string;
  };
}) {
  const router = useRouter();
  const slots = useMemo(() => generateTimeSlots(settings), [settings]);
  const gridPeriods = useMemo(() => generateGridPeriods(settings), [settings]);
  const days = settings.working_days;

  const [view, setView] = useState<ViewMode>("weekly");
  const [day, setDay] = useState<string>(days[0] ?? "monday");
  const [semesterId, setSemesterId] = useState(initialFilters.semester ?? "all");
  const [sectionId, setSectionId] = useState(initialFilters.section ?? "all");
  const [teacherId, setTeacherId] = useState(initialFilters.teacher ?? "all");
  const [classroomId, setClassroomId] = useState(initialFilters.classroom ?? "all");
  const [courseId, setCourseId] = useState(initialFilters.course ?? "all");
  const [selected, setSelected] = useState<ScheduledClassView | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(openGenerate);
  const [movingClassId, setMovingClassId] = useState<string | null>(null);
  const [createPreset, setCreatePreset] = useState<SlotTarget | null>(null);
  const [slotSheetOpen, setSlotSheetOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const offeringSemester = useMemo(() => {
    const map = new Map<string, string>();
    for (const offering of offerings) {
      map.set(offering.id, offering.semester_id);
    }
    return map;
  }, [offerings]);

  const filtered = useMemo(
    () =>
      filterClasses(classes, {
        semesterId,
        sectionId,
        teacherId,
        classroomId,
        courseId,
        day: view === "daily" ? day : null,
        offeringSemester,
      }),
    [
      classes,
      semesterId,
      sectionId,
      teacherId,
      classroomId,
      courseId,
      view,
      day,
      offeringSemester,
    ],
  );

  const partitions = useMemo(
    () =>
      buildPartitions({
        view,
        semesterId,
        sectionId,
        teacherId,
        classroomId,
        filtered,
        semesters,
        sections,
        teachers,
        classrooms,
        offeringSemester,
      }),
    [
      view,
      semesterId,
      sectionId,
      teacherId,
      classroomId,
      filtered,
      semesters,
      sections,
      teachers,
      classrooms,
      offeringSemester,
    ],
  );

  const generation = (draft?.generation_meta ?? {}) as {
    stats?: { placed?: number; requested?: number };
    unscheduled?: Array<{ courseCode: string; sectionName: string; reason: string }>;
    reasons?: string[];
  };

  const [toolsOpen, setToolsOpen] = useState<
    null | "clashes" | "unscheduled" | "warnings" | "teachers" | "rooms"
  >(null);

  const displayDays = view === "daily" ? [day] : days;
  const viewingKind = activeVersion ? versionKind(activeVersion.status) : displaySource;
  const clashes = useMemo(() => findClashes(classes), [classes]);
  const teacherLoads = useMemo(
    () =>
      resourceLoads(classes, (item) => ({ id: item.teacher_id, name: item.teacher.full_name })),
    [classes],
  );
  const roomLoads = useMemo(
    () =>
      resourceLoads(classes, (item) => ({ id: item.classroom_id, name: item.classroom.name })),
    [classes],
  );
  const unscheduled = generation.unscheduled ?? [];
  const warnings = generation.reasons ?? [];

  function openPrint() {
    const params = new URLSearchParams();
    if (activeVersion?.id) params.set("version", activeVersion.id);
    params.set("auto", "1");
    window.open(`/print/${slug}/timetable?${params.toString()}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Timetable"
        description={
          viewingKind === "published"
            ? `${activeVersion?.label ?? "Live timetable"}. Filters apply to this published version.`
            : viewingKind === "draft"
              ? `${activeVersion?.label ?? "Draft timetable"}. Publish to replace the live version.`
              : viewingKind === "planned"
                ? `${activeVersion?.label ?? "Planned timetable"}. Previous or upcoming version.`
                : "Draft allocations stay private until you publish."
        }
        actions={
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Timetable tools"
                  className="inline-flex size-7 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-black shadow-none outline-none transition-transform duration-300 ease-linear hover:bg-transparent hover:text-black focus-visible:outline-none data-[state=open]:rotate-[60deg]"
                >
                  <SettingsIcon className="size-4 text-black" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-56">
                <DropdownMenuLabel>Manage timetable</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setToolsOpen("clashes")}>
                  <AlertTriangleIcon />
                  Clashes
                  <span className="ml-auto text-[11px] text-muted-foreground">{clashes.length}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setToolsOpen("unscheduled")}>
                  <ListXIcon />
                  Unscheduled
                  <span className="ml-auto text-[11px] text-muted-foreground">{unscheduled.length}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setToolsOpen("warnings")}>
                  <BellIcon />
                  Warnings
                  <span className="ml-auto text-[11px] text-muted-foreground">{warnings.length}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setToolsOpen("teachers")}>
                  <UsersIcon />
                  Teacher load
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setToolsOpen("rooms")}>
                  <Building2Icon />
                  Room occupancy
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={openPrint}>
                  <PrinterIcon />
                  Print timetable
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push(`/w/${slug}/settings`)}>
                  <Settings2Icon />
                  Working hours
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <VersionSwitcher
              slug={slug}
              versions={versions}
              activeId={activeVersion?.id ?? null}
            />
            <Button size="sm" variant="outline" onClick={() => setCreateOpen(true)}>
              Add class
            </Button>
            <Button size="sm" variant="outline" onClick={() => setGenerateOpen(true)}>
              Generate Timetable
            </Button>
            <ConfirmButton
              title="Publish this timetable?"
              description="The current draft becomes the active published version. The previous published timetable is archived, not deleted."
              confirmLabel="Publish"
              variant="default"
              onConfirm={async () => {
                const result = await publishTimetableAction(slug);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Timetable published.");
                router.refresh();
              }}
            >
              Publish
            </ConfirmButton>
            <Button size="sm" variant="outline" onClick={openPrint}>
              Print timetable
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <Tabs value={view} onValueChange={(value) => setView(value as ViewMode)}>
          <TabsList>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="semester">Semester</TabsTrigger>
            <TabsTrigger value="section">Section</TabsTrigger>
            <TabsTrigger value="teacher">Teacher</TabsTrigger>
            <TabsTrigger value="classroom">Classroom</TabsTrigger>
          </TabsList>
        </Tabs>
        {view === "daily" ? (
          <Select value={day} onValueChange={setDay}>
            <SelectTrigger className="w-36" size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {days.map((item) => (
                <SelectItem key={item} value={item} className="capitalize">
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <Filter
          value={semesterId}
          onChange={setSemesterId}
          placeholder="Semester"
          options={semesters.map((item) => ({ id: item.id, label: item.name }))}
        />
        <Filter
          value={sectionId}
          onChange={setSectionId}
          placeholder="Section"
          options={sections.map((item) => ({ id: item.id, label: item.name }))}
        />
        <Filter
          value={teacherId}
          onChange={setTeacherId}
          placeholder="Teacher"
          options={teachers.map((item) => ({ id: item.id, label: item.full_name }))}
        />
        <Filter
          value={classroomId}
          onChange={setClassroomId}
          placeholder="Classroom"
          options={classrooms.map((item) => ({ id: item.id, label: item.name }))}
        />
        <Filter
          value={courseId}
          onChange={setCourseId}
          placeholder="Course"
          options={courses.map((item) => ({ id: item.id, label: `${item.code} · ${item.title}` }))}
        />
      </div>

      {generation.stats ? (
        <div className="grid grid-cols-4 divide-x divide-border border-b border-border text-[13px]">
          <Meta label="Scheduled" value={`${generation.stats.placed ?? classes.length}`} />
          <Meta label="Requested" value={`${generation.stats.requested ?? "-"}`} />
          <Meta label="Unscheduled" value={`${generation.unscheduled?.length ?? 0}`} />
          <Meta label="Warnings" value={`${generation.reasons?.length ?? 0}`} />
        </div>
      ) : null}

      {classes.length === 0 ? (
        <div className="border-b border-border px-6 py-6">
          <EmptyState
            title="Your timetable hasn't been created yet."
            description="Click any period below to add a class manually, or generate the full schedule."
            actionLabel="Generate Timetable"
            onAction={() => setGenerateOpen(true)}
          />
        </div>
      ) : null}

      <div className="flex flex-col">
        {partitions.map((partition) => (
          <TimetableGrid
            key={partition.id}
            title={partition.title}
            subtitle={partition.subtitle}
            days={displayDays}
            periods={gridPeriods}
            classes={partition.classes}
            movingClassId={movingClassId}
            compactMeta={partition.compactMeta}
            onSelectClass={setSelected}
            onAddSlot={(target) => {
              setCreatePreset(target);
              setSlotSheetOpen(true);
            }}
            onDropClass={(classId, dayName, period) => {
              setMovingClassId(classId);
              startTransition(async () => {
                const result = await moveScheduledClassAction(
                  slug,
                  classId,
                  DAY_NAMES.indexOf(dayName as (typeof DAY_NAMES)[number]) + 1,
                  period.start,
                  period.end,
                );
                setMovingClassId(null);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                router.refresh();
              });
            }}
          />
        ))}
      </div>

      {generation.unscheduled && generation.unscheduled.length > 0 ? (
        <div className="border-t border-border px-6 py-4">
          <h2 className="text-[13px] font-medium">Unscheduled classes</h2>
          <ul className="mt-2 grid gap-1 text-[13px] text-muted-foreground">
            {generation.unscheduled.map((item) => (
              <li key={`${item.courseCode}-${item.sectionName}-${item.reason}`}>
                {item.courseCode} / {item.sectionName}: {item.reason}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Sheet open={Boolean(toolsOpen)} onOpenChange={(open) => !open && setToolsOpen(null)}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>
              {toolsOpen === "clashes"
                ? "Clashes"
                : toolsOpen === "unscheduled"
                  ? "Unscheduled classes"
                  : toolsOpen === "teachers"
                    ? "Teacher load"
                    : toolsOpen === "rooms"
                      ? "Room occupancy"
                      : "Warnings"}
            </SheetTitle>
            <SheetDescription>
              {toolsOpen === "clashes"
                ? "Teacher, section, or room overlaps in this version."
                : toolsOpen === "unscheduled"
                  ? "Offerings that did not get a slot in the last generate."
                  : toolsOpen === "teachers"
                    ? "How many periods each teacher is assigned in this version."
                    : toolsOpen === "rooms"
                      ? "How many periods each room is booked in this version."
                      : "Soft issues from the last generate."}
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-3 px-4 pb-6 text-[13px]">
            {toolsOpen === "clashes" ? (
              clashes.length === 0 ? (
                <p className="text-muted-foreground">No clashes in this version.</p>
              ) : (
                clashes.map((item) => (
                  <div key={item.id} className="rounded-md border border-border p-3">
                    <p className="font-medium">{item.kinds.join(" + ")} clash</p>
                    <p className="mt-1 text-muted-foreground">
                      {formatDay(item.dayOfWeek)} {formatRange(item.start, item.end)}
                    </p>
                    <p className="mt-2">{item.left}</p>
                    <p>{item.right}</p>
                  </div>
                ))
              )
            ) : null}
            {toolsOpen === "unscheduled" ? (
              unscheduled.length === 0 ? (
                <p className="text-muted-foreground">Nothing left unscheduled.</p>
              ) : (
                unscheduled.map((item) => (
                  <div
                    key={`${item.courseCode}-${item.sectionName}-${item.reason}`}
                    className="rounded-md border border-border p-3"
                  >
                    <p className="font-medium">
                      {item.courseCode} · {item.sectionName}
                    </p>
                    <p className="mt-1 text-muted-foreground">{item.reason}</p>
                  </div>
                ))
              )
            ) : null}
            {toolsOpen === "warnings" ? (
              warnings.length === 0 ? (
                <p className="text-muted-foreground">No warnings for this timetable.</p>
              ) : (
                warnings.map((reason) => (
                  <p key={reason} className="rounded-md border border-border p-3">
                    {reason}
                  </p>
                ))
              )
            ) : null}
            {toolsOpen === "teachers" ? (
              <LoadList rows={teacherLoads} empty="No teachers are scheduled in this version." />
            ) : null}
            {toolsOpen === "rooms" ? (
              <LoadList rows={roomLoads} empty="No rooms are booked in this version." />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <ClassDetail
        selected={selected}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
            setEditOpen(false);
          }
        }}
        onEdit={() => setEditOpen(true)}
        onDelete={async () => {
          if (!selected) return;
          const result = await deleteScheduledClassAction(slug, selected.id);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Class removed from the draft.");
          setSelected(null);
          router.refresh();
        }}
      />

      <ClassFormDialog
        key="create-class"
        mode="create"
        presentation="dialog"
        open={createOpen}
        onOpenChange={setCreateOpen}
        offerings={offerings}
        teachers={teachers}
        classrooms={classrooms}
        slots={slots}
        pending={pending}
        onSubmit={(payload) => {
          startTransition(async () => {
            const result = await saveScheduledClassAction(slug, payload);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Class scheduled.");
            setCreateOpen(false);
            router.refresh();
          });
        }}
      />

      <ClassFormDialog
        key="slot-create"
        mode="create"
        presentation="sheet"
        open={slotSheetOpen}
        onOpenChange={(open) => {
          setSlotSheetOpen(open);
          if (!open) setCreatePreset(null);
        }}
        presetSlot={createPreset}
        offerings={offerings}
        teachers={teachers}
        classrooms={classrooms}
        slots={slots}
        pending={pending}
        onSubmit={(payload) => {
          startTransition(async () => {
            const result = await saveScheduledClassAction(slug, payload);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Class scheduled.");
            setSlotSheetOpen(false);
            setCreatePreset(null);
            router.refresh();
          });
        }}
      />

      <ClassFormDialog
        key={selected?.id ?? "edit-class"}
        mode="edit"
        presentation="dialog"
        open={editOpen && Boolean(selected)}
        onOpenChange={(open) => setEditOpen(open)}
        existing={selected}
        offerings={offerings}
        teachers={teachers}
        classrooms={classrooms}
        slots={slots}
        pending={pending}
        onSubmit={(payload) => {
          if (!selected) return;
          startTransition(async () => {
            const result = await saveScheduledClassAction(slug, payload, selected.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Class updated.");
            setEditOpen(false);
            setSelected(null);
            router.refresh();
          });
        }}
      />

      <GenerateDialog
        open={generateOpen}
        onOpenChange={setGenerateOpen}
        semesters={semesters}
        sections={sections}
        pending={pending}
        onSubmit={(payload) => {
          startTransition(async () => {
            const result = await generateTimetableAction(slug, payload);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            if (result.data.unscheduled.length > 0) {
              toast.warning(
                `Placed ${result.data.placed} of ${result.data.requested} classes.`,
              );
            } else {
              toast.success(`Generated ${result.data.placed} classes.`);
            }
            setGenerateOpen(false);
            router.refresh();
          });
        }}
      />
    </div>
  );
}

function resourceLoads(
  classes: ScheduledClassView[],
  pick: (item: ScheduledClassView) => { id: string; name: string },
) {
  const map = new Map<string, { name: string; total: number; byDay: Map<number, number> }>();
  for (const item of classes) {
    const { id, name } = pick(item);
    const row = map.get(id) ?? { name, total: 0, byDay: new Map<number, number>() };
    row.total += 1;
    row.byDay.set(item.day_of_week, (row.byDay.get(item.day_of_week) ?? 0) + 1);
    map.set(id, row);
  }

  return [...map.entries()]
    .map(([id, row]) => {
      let busiestDay = 1;
      let busiestCount = 0;
      for (const [day, count] of row.byDay) {
        if (count > busiestCount) {
          busiestDay = day;
          busiestCount = count;
        }
      }
      return {
        id,
        name: row.name,
        total: row.total,
        busiestDay: formatDay(busiestDay),
        busiestCount,
      };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

function LoadList({
  rows,
  empty,
}: {
  rows: Array<{ id: string; name: string; total: number; busiestDay: string; busiestCount: number }>;
  empty: string;
}) {
  if (rows.length === 0) {
    return <p className="text-muted-foreground">{empty}</p>;
  }
  return (
    <>
      {rows.map((row) => (
        <div key={row.id} className="rounded-md border border-border p-3">
          <p className="font-medium">{row.name}</p>
          <p className="mt-1 text-muted-foreground">
            {row.total} {row.total === 1 ? "period" : "periods"} · busiest {row.busiestDay} ({row.busiestCount})
          </p>
        </div>
      ))}
    </>
  );
}

function findClashes(classes: ScheduledClassView[]) {
  const clashes: Array<{
    id: string;
    kinds: string[];
    dayOfWeek: number;
    start: string;
    end: string;
    left: string;
    right: string;
  }> = [];

  for (let i = 0; i < classes.length; i += 1) {
    for (let j = i + 1; j < classes.length; j += 1) {
      const a = classes[i]!;
      const b = classes[j]!;
      if (a.day_of_week !== b.day_of_week) continue;
      if (!(hhmm(a.start_time) < hhmm(b.end_time) && hhmm(a.end_time) > hhmm(b.start_time))) continue;
      const kinds = [
        a.teacher_id === b.teacher_id ? "Teacher" : null,
        a.section_id === b.section_id ? "Section" : null,
        a.classroom_id === b.classroom_id ? "Room" : null,
      ].filter(Boolean) as string[];
      if (kinds.length === 0) continue;
      clashes.push({
        id: `${a.id}-${b.id}`,
        kinds,
        dayOfWeek: a.day_of_week,
        start: a.start_time,
        end: a.end_time,
        left: `${a.course.title} · ${a.section.name.replace("·", "-")} · ${a.teacher.full_name} · ${a.classroom.name}`,
        right: `${b.course.title} · ${b.section.name.replace("·", "-")} · ${b.teacher.full_name} · ${b.classroom.name}`,
      });
    }
  }

  return clashes;
}

function filterClasses(
  classes: ScheduledClassView[],
  filters: {
    semesterId: string;
    sectionId: string;
    teacherId: string;
    classroomId: string;
    courseId: string;
    day: string | null;
    offeringSemester: Map<string, string>;
  },
) {
  return classes.filter((item) => {
    if (filters.sectionId !== "all" && item.section_id !== filters.sectionId) return false;
    if (filters.teacherId !== "all" && item.teacher_id !== filters.teacherId) return false;
    if (filters.classroomId !== "all" && item.classroom_id !== filters.classroomId) return false;
    if (filters.courseId !== "all" && item.course_id !== filters.courseId) return false;
    if (filters.semesterId !== "all") {
      const semester = filters.offeringSemester.get(item.course_offering_id);
      if (semester !== filters.semesterId) return false;
    }
    if (filters.day) {
      const dayIndex = DAY_NAMES.indexOf(filters.day as (typeof DAY_NAMES)[number]) + 1;
      if (item.day_of_week !== dayIndex) return false;
    }
    return true;
  });
}

function buildPartitions(input: {
  view: ViewMode;
  semesterId: string;
  sectionId: string;
  teacherId: string;
  classroomId: string;
  filtered: ScheduledClassView[];
  semesters: Semester[];
  sections: Section[];
  teachers: Teacher[];
  classrooms: Classroom[];
  offeringSemester: Map<string, string>;
}): GridPartition[] {
  const single = (classes: ScheduledClassView[], compactMeta?: GridPartition["compactMeta"]) => [
    { id: "main", classes, compactMeta },
  ];

  if (input.view === "weekly" || input.view === "daily") {
    return single(input.filtered);
  }

  if (input.view === "semester") {
    if (input.semesterId !== "all") return single(input.filtered);
    return input.semesters.map((semester) => ({
      id: semester.id,
      title: semester.name,
      subtitle: "Section timetables combined for this semester",
      compactMeta: "section",
      classes: input.filtered.filter(
        (item) => input.offeringSemester.get(item.course_offering_id) === semester.id,
      ),
    }));
  }

  if (input.view === "section") {
    if (input.sectionId !== "all") return single(input.filtered);
    return input.sections.map((section) => ({
      id: section.id,
      title: section.name,
      subtitle: "Weekly schedule for this section",
      compactMeta: "teacher",
      classes: input.filtered.filter((item) => item.section_id === section.id),
    }));
  }

  if (input.view === "teacher") {
    if (input.teacherId !== "all") return single(input.filtered, "room");
    return input.teachers.map((teacher) => ({
      id: teacher.id,
      title: teacher.full_name,
      subtitle: teacher.designation,
      compactMeta: "room",
      classes: input.filtered.filter((item) => item.teacher_id === teacher.id),
    }));
  }

  if (input.view === "classroom") {
    if (input.classroomId !== "all") return single(input.filtered, "section");
    return input.classrooms.map((classroom) => ({
      id: classroom.id,
      title: classroom.name,
      subtitle: `${classroom.building} · ${classroom.floor}`,
      compactMeta: "section",
      classes: input.filtered.filter((item) => item.classroom_id === classroom.id),
    }));
  }

  return single(input.filtered);
}

function Filter({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: Array<{ id: string; label: string }>;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-40" size="sm">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All {placeholder.toLowerCase()}s</SelectItem>
        {options.map((item) => (
          <SelectItem key={item.id} value={item.id}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-6 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function unique(items: Array<{ id: string; label: string }>) {
  const map = new Map<string, string>();
  for (const item of items) map.set(item.id, item.label);
  return [...map.entries()].map(([id, label]) => ({ id, label }));
}

function ClassDetail({
  selected,
  onOpenChange,
  onEdit,
  onDelete,
}: {
  selected: ScheduledClassView | null;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => Promise<unknown>;
}) {
  return (
    <Sheet open={Boolean(selected)} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{selected?.course.title}</SheetTitle>
        </SheetHeader>
        {selected ? (
          <div className="grid gap-3 px-4 text-[13px]">
            <DetailRow
              label="Type"
              value={selected.course.course_type === "lab" ? "Lab" : "Lecture"}
            />
            <DetailRow
              label="When"
              value={`${formatDay(selected.day_of_week)} ${formatSlotRange12h(selected.start_time, selected.end_time)}`}
            />
            <DetailRow label="Teacher" value={selected.teacher.full_name} />
            <DetailRow label="Class" value={selected.section.name.replace("·", "-")} />
            <DetailRow label="Room" value={selected.classroom.name} />
            <p className="text-[12px] text-muted-foreground">Code {selected.course.code}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={onEdit}>
                Edit class
              </Button>
              <Button variant="destructive" size="sm" onClick={() => void onDelete()}>
                Remove from draft
              </Button>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function ClassFormDialog({
  mode,
  presentation = "dialog",
  open,
  onOpenChange,
  existing,
  presetSlot,
  offerings,
  teachers,
  classrooms,
  slots,
  pending,
  onSubmit,
}: {
  mode: "create" | "edit";
  presentation?: "dialog" | "sheet";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing?: ScheduledClassView | null;
  presetSlot?: SlotTarget | null;
  offerings: CourseOfferingView[];
  teachers: Teacher[];
  classrooms: Classroom[];
  slots: TimeSlot[];
  pending: boolean;
  onSubmit: (payload: Record<string, unknown>) => void;
}) {
  const defaultOfferingId =
    mode === "edit" && existing
      ? existing.course_offering_id
      : (offerings[0]?.id ?? "");
  const [offeringId, setOfferingId] = useState(defaultOfferingId);
  const offering = offerings.find((item) => item.id === offeringId) ?? offerings[0];
  const [teacherId, setTeacherId] = useState(
    mode === "edit" && existing ? existing.teacher_id : (offering?.teacher_id ?? teachers[0]?.id ?? ""),
  );
  const [classroomId, setClassroomId] = useState(
    mode === "edit" && existing ? existing.classroom_id : (classrooms[0]?.id ?? ""),
  );
  const initialSlot =
    mode === "edit" && existing
      ? `${existing.day_of_week}|${hhmm(existing.start_time)}|${hhmm(existing.end_time)}`
      : slots[0]
        ? `${slots[0].dayOfWeek}|${slots[0].start}|${slots[0].end}`
        : "";
  const [slotKey, setSlotKey] = useState(initialSlot);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && existing) {
      setOfferingId(existing.course_offering_id);
      setTeacherId(existing.teacher_id);
      setClassroomId(existing.classroom_id);
      setSlotKey(
        `${existing.day_of_week}|${hhmm(existing.start_time)}|${hhmm(existing.end_time)}`,
      );
      return;
    }
    const first = offerings[0];
    setOfferingId(first?.id ?? "");
    setTeacherId(first?.teacher_id ?? teachers[0]?.id ?? "");
    setClassroomId(classrooms[0]?.id ?? "");
    if (presetSlot) {
      setSlotKey(`${presetSlot.dayOfWeek}|${presetSlot.start}|${presetSlot.end}`);
      return;
    }
    setSlotKey(
      slots[0] ? `${slots[0].dayOfWeek}|${slots[0].start}|${slots[0].end}` : "",
    );
  }, [open, mode, existing, presetSlot, offerings, teachers, classrooms, slots]);

  const resolvedOffering =
    mode === "edit" && existing
      ? (offerings.find((item) => item.id === existing.course_offering_id) ?? offering)
      : offering;

  const periodLabel = presetSlot
    ? `${presetSlot.dayName.charAt(0).toUpperCase() + presetSlot.dayName.slice(1)} · ${formatSlotRange12h(presetSlot.start, presetSlot.end)}`
    : null;

  const title =
    mode === "edit" ? "Edit class" : presetSlot ? "Schedule this period" : "Schedule a class";
  const description =
    presetSlot && mode === "create"
      ? `${periodLabel}. Pick the course offering, teacher, and room.`
      : "Hard constraints are checked before the class is saved.";

  const save = () => {
    const [dayOfWeek, startTime, endTime] = slotKey.split("|");
    const resolvedOfferingId =
      mode === "edit" && existing ? existing.course_offering_id : offeringId;
    const resolvedSectionId =
      mode === "edit" && existing ? existing.section_id : resolvedOffering?.section_id;
    onSubmit({
      courseOfferingId: resolvedOfferingId,
      teacherId,
      sectionId: resolvedSectionId,
      classroomId,
      dayOfWeek: Number(dayOfWeek),
      startTime,
      endTime,
    });
  };

  const form = (
    <div className="grid gap-3">
      <Field label="Course offering">
        {mode === "edit" && existing ? (
          <p className="rounded-md border border-border px-2.5 py-2 text-[13px]">
            {existing.course.code} · {existing.section.name}
          </p>
        ) : (
          <Select
            value={offeringId}
            onValueChange={(value) => {
              setOfferingId(value);
              const next = offerings.find((item) => item.id === value);
              if (next?.teacher_id) setTeacherId(next.teacher_id);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {offerings.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.course.code} · {item.section.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>
      <Field label="Teacher">
        <Select value={teacherId} onValueChange={setTeacherId}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {teachers.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Classroom">
        <Select value={classroomId} onValueChange={setClassroomId}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {classrooms.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name} · {item.capacity}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {presetSlot && mode === "create" ? (
        <Field label="Period">
          <p className="rounded-md border border-border bg-muted/30 px-2.5 py-2 text-[13px]">
            {periodLabel}
          </p>
        </Field>
      ) : (
        <Field label="Period">
          <Select value={slotKey} onValueChange={setSlotKey}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {slots.map((slot) => {
                const value = `${slot.dayOfWeek}|${slot.start}|${slot.end}`;
                return (
                  <SelectItem key={value} value={value}>
                      {formatDay(slot.dayOfWeek)} {formatSlotRange12h(slot.start, slot.end)}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </Field>
      )}
    </div>
  );

  const saveButton = (
    <Button
      loading={pending}
      disabled={mode === "create" ? !resolvedOffering : !existing}
      onClick={save}
    >
      {pending ? "Saving..." : mode === "edit" ? "Save changes" : "Save class"}
    </Button>
  );

  if (presentation === "sheet") {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <div className="grid gap-3 px-4">{form}</div>
          <SheetFooter className="px-4">{saveButton}</SheetFooter>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {form}
        <DialogFooter>{saveButton}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GenerateDialog({
  open,
  onOpenChange,
  semesters,
  sections,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  semesters: Semester[];
  sections: Section[];
  pending: boolean;
  onSubmit: (payload: Record<string, unknown>) => void;
}) {
  const [semesterIds, setSemesterIds] = useState<string[]>([]);
  const [sectionIds, setSectionIds] = useState<string[]>([]);
  const [replaceExisting, setReplaceExisting] = useState(true);

  useEffect(() => {
    if (!open) return;
    setSemesterIds(semesters.map((item) => item.id));
    setSectionIds(sections.map((item) => item.id));
    setReplaceExisting(true);
  }, [open, semesters, sections]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Generate timetable</DialogTitle>
          <DialogDescription>
            A constraint solver places classes. Nothing is published until you review the draft.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Semesters">
            <div className="grid gap-1 rounded-md border border-border p-2">
              {semesters.map((item) => (
                <label key={item.id} className="flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={semesterIds.includes(item.id)}
                    onChange={(event) =>
                      setSemesterIds(
                        event.target.checked
                          ? [...semesterIds, item.id]
                          : semesterIds.filter((id) => id !== item.id),
                      )
                    }
                  />
                  {item.name}
                </label>
              ))}
            </div>
          </Field>
          <Field label="Sections">
            <div className="overlay-scroll grid max-h-40 gap-1 overflow-auto rounded-md border border-border p-2">
              {sections.map((item) => (
                <label key={item.id} className="flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={sectionIds.includes(item.id)}
                    onChange={(event) =>
                      setSectionIds(
                        event.target.checked
                          ? [...sectionIds, item.id]
                          : sectionIds.filter((id) => id !== item.id),
                      )
                    }
                  />
                  {item.name}
                </label>
              ))}
            </div>
          </Field>
          <label className="flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(event) => setReplaceExisting(event.target.checked)}
            />
            Replace the current draft
          </label>
        </div>
        <DialogFooter>
          <Button loading={pending} onClick={() => onSubmit({ semesterIds, sectionIds, replaceExisting })}>
            {pending ? "Generating..." : "Generate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

