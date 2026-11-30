import { notFound } from "next/navigation";
import { CourseDelete, OfferingForm } from "@/components/academic/courses-view";
import { CourseEditorClient } from "@/components/academic/course-editor-client";
import { PageHeader } from "@/components/app/page-header";
import { getCourse, getCourseOfferings, getCourseSemesterIds } from "@/lib/db/courses";
import { listSections } from "@/lib/db/sections";
import { listSemesters } from "@/lib/db/semesters";
import { listTeachers } from "@/lib/db/teachers";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; courseId: string }>;
}) {
  const { workspaceSlug, courseId } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const course = await getCourse(courseId);
  if (!course) notFound();
  const [semesters, teachers, sections, offerings, semesterIds] = await Promise.all([
    listSemesters(workspace.id),
    listTeachers(workspace.id),
    listSections(workspace.id),
    getCourseOfferings(course.id),
    getCourseSemesterIds(course.id),
  ]);

  return (
    <div>
      <PageHeader
        title={`${course.code} ${course.title}`}
        description={`${course.credit_hours} credit hours · ${course.weekly_sessions} weekly sessions`}
        actions={
          <div className="flex gap-2">
            <CourseEditorClient
              workspaceId={workspace.id}
              departmentId={workspace.department_id}
              slug={workspace.slug}
              course={course}
              semesters={semesters}
              semesterIds={semesterIds}
            />
            <CourseDelete id={course.id} slug={workspace.slug} />
          </div>
        }
      />
      <section className="border-b border-border px-6 py-4">
        <h2 className="text-[13px] font-medium">Assign to a section</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          One course can be taught to multiple sections with different teachers.
        </p>
        <div className="mt-3">
          <OfferingForm
            workspaceId={workspace.id}
            slug={workspace.slug}
            courseId={course.id}
            semesterId={semesterIds[0] ?? semesters[0]?.id ?? ""}
            sections={sections.filter(
              (item) => semesterIds.includes(item.semester_id) || semesterIds.length === 0,
            )}
            teachers={teachers}
            weeklySessions={course.weekly_sessions}
            durationMinutes={course.default_duration_minutes}
          />
        </div>
      </section>
      <section>
        <h2 className="px-6 py-3 text-[13px] font-medium">Associated sections and teachers</h2>
        {offerings.length === 0 ? (
          <p className="px-6 pb-6 text-[13px] text-muted-foreground">Not assigned to any section yet.</p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {offerings.map((item) => (
              <li key={item.id} className="px-6 py-2.5 text-[13px]">
                {item.section.name} · {item.teacher?.full_name ?? "No teacher"} · {item.weekly_sessions} sessions
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
