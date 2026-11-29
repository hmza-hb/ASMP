import Link from "next/link";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { getOverviewData } from "@/lib/db/overview";
import { getWorkspaceBySlug } from "@/lib/db/workspaces";
import { formatDateTime, greeting } from "@/lib/format";
import { notFound } from "next/navigation";

export default async function OverviewPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const workspace = await getWorkspaceBySlug(workspaceSlug);
  if (!workspace) notFound();
  const data = await getOverviewData(workspace);
  const base = `/w/${workspace.slug}`;

  const stats = [
    { label: "Teachers", value: data.counts.teachers, href: `${base}/teachers` },
    { label: "Courses", value: data.counts.courses, href: `${base}/courses` },
    { label: "Sections", value: data.counts.sections, href: `${base}/sections` },
    { label: "Classrooms", value: data.counts.classrooms, href: `${base}/classrooms` },
  ];

  return (
    <div>
      <PageHeader
        title={greeting()}
        description="Here's what's happening in your department."
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`${base}/timetable`}>Manage Timetable</Link>
            </Button>
            <Button asChild size="sm">
              <Link href={`${base}/timetable?generate=1`}>Generate Timetable</Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-4 divide-x divide-border border-b border-border">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="px-6 py-4 transition-colors hover:bg-muted/60">
            <p className="text-[12px] text-muted-foreground">{stat.label}</p>
            <p className="mt-1 text-[22px] font-medium tracking-tight">{stat.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-0 lg:grid-cols-2">
        <section className="border-b border-border lg:border-r">
          <div className="flex items-center justify-between px-6 py-3">
            <h2 className="text-[13px] font-medium">Timetable status</h2>
            <StatusBadge tone={data.published ? "success" : data.draft ? "warning" : "neutral"}>
              {data.published ? "Published" : data.draft ? "Draft" : "Not created"}
            </StatusBadge>
          </div>
          <dl className="grid gap-0 border-t border-border">
            <Row label="Draft timetable" value={data.draft ? `${data.draftClassCount} classes` : "None"} />
            <Row label="Published timetable" value={data.published ? `${data.publishedClassCount} classes` : "None"} />
            <Row
              label="Last updated"
              value={formatDateTime(data.draft?.updated_at ?? data.published?.updated_at ?? null)}
            />
            <Row
              label="Unassigned courses"
              value={`${data.unassignedTeachers.length} without a teacher`}
            />
          </dl>
        </section>

        <section className="border-b border-border">
          <div className="px-6 py-3">
            <h2 className="text-[13px] font-medium">Upcoming academic activities</h2>
          </div>
          {data.events.length === 0 ? (
            <p className="px-6 pb-6 text-[13px] text-muted-foreground">No upcoming events.</p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {data.events.map((event) => (
                <li key={event.id}>
                  <Link href={`${base}/events`} className="block px-6 py-3 hover:bg-muted/50">
                    <p className="text-[13px] font-medium">{event.title}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {formatDateTime(event.starts_at)} · {event.event_type.replaceAll("_", " ")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border-b border-border lg:border-r">
          <div className="px-6 py-3">
            <h2 className="text-[13px] font-medium">Pending actions</h2>
          </div>
          <ul className="divide-y divide-border border-t border-border">
            <Pending
              href={`${base}/courses`}
              title="Incomplete teacher assignments"
              count={data.unassignedTeachers.length}
            />
            <Pending
              href={`${base}/timetable`}
              title="Courses without schedules"
              count={data.unscheduledOfferings.length}
            />
            <Pending
              href={`${base}/requests`}
              title="Open requests"
              count={data.pendingRequests.length}
            />
            <Pending
              href={`${base}/timetable`}
              title="Unpublished timetable changes"
              count={data.draft && data.draftClassCount > 0 && !data.published ? data.draftClassCount : data.draft ? 1 : 0}
            />
          </ul>
        </section>

        <section className="border-b border-border">
          <div className="px-6 py-3">
            <h2 className="text-[13px] font-medium">Quick actions</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 px-6 pb-6">
            {[
              ["Add Teacher", `${base}/teachers?new=1`],
              ["Add Course", `${base}/courses?new=1`],
              ["Add Section", `${base}/sections?new=1`],
              ["Manage Timetable", `${base}/timetable`],
              ["Generate Timetable", `${base}/timetable?generate=1`],
            ].map(([label, href]) => (
              <Button key={label} asChild variant="outline" size="sm" className="justify-start">
                <Link href={href}>{label}</Link>
              </Button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-6 py-2.5">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[13px]">{value}</dd>
    </div>
  );
}

function Pending({ href, title, count }: { href: string; title: string; count: number }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between px-6 py-2.5 hover:bg-muted/50">
        <span className="text-[13px]">{title}</span>
        <span className="text-[13px] text-muted-foreground">{count}</span>
      </Link>
    </li>
  );
}
