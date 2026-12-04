import { redirect } from "next/navigation";
import { SetupScreen } from "@/components/app/setup-screen";
import { findPublishedWorkspaceSlug } from "@/lib/db/timetable";
import { listWorkspaces } from "@/lib/db/workspaces";
import { getLastWorkspaceSlug } from "@/lib/session/dev-identity";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!isSupabaseConfigured()) {
    return <SetupScreen />;
  }

  try {
    const [workspaces, lastSlug] = await Promise.all([listWorkspaces(), getLastWorkspaceSlug()]);
    if (workspaces.length === 0) {
      redirect("/onboarding");
    }
    const remembered = workspaces.find((item) => item.slug === lastSlug);
    const publishedSlug = remembered
      ? null
      : await findPublishedWorkspaceSlug(workspaces[0]!.department_id);
    const match =
      remembered ??
      workspaces.find((item) => item.slug === publishedSlug) ??
      workspaces[0];
    redirect(`/w/${match.slug}`);
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return <SetupScreen />;
  }
}
