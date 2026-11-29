import { notFound } from "next/navigation";
import { getWorkspaceBySlug } from "@/lib/db/workspaces";

export async function requireWorkspace(slug: string) {
  const workspace = await getWorkspaceBySlug(slug);
  if (!workspace) notFound();
  return workspace;
}
