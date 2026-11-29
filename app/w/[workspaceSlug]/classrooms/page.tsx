import { ClassroomsView } from "@/components/academic/simple-forms";
import { listClassrooms } from "@/lib/db/classrooms";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function ClassroomsPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { workspaceSlug } = await params;
  const { new: isNew } = await searchParams;
  const workspace = await requireWorkspace(workspaceSlug);
  const classrooms = await listClassrooms(workspace.institution_id);
  return (
    <ClassroomsView
      institutionId={workspace.institution_id}
      slug={workspace.slug}
      classrooms={classrooms}
      openCreate={isNew === "1"}
    />
  );
}
