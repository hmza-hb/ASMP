import Link from "next/link";
import { notFound } from "next/navigation";
import { AvailabilityEditor } from "@/components/academic/availability-editor";
import { TeacherInviteCard } from "@/components/academic/teacher-invite-card";
import { TeacherDelete } from "@/components/academic/teachers-view";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { getTeacherInviteSummary } from "@/lib/db/teacher-invites";
import { getTeacher, getTeacherAssignments, getTeacherAvailability } from "@/lib/db/teachers";
import {
  getDraftVersion,
  getPublishedVersion,
  listScheduledClasses,
} from "@/lib/db/timetable";
import { requireWorkspace } from "@/lib/db/workspace-page";
import { formatDay, formatRange } from "@/lib/format";
import Image from "next/image";

export default async function TeacherDetailPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; teacherId: string }>;
}) {
  const { workspaceSlug, teacherId } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const teacher = await getTeacher(teacherId);
  if (!teacher) notFound();
  const [assignments, availability, draft, published, activeInvite] = await Promise.all([
    getTeacherAssignments(teacher.id),
    getTeacherAvailability(teacher.id),
    getDraftVersion(workspace.id),
    getPublishedVersion(workspace.id),
    getTeacherInviteSummary(teacher.id),
  ]);
  const version = draft ?? published;
  const classes = version
    ? (await listScheduledClasses(version.id)).filter((item) => item.teacher_id === teacher.id)
    : [];
  const workload = assignments.reduce((sum, item) => sum + item.weekly_sessions, 0);

  return (
    <div>
      <PageHeader
        title={teacher.full_name}
        description={teacher.official_email}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/w/${workspace.slug}/timetable?teacher=${teacher.id}`}>View timetable</Link>
            </Button>
            <TeacherDelete id={teacher.id} slug={workspace.slug} />
          </div>
        }
      />
      <TeacherInviteCard teacher={teacher} slug={workspace.slug} activeInvite={activeInvite} />
      <div className="grid gap-0 lg:grid-cols-2">
        <section className="border-b border-r border-border">
          <h2 className="px-6 py-3 text-[13px] font-medium">Profile</h2>
          <dl className="border-t border-border">
            {teacher.avatar_url ? (
              <div className="flex items-center gap-3 px-6 py-3">
                <Image
                  src={teacher.avatar_url}
                  alt=""
                  width={56}
                  height={56}
                  unoptimized
                  className="size-14 rounded-full border border-border object-cover"
                />
                <span className="text-[12px] text-muted-foreground">Profile photo</span>
              </div>
            ) : null}
            <Info label="Designation" value={teacher.designation} />
            <Info label="Qualification" value={teacher.qualification} />
            <Info label="Phone" value={teacher.phone ?? "Not provided"} />
            <div className="flex items-center justify-between px-6 py-2.5">
              <dt className="text-[13px] text-muted-foreground">Status</dt>
              <StatusBadge tone={teacher.employment_status === "active" ? "success" : "warning"}>
                {teacher.employment_status.replaceAll("_", " ")}
              </StatusBadge>
            </div>
            <Info label="Weekly sessions" value={`${workload} assigned`} />
          </dl>
        </section>
        <section className="border-b border-border">
          <h2 className="px-6 py-3 text-[13px] font-medium">Availability</h2>
          <AvailabilityEditor teacherId={teacher.id} slug={workspace.slug} windows={availability} />
        </section>
        <section className="border-b border-r border-border">
          <h2 className="px-6 py-3 text-[13px] font-medium">Assigned courses</h2>
          {assignments.length === 0 ? (
            <p className="px-6 pb-6 text-[13px] text-muted-foreground">No course assignments yet.</p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {assignments.map((item) => (
                <li key={item.id} className="px-6 py-2.5 text-[13px]">
                  {item.course.code} {item.course.title} · {item.section.name}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="border-b border-border">
          <h2 className="px-6 py-3 text-[13px] font-medium">Current timetable</h2>
          {classes.length === 0 ? (
            <p className="px-6 pb-6 text-[13px] text-muted-foreground">No scheduled classes in the active draft.</p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {classes.map((item) => (
                <li key={item.id} className="px-6 py-2.5 text-[13px]">
                  {formatDay(item.day_of_week)} {formatRange(item.start_time, item.end_time)} · {item.course.code} · {item.classroom.name}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-6 py-2.5">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[13px]">{value}</dd>
    </div>
  );
}
