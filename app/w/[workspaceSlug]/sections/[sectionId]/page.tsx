import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceDelete } from "@/components/academic/simple-forms";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { listOfferings } from "@/lib/db/courses";
import { getSection } from "@/lib/db/sections";
import {
  getDraftVersion,
  listScheduledClasses,
} from "@/lib/db/timetable";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function SectionDetailPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; sectionId: string }>;
}) {
  const { workspaceSlug, sectionId } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const section = await getSection(sectionId);
  if (!section) notFound();
  const [offerings, draft] = await Promise.all([
    listOfferings(workspace.id),
    getDraftVersion(workspace.id),
  ]);
  const assigned = offerings.filter((item) => item.section_id === section.id);
  const classes = draft
    ? (await listScheduledClasses(draft.id)).filter((item) => item.section_id === section.id)
    : [];
  const scheduledOfferingIds = new Set(classes.map((item) => item.course_offering_id));

  return (
    <div>
      <PageHeader
        title={section.name}
        description={`${section.semester.name} · capacity ${section.capacity}`}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/w/${workspace.slug}/timetable?section=${section.id}`}>
                View section timetable
              </Link>
            </Button>
            <ResourceDelete
              kind="section"
              id={section.id}
              slug={workspace.slug}
              href={`/w/${workspace.slug}/sections`}
            />
          </div>
        }
      />
      <section>
        <h2 className="px-6 py-3 text-[13px] font-medium">Scheduling status</h2>
        <ul className="divide-y divide-border border-t border-border">
          {assigned.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-6 py-2.5 text-[13px]">
              <span>
                {item.course.code} {item.course.title}
              </span>
              <span className="text-muted-foreground">
                {scheduledOfferingIds.has(item.id) ? "Scheduled" : "Unscheduled"}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
