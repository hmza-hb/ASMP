import { TeachersView } from "@/components/academic/teachers-view";
import { listTeachers } from "@/lib/db/teachers";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function TeachersPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { workspaceSlug } = await params;
  const { new: isNew } = await searchParams;
  const workspace = await requireWorkspace(workspaceSlug);
  const teachers = await listTeachers(workspace.id);
  return (
    <TeachersView
      workspaceId={workspace.id}
      departmentId={workspace.department_id}
      slug={workspace.slug}
      teachers={teachers}
      openCreate={isNew === "1"}
    />
  );
}
