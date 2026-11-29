import { EventsView } from "@/components/operations/events-view";
import { listClassrooms } from "@/lib/db/classrooms";
import { listEvents } from "@/lib/db/events";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function EventsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const [events, classrooms] = await Promise.all([
    listEvents(workspace.id, workspace.institution_id),
    listClassrooms(workspace.institution_id),
  ]);
  return (
    <EventsView
      slug={workspace.slug}
      workspaceId={workspace.id}
      institutionId={workspace.institution_id}
      events={events}
      classrooms={classrooms}
    />
  );
}
