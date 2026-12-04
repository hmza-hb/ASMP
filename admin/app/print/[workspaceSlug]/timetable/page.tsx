import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintTimetableActions } from "@/components/timetable/print-timetable-actions";
import { TimetablePrintSheet } from "@/components/timetable/timetable-print-sheet";
import { TimetablePrintStyles } from "@/components/timetable/timetable-print-styles";
import { getAcademicTerms, getPrograms } from "@/lib/db/catalog";
import { listSections } from "@/lib/db/sections";
import { listSemesters } from "@/lib/db/semesters";
import { getDisplayTimetable, listScheduledClasses, listTimetableVersions } from "@/lib/db/timetable";
import { requireWorkspace } from "@/lib/db/workspace-page";
import { firstVersionOfKind, orderVersions } from "@/lib/timetable-versions";
import { buildPrintPages, printTimetableTitle } from "@/lib/timetable-print";

export const metadata: Metadata = {
  title: "Print timetable",
};

export default async function PrintTimetablePage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ version?: string; auto?: string }>;
}) {
  const { workspaceSlug } = await params;
  const query = await searchParams;
  const workspace = await requireWorkspace(workspaceSlug);
  if (!workspace.settings) notFound();

  const [timetable, versions, semesters, sections, terms, programs] = await Promise.all([
    getDisplayTimetable(workspace.id),
    listTimetableVersions(workspace.id),
    listSemesters(workspace.id),
    listSections(workspace.id),
    getAcademicTerms(workspace.academic_year_id),
    getPrograms(workspace.department_id),
  ]);

  const ordered = orderVersions(versions);
  const activeVersion =
    (query.version ? ordered.find((item) => item.id === query.version) : null) ??
    firstVersionOfKind(ordered, "published") ??
    timetable.published ??
    timetable.draft ??
    ordered[0] ??
    null;
  const classes = activeVersion ? await listScheduledClasses(activeVersion.id) : timetable.classes;
  const term =
    terms.find((item) => item.id === activeVersion?.academic_term_id) ??
    terms.find((item) => item.name.toLowerCase() === "spring") ??
    terms[0] ??
    null;
  const program = semesters[0]?.program ?? programs[0] ?? null;
  const title = printTimetableTitle({
    term,
    program,
    versionLabel: activeVersion?.label ?? null,
    openingTime: workspace.settings.opening_time,
  });
  const pages = buildPrintPages({
    classes,
    semesters,
    sections,
    workingDays: workspace.settings.working_days,
    semesterCount: workspace.settings.semester_count,
  });

  return (
    <div className="min-h-full bg-[#e8e8e8] print:bg-white">
      <TimetablePrintStyles />
      <PrintTimetableActions autoPrint={query.auto === "1"} />
      <div className="px-4 py-6 print:p-0">
        <TimetablePrintSheet title={title} pages={pages} />
      </div>
    </div>
  );
}
