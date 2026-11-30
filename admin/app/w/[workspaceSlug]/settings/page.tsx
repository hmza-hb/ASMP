import { SettingsForm } from "@/components/settings/settings-form";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  if (!workspace.settings) {
    return (
      <div className="px-6 py-16 text-[13px] text-muted-foreground">
        Academic configuration is missing for this workspace.
      </div>
    );
  }
  return <SettingsForm workspace={workspace} />;
}
