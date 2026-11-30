import { TimetableBoard } from "@/components/timetable/timetable-board";
import { listClassrooms } from "@/lib/db/classrooms";
import { listCourses, listOfferings } from "@/lib/db/courses";
import { listSemesters } from "@/lib/db/semesters";
import { listSections } from "@/lib/db/sections";
import { listTeachers } from "@/lib/db/teachers";
import {
  getDraftVersion,
  getPublishedVersion,
  listScheduledClasses,
} from "@/lib/db/timetable";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function TimetablePage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{
    generate?: string;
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

  const [draft, published, offerings, teachers, sections, classrooms, semesters, courses] =
    await Promise.all([
      getDraftVersion(workspace.id),
      getPublishedVersion(workspace.id),
      listOfferings(workspace.id),
      listTeachers(workspace.id),
      listSections(workspace.id),
      listClassrooms(workspace.institution_id),
      listSemesters(workspace.id),
      listCourses(workspace.id),
    ]);
  const classes = draft ? await listScheduledClasses(draft.id) : [];

  return (
    <TimetableBoard
      slug={workspace.slug}
      settings={workspace.settings}
      draft={draft}
      published={published}
      classes={classes}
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
