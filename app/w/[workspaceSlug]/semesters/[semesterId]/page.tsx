import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceDelete } from "@/components/academic/simple-forms";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { listOfferings } from "@/lib/db/courses";
import { listSections } from "@/lib/db/sections";
import { getSemester } from "@/lib/db/semesters";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function SemesterDetailPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; semesterId: string }>;
}) {
  const { workspaceSlug, semesterId } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const semester = await getSemester(semesterId);
  if (!semester) notFound();
  const [sections, offerings] = await Promise.all([
    listSections(workspace.id),
    listOfferings(workspace.id),
  ]);
  const semesterSections = sections.filter((item) => item.semester_id === semester.id);
  const semesterOfferings = offerings.filter((item) => item.semester_id === semester.id);

  return (
    <div>
      <PageHeader
        title={semester.name}
        description={`${semester.program.name} · ${semester.semester_type === "summer" ? "Summer semester" : "Regular semester"}`}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/w/${workspace.slug}/timetable?semester=${semester.id}`}>
                View semester timetable
              </Link>
            </Button>
            <ResourceDelete
              kind="semester"
              id={semester.id}
              slug={workspace.slug}
              href={`/w/${workspace.slug}/semesters`}
            />
          </div>
        }
      />
      <section className="border-b border-border">
        <h2 className="px-6 py-3 text-[13px] font-medium">Sections</h2>
        <ul className="divide-y divide-border border-t border-border">
          {semesterSections.map((section) => (
            <li key={section.id}>
              <Link
                href={`/w/${workspace.slug}/sections/${section.id}`}
                className="block px-6 py-2.5 text-[13px] hover:bg-muted/50"
              >
                {section.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="px-6 py-3 text-[13px] font-medium">Courses</h2>
        <ul className="divide-y divide-border border-t border-border">
          {semesterOfferings.map((item) => (
            <li key={item.id} className="px-6 py-2.5 text-[13px]">
              {item.course.code} {item.course.title} · {item.section.name}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
