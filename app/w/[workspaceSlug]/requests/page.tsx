import { RequestsView } from "@/components/operations/requests-view";
import { listRequests } from "@/lib/db/requests";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function RequestsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const requests = await listRequests(workspace.id);
  return <RequestsView slug={workspace.slug} workspaceId={workspace.id} requests={requests} />;
}
