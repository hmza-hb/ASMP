"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { completeStudentOnboardingAction } from "@/app/actions/onboarding";
import {
  ChoiceList,
  ChoiceRow,
  EmptyState,
  LoadingState,
} from "@/components/onboarding/student-onboarding-ui";
import { StudentOnboardingShell } from "@/components/onboarding/student-onboarding-shell";
import { NUML_CAMPUSES, type NumlCampusCity } from "@/lib/data/campuses";
import type { DepartmentOption, SectionOption, SemesterOption } from "@/lib/db/catalog";
import { primaryButton, touchHeight } from "@/lib/mobile-layout";
import { isUuid } from "@/lib/session/student-profile";
import { cn } from "@/lib/utils";

const STEP_COUNT = 4;
type Step = 0 | 1 | 2 | 3;
const stepEase = [0.32, 0.72, 0, 1] as const;

const STEP_COPY: Record<Step, { title: string; description?: string }> = {
  0: { title: "Campus", description: "Where you attend NUML." },
  1: { title: "Department", description: "Pick one with a timetable on this campus." },
  2: { title: "Semester" },
  3: { title: "Section" },
};

export function StudentOnboarding({ name: _name }: { name: string }) {
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const [step, setStep] = useState<Step>(0);
  const [city, setCity] = useState<NumlCampusCity>("Islamabad");
  const [departmentSlug, setDepartmentSlug] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [semesters, setSemesters] = useState<SemesterOption[]>([]);
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [pending, start] = useTransition();
  const [direction, setDirection] = useState(1);

  const department = departments.find((item) => item.slug === departmentSlug);
  const semester = semesters.find((item) => item.id === semesterId);
  const copy = STEP_COPY[step] ?? STEP_COPY[0];

  async function loadDepartments(nextCity: string) {
    setLoading(true);
    try {
      const response = await fetch(`/api/catalog?kind=departments&city=${encodeURIComponent(nextCity)}`);
      const json = (await response.json()) as { items: DepartmentOption[] };
      const items = json.items ?? [];
      setDepartments(items);
      const firstReady = items.find((item) => item.hasWorkspace && item.workspaceId && item.id);
      const pick = firstReady ?? items[0];
      setDepartmentSlug(pick?.slug ?? "");
      setWorkspaceId(pick?.workspaceId ?? "");
    } finally {
      setLoading(false);
    }
  }

  async function loadSemesters(nextWorkspace: string) {
    setLoading(true);
    try {
      const response = await fetch(`/api/catalog?kind=semesters&workspaceId=${nextWorkspace}`);
      const json = (await response.json()) as { items: SemesterOption[] };
      const items = json.items ?? [];
      setSemesters(items);
      setSemesterId(items[0]?.id ?? "");
    } finally {
      setLoading(false);
    }
  }

  async function loadSections(nextWorkspace: string, nextSemester: string) {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/catalog?kind=sections&workspaceId=${nextWorkspace}&semesterId=${nextSemester}`,
      );
      const json = (await response.json()) as { items: SectionOption[] };
      const items = json.items ?? [];
      setSections(items);
      setSectionId(items[0]?.id ?? "");
    } finally {
      setLoading(false);
    }
  }

  const departmentReady = Boolean(department?.id && isUuid(department.id));
  const canContinue =
    (step === 0 && city) ||
    (step === 1 && departmentReady) ||
    (step === 2 && semesterId) ||
    (step === 3 && sectionId);

  const nextLabel = pending
    ? "Saving"
    : step === 3 || (step === 1 && departmentReady && !department?.hasWorkspace)
      ? "Done"
      : loading
        ? "Wait"
        : "Next";

  function goToStep(next: Step, dir: 1 | -1) {
    setDirection(dir);
    setStep(next);
  }

  return (
    <StudentOnboardingShell
      step={step}
      stepCount={STEP_COUNT}
      direction={direction}
      title={copy.title}
      description={copy.description}
      footer={
        <div className="flex gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => goToStep(Math.max(0, step - 1) as Step, -1)}
              className={cn(
                touchHeight,
                "flex flex-1 items-center justify-center rounded-full bg-white text-[17px] font-medium ring-1 ring-black/8",
              )}
            >
              Back
            </button>
          ) : null}
          <button
            type="button"
            disabled={!canContinue || pending || loading}
            className={cn(primaryButton, "rounded-full bg-[#1c1c1e] text-white", step > 0 ? "flex-[1.4]" : "w-full")}
            onClick={() => void onPrimary()}
          >
            {nextLabel}
          </button>
        </div>
      }
    >
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          initial={reduce ? false : { opacity: 0, x: direction > 0 ? 32 : -32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: direction > 0 ? -24 : 24 }}
          transition={{ duration: 0.3, ease: stepEase }}
        >
        {step === 0 ? (
          <ChoiceList>
            {NUML_CAMPUSES.map((campus) => (
              <ChoiceRow
                key={campus.city}
                active={city === campus.city}
                title={campus.label}
                onClick={() => {
                  setCity(campus.city);
                  setDepartmentSlug("");
                  setWorkspaceId("");
                  setDepartments([]);
                  setSemesterId("");
                  setSectionId("");
                }}
              />
            ))}
          </ChoiceList>
        ) : null}

        {step === 1 ? (
          <>
            {loading ? <LoadingState /> : null}
            {!loading && departments.length === 0 ? (
              <EmptyState body="Could not load departments. Try again." />
            ) : null}
            {!loading && departments.length > 0 ? (
              <ChoiceList>
                {departments.map((item) => (
                  <ChoiceRow
                    key={item.slug}
                    active={departmentSlug === item.slug}
                    title={item.name}
                    hint={item.hasWorkspace ? undefined : "No timetable yet"}
                    onClick={() => {
                      setDepartmentSlug(item.slug);
                      setWorkspaceId(item.workspaceId);
                    }}
                  />
                ))}
              </ChoiceList>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            {loading ? <LoadingState /> : null}
            {!loading && semesters.length === 0 ? (
              <EmptyState body="No semesters listed." />
            ) : null}
            {!loading && semesters.length > 0 ? (
              <ChoiceList>
                {semesters.map((item) => (
                  <ChoiceRow
                    key={item.id}
                    active={semesterId === item.id}
                    title={item.name}
                    onClick={() => setSemesterId(item.id)}
                  />
                ))}
              </ChoiceList>
            ) : null}
          </>
        ) : null}

        {step === 3 ? (
          <>
            {loading ? <LoadingState /> : null}
            {!loading && sections.length === 0 ? (
              <EmptyState body="No sections for this semester." />
            ) : null}
            {!loading && sections.length > 0 ? (
              <ChoiceList>
                {sections.map((item) => (
                  <ChoiceRow
                    key={item.id}
                    active={sectionId === item.id}
                    title={item.name}
                    onClick={() => setSectionId(item.id)}
                  />
                ))}
              </ChoiceList>
            ) : null}
          </>
        ) : null}
        </motion.div>
      </AnimatePresence>
    </StudentOnboardingShell>
  );

  async function onPrimary() {
    if (step === 0) {
      await loadDepartments(city);
      goToStep(1, 1);
      return;
    }
    if (step === 1 && department) {
      if (!department.hasWorkspace || !department.workspaceId) {
        void saveAndGoHome({
          workspaceId: null,
          semesterId: null,
          sectionId: null,
          programId: null,
        });
        return;
      }
      await loadSemesters(department.workspaceId);
      goToStep(2, 1);
      return;
    }
    if (step === 2 && department) {
      await loadSections(department.workspaceId, semesterId);
      goToStep(3, 1);
      return;
    }
    if (!department) return;
    void saveAndGoHome({
      workspaceId: department.workspaceId || null,
      semesterId: semesterId || null,
      sectionId: sectionId || null,
      programId: semester?.program_id ?? null,
    });
  }

  function saveAndGoHome(input: {
    workspaceId: string | null;
    semesterId: string | null;
    sectionId: string | null;
    programId: string | null;
  }) {
    if (!department?.id || !isUuid(department.id)) {
      toast.error("Pick a department and try again.");
      return;
    }
    start(async () => {
      const institutionId =
        department.institutionId ||
        (await fetch(`/api/catalog?kind=institution&city=${encodeURIComponent(city)}`)
          .then((r) => r.json())
          .then((j: { id: string | null }) => j.id)
          .catch(() => null));

      const result = await completeStudentOnboardingAction({
        campusCity: city,
        departmentId: department.id,
        workspaceId: input.workspaceId,
        institutionId: institutionId || null,
        programId: input.programId,
        semesterId: input.semesterId,
        sectionId: input.sectionId,
      });
      if (result && !result.ok) {
        toast.error(result.error);
        return;
      }
      router.push("/home");
      router.refresh();
    });
  }
}