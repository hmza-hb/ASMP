"use client";

import { AppSidebar } from "@/components/app/sidebar";
import { CommandMenu } from "@/components/app/command-menu";
import { PageFade } from "@/components/app/page-fade";
import type { DevIdentity, WorkspaceWithRelations } from "@/types/database";

export function WorkspaceShell({
  workspace,
  workspaces,
  identity,
  children,
}: {
  workspace: WorkspaceWithRelations;
  workspaces: WorkspaceWithRelations[];
  identity: DevIdentity;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppSidebar workspace={workspace} workspaces={workspaces} identity={identity} />
      <main className="min-w-0 flex-1 overflow-y-auto">
        <PageFade>{children}</PageFade>
      </main>
      <CommandMenu slug={workspace.slug} />
    </div>
  );
}
