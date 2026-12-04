import { redirect } from "next/navigation";
import { TimetableBoard } from "@/components/timetable/timetable-board";
import { listClassrooms } from "@/lib/db/classrooms";
import { listCourses, listOfferings } from "@/lib/db/courses";
import { listSemesters } from "@/lib/db/semesters";
import { listSections } from "@/lib/db/sections";
import { listTeachers } from "@/lib/db/teachers";
import {
  findPublishedWorkspaceSlug,
  getDisplayTimetable,
  listScheduledClasses,
  listTimetableVersions,
} from "@/lib/db/timetable";
import { firstVersionOfKind, orderVersions, versionKind } from "@/lib/timetable-versions";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function TimetablePage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{
    generate?: string;
    version?: string;
    kind?: string;
    semester?: string;
    section?: string;
    teacher?: string;
    classroom?: string;
    course?: string;
  }>;
}) {
  const { workspaceSlug } = await params;
  const query = await searchParams;
  const workspace = await requireWorkspace(workspaceSlug);
  if (!workspace.settings) {
    return (
      <div className="px-6 py-16 text-[13px] text-muted-foreground">
        This workspace is missing academic configuration.
      </div>
    );
  }

  const [timetable, versions] = await Promise.all([
    getDisplayTimetable(workspace.id),
    listTimetableVersions(workspace.id),
  ]);
  if (timetable.source === "empty" && versions.length === 0) {
    const publishedSlug = await findPublishedWorkspaceSlug(workspace.department_id);
    if (publishedSlug && publishedSlug !== workspace.slug) {
      redirect(`/w/${publishedSlug}/timetable`);
    }
  }

  const ordered = orderVersions(versions);
  const kindParam = query.kind === "draft" || query.kind === "published" || query.kind === "planned" ? query.kind : null;
  const requested =
    (query.version ? ordered.find((item) => item.id === query.version) : null) ??
    (kindParam ? firstVersionOfKind(ordered, kindParam) : null);
  const fallback =
    (timetable.source === "published" ? timetable.published : timetable.draft) ??
    ordered[0] ??
    null;
  const activeVersion = requested ?? fallback;
  const classes = activeVersion ? await listScheduledClasses(activeVersion.id) : timetable.classes;
  const displaySource = activeVersion
    ? versionKind(activeVersion.status) === "planned"
      ? "planned"
      : versionKind(activeVersion.status)
    : timetable.source;

  const [offerings, teachers, sections, classrooms, semesters, courses] = await Promise.all([
    listOfferings(workspace.id),
    listTeachers(workspace.id),
    listSections(workspace.id),
    listClassrooms(workspace.institution_id),
    listSemesters(workspace.id),
    listCourses(workspace.id),
  ]);

  return (
    <TimetableBoard
      slug={workspace.slug}
      settings={workspace.settings}
      draft={timetable.draft}
      published={timetable.published}
      versions={versions}
      activeVersion={activeVersion}
      classes={classes}
      displaySource={displaySource}
      offerings={offerings}
      teachers={teachers}
      sections={sections}
      classrooms={classrooms}
      semesters={semesters}
      courses={courses}
      openGenerate={query.generate === "1"}
      initialFilters={{
        semester: query.semester,
        section: query.section,
        teacher: query.teacher,
        classroom: query.classroom,
        course: query.course,
      }}
    />
  );
}
