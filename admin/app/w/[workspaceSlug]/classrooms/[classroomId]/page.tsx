import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceDelete } from "@/components/academic/simple-forms";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { getClassroom } from "@/lib/db/classrooms";
import { listClassesForClassroom } from "@/lib/db/timetable";
import { requireWorkspace } from "@/lib/db/workspace-page";
import { formatDay, formatRange } from "@/lib/format";

export default async function ClassroomDetailPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; classroomId: string }>;
}) {
  const { workspaceSlug, classroomId } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const classroom = await getClassroom(classroomId);
  if (!classroom) notFound();
  const classes = await listClassesForClassroom(classroom.id);

  return (
    <div>
      <PageHeader
        title={classroom.name}
        description={`${classroom.building} · Floor ${classroom.floor} · ${classroom.capacity} seats`}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/w/${workspace.slug}/timetable?classroom=${classroom.id}`}>
                View room timetable
              </Link>
            </Button>
            <ResourceDelete
              kind="classroom"
              id={classroom.id}
              slug={workspace.slug}
              href={`/w/${workspace.slug}/classrooms`}
            />
          </div>
        }
      />
      <section>
        <h2 className="px-6 py-3 text-[13px] font-medium">Room schedule</h2>
        {classes.length === 0 ? (
          <p className="px-6 pb-6 text-[13px] text-muted-foreground">No classes currently occupy this room.</p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {classes.map((item) => (
              <li key={item.id} className="px-6 py-2.5 text-[13px]">
                {formatDay(item.day_of_week)} {formatRange(item.start_time, item.end_time)} · {item.course.code} · {item.section.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
