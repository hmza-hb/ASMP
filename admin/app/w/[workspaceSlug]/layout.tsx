import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/app/workspace-shell";
import { getWorkspaceBySlug, listWorkspaces, rememberWorkspaceSlug } from "@/lib/db/workspaces";
import { getDevIdentity } from "@/lib/session/dev-identity";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const [workspace, workspaces, identity] = await Promise.all([
    getWorkspaceBySlug(workspaceSlug),
    listWorkspaces(),
    getDevIdentity(),
  ]);
  if (!workspace) notFound();
  await rememberWorkspaceSlug(workspace.slug);

  return (
    <WorkspaceShell workspace={workspace} workspaces={workspaces} identity={identity}>
      {children}
    </WorkspaceShell>
  );
}
