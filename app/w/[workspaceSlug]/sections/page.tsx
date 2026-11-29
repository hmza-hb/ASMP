import { SectionsView } from "@/components/academic/simple-forms";
import { getPrograms } from "@/lib/db/catalog";
import { listSections } from "@/lib/db/sections";
import { listSemesters } from "@/lib/db/semesters";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function SectionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { workspaceSlug } = await params;
  const { new: isNew } = await searchParams;
  const workspace = await requireWorkspace(workspaceSlug);
  const [sections, semesters, programs] = await Promise.all([
    listSections(workspace.id),
    listSemesters(workspace.id),
    getPrograms(workspace.department_id),
  ]);
  return (
    <SectionsView
      workspaceId={workspace.id}
      slug={workspace.slug}
      sections={sections}
      semesters={semesters}
      programs={programs}
      openCreate={isNew === "1"}
    />
  );
}
