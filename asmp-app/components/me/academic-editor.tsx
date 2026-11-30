"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { completeStudentOnboardingAction } from "@/app/actions/onboarding";
import { ChoiceList, ChoiceRow, EmptyState, LoadingState } from "@/components/onboarding/student-onboarding-ui";
import { NUML_CAMPUSES } from "@/lib/data/campuses";
import type { DepartmentOption, ProgramOption, SectionOption, SemesterOption } from "@/lib/db/catalog";
import { primaryButton } from "@/lib/mobile-layout";
import { isUuid } from "@/lib/session/student-profile";
import { cn } from "@/lib/utils";

export type AcademicDraft = {
  campusCity: string;
  departmentId: string;
  workspaceId: string | null;
  institutionId: string | null;
  programId: string | null;
  semesterId: string | null;
  sectionId: string | null;
};

async function catalog<T>(query: string) {
  const response = await fetch(`/api/catalog?${query}`);
  const json = (await response.json()) as { items?: T[] };
  return json.items ?? [];
}

export function AcademicEditor({
  open,
  onClose,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  initial: AcademicDraft;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [loading, setLoading] = useState(false);
  const [city, setCity] = useState(initial.campusCity);
  const [departmentId, setDepartmentId] = useState(initial.departmentId);
  const [programId, setProgramId] = useState(initial.programId ?? "");
  const [semesterId, setSemesterId] = useState(initial.semesterId ?? "");
  const [sectionId, setSectionId] = useState(initial.sectionId ?? "");
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [semesters, setSemesters] = useState<SemesterOption[]>([]);
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [openField, setOpenField] = useState<"campus" | "department" | "class" | "semester" | "section" | null>(
    "department",
  );

  const department = departments.find((item) => item.id === departmentId);
  const workspaceId = department?.workspaceId || initial.workspaceId || "";

  const visibleSemesters = useMemo(() => {
    if (!programId) return semesters;
    const matched = semesters.filter((item) => item.program_id === programId);
    return matched.length > 0 ? matched : semesters;
  }, [semesters, programId]);

  useEffect(() => {
    if (!open) return;
    setCity(initial.campusCity);
    setDepartmentId(initial.departmentId);
    setProgramId(initial.programId ?? "");
    setSemesterId(initial.semesterId ?? "");
    setSectionId(initial.sectionId ?? "");
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    void catalog<DepartmentOption>(`kind=departments&city=${encodeURIComponent(city)}`)
      .then((items) => {
        if (cancelled) return;
        setDepartments(items);
        const current = items.find((item) => item.id === departmentId);
        if (!current) {
          const pick = items.find((item) => item.hasWorkspace) ?? items[0];
          setDepartmentId(pick?.id ?? "");
          setProgramId("");
          setSemesterId("");
          setSectionId("");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, city]);

  useEffect(() => {
    if (!open || !departmentId || !isUuid(departmentId)) {
      setPrograms([]);
      return;
    }
    let cancelled = false;
    void catalog<ProgramOption>(`kind=programs&departmentId=${departmentId}`).then((items) => {
      if (cancelled) return;
      setPrograms(items);
      if (items.length === 1 && !programId) setProgramId(items[0].id);
    });
    return () => {
      cancelled = true;
    };
  }, [open, departmentId]);

  useEffect(() => {
    if (!open || !workspaceId) {
      setSemesters([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void catalog<SemesterOption>(`kind=semesters&workspaceId=${workspaceId}`)
      .then((items) => {
        if (cancelled) return;
        setSemesters(items);
        if (semesterId && !items.some((item) => item.id === semesterId)) {
          setSemesterId(items[0]?.id ?? "");
          setSectionId("");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, workspaceId]);

  useEffect(() => {
    if (!open || !workspaceId || !semesterId) {
      setSections([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void catalog<SectionOption>(
      `kind=sections&workspaceId=${workspaceId}&semesterId=${semesterId}`,
    )
      .then((items) => {
        if (cancelled) return;
        setSections(items);
        if (sectionId && !items.some((item) => item.id === sectionId)) {
          setSectionId(items[0]?.id ?? "");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, workspaceId, semesterId]);

  function save() {
    if (!department || !isUuid(department.id)) {
      toast.error("Pick a department.");
      return;
    }
    start(async () => {
      const institutionId =
        department.institutionId ||
        (await fetch(`/api/catalog?kind=institution&city=${encodeURIComponent(city)}`)
          .then((r) => r.json())
          .then((j: { id: string | null }) => j.id)
          .catch(() => null));
      const semester = visibleSemesters.find((item) => item.id === semesterId);
      const result = await completeStudentOnboardingAction({
        campusCity: city,
        departmentId: department.id,
        workspaceId: department.workspaceId || null,
        institutionId: institutionId || null,
        programId: programId || semester?.program_id || null,
        semesterId: semesterId || null,
        sectionId: sectionId || null,
      });
      if (result && !result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Class details updated");
      router.refresh();
      onClose();
    });
  }

  return (
    <AnimatePresence>
      {open ? (
        <div className="absolute inset-0 z-40 flex flex-col overflow-hidden">
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal
            aria-label="Edit class details"
            className="relative z-10 mt-auto flex max-h-[92%] flex-col rounded-t-[24px] bg-[#F2F2F7] shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 400 }}
          >
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-black/15" />
            <header className="flex items-center justify-between px-5 pb-2 pt-3">
              <h2 className="text-[17px] font-semibold tracking-tight">Edit class</h2>
              <button
                type="button"
                onClick={onClose}
                className="grid size-10 place-items-center rounded-full bg-black/[0.06] active:opacity-70"
                aria-label="Close"
              >
                <X className="size-5" strokeWidth={2} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
              {loading ? <LoadingState /> : null}

              <Accordion
                label="Campus"
                value={city}
                open={openField === "campus"}
                onToggle={() => setOpenField(openField === "campus" ? null : "campus")}
              >
                <ChoiceList>
                  {NUML_CAMPUSES.map((item) => (
                    <ChoiceRow
                      key={item.city}
                      title={item.label}
                      hint={item.subtitle}
                      active={city === item.city}
                      onClick={() => {
                        setCity(item.city);
                        setOpenField("department");
                      }}
                    />
                  ))}
                </ChoiceList>
              </Accordion>

              <Accordion
                label="Department"
                value={department?.name}
                open={openField === "department"}
                onToggle={() => setOpenField(openField === "department" ? null : "department")}
              >
                {departments.length === 0 ? (
                  <EmptyState body="No departments for this campus yet." />
                ) : (
                  <ChoiceList>
                    {departments.map((item) => (
                      <ChoiceRow
                        key={item.id || item.slug}
                        title={item.name}
                        hint={item.hasWorkspace ? item.workspaceName : "No timetable yet"}
                        active={departmentId === item.id}
                        onClick={() => {
                          setDepartmentId(item.id);
                          setProgramId("");
                          setSemesterId("");
                          setSectionId("");
                          setOpenField(programs.length ? "class" : "semester");
                        }}
                      />
                    ))}
                  </ChoiceList>
                )}
              </Accordion>

              {programs.length > 0 ? (
                <Accordion
                  label="Class"
                  value={programs.find((item) => item.id === programId)?.name}
                  open={openField === "class"}
                  onToggle={() => setOpenField(openField === "class" ? null : "class")}
                >
                  <ChoiceList>
                    {programs.map((item) => (
                      <ChoiceRow
                        key={item.id}
                        title={item.name}
                        hint={item.code}
                        active={programId === item.id}
                        onClick={() => {
                          setProgramId(item.id);
                          setSemesterId("");
                          setSectionId("");
                          setOpenField("semester");
                        }}
                      />
                    ))}
                  </ChoiceList>
                </Accordion>
              ) : null}

              <Accordion
                label="Semester"
                value={visibleSemesters.find((item) => item.id === semesterId)?.name}
                open={openField === "semester"}
                onToggle={() => setOpenField(openField === "semester" ? null : "semester")}
              >
                {visibleSemesters.length === 0 ? (
                  <EmptyState body="Pick a department with a published timetable first." />
                ) : (
                  <ChoiceList>
                    {visibleSemesters.map((item) => (
                      <ChoiceRow
                        key={item.id}
                        title={item.name}
                        active={semesterId === item.id}
                        onClick={() => {
                          setSemesterId(item.id);
                          setSectionId("");
                          setOpenField("section");
                        }}
                      />
                    ))}
                  </ChoiceList>
                )}
              </Accordion>

              <Accordion
                label="Section"
                value={sections.find((item) => item.id === sectionId)?.name}
                open={openField === "section"}
                onToggle={() => setOpenField(openField === "section" ? null : "section")}
              >
                {sections.length === 0 ? (
                  <EmptyState body="No sections for this semester." />
                ) : (
                  <ChoiceList>
                    {sections.map((item) => (
                      <ChoiceRow
                        key={item.id}
                        title={item.name}
                        active={sectionId === item.id}
                        onClick={() => {
                          setSectionId(item.id);
                          setOpenField(null);
                        }}
                      />
                    ))}
                  </ChoiceList>
                )}
              </Accordion>
            </div>

            <div className="px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
              <button
                type="button"
                disabled={pending || !departmentId}
                onClick={save}
                className={cn(primaryButton, "bg-black text-white")}
              >
                {pending ? "Saving" : "Save"}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

function Accordion({
  label,
  value,
  open,
  onToggle,
  children,
}: {
  label: string;
  value?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="mb-3">
      <button
        type="button"
        onClick={onToggle}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[16px] bg-white px-4 text-left ring-1 ring-black/5 active:bg-black/[0.03]"
      >
        <span className="text-[13px] font-medium text-muted">{label}</span>
        <span className="max-w-[65%] truncate text-[15px] font-semibold">
          {value?.trim() || "Choose"}
        </span>
      </button>
      {open ? <div className="mt-2">{children}</div> : null}
    </section>
  );
}
