import { SemestersView } from "@/components/academic/simple-forms";
import { getAcademicTerms, getPrograms } from "@/lib/db/catalog";
import { listSemesters } from "@/lib/db/semesters";
import { requireWorkspace } from "@/lib/db/workspace-page";

export default async function SemestersPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const workspace = await requireWorkspace(workspaceSlug);
  const [semesters, programs, terms] = await Promise.all([
    listSemesters(workspace.id),
    getPrograms(workspace.department_id),
    getAcademicTerms(workspace.academic_year_id),
  ]);
  return (
    <SemestersView
      workspaceId={workspace.id}
      academicYearId={workspace.academic_year_id}
      slug={workspace.slug}
      semesters={semesters}
      programs={programs}
      terms={terms}
    />
  );
}
