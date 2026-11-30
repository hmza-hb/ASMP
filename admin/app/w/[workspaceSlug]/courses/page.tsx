import { CoursesView } from "@/components/academic/courses-view";
import { getCourseSemesterIds, listCourses } from "@/lib/db/courses";
import { listSemesters } from "@/lib/db/semesters";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function CoursesPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { workspaceSlug } = await params;
  const { new: isNew } = await searchParams;
  const workspace = await requireWorkspace(workspaceSlug);
  const [courses, semesters] = await Promise.all([
    listCourses(workspace.id),
    listSemesters(workspace.id),
  ]);
  const links: Record<string, string[]> = {};
  await Promise.all(
    courses.map(async (course) => {
      links[course.id] = await getCourseSemesterIds(course.id);
    }),
  );
  return (
    <CoursesView
      workspaceId={workspace.id}
      departmentId={workspace.department_id}
      slug={workspace.slug}
      courses={courses}
      semesters={semesters}
      links={links}
      openCreate={isNew === "1"}
    />
  );
}
