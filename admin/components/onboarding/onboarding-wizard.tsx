"use client";

import { Building2, GraduationCap, Mail, MapPin, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { completeNumlOnboardingAction, requestHodCodeAction } from "@/app/actions/onboarding";
import { DevAuthBanner } from "@/components/onboarding/dev-auth-banner";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Field } from "@/components/app/field";
import { NumlMark } from "@/components/app/logo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { NUML_ACADEMIC_YEARS } from "@/lib/data/academic-years";
import { NUML_CAMPUSES } from "@/lib/data/campuses";
import { DEFAULT_WORKING_DAYS, DAY_NAMES } from "@/lib/data/catalogs";
import { DEPARTMENT_MASTER } from "@/lib/data/departments";
import { INSTITUTION_MASTER } from "@/lib/data/institutions";
import { numlWorkspaceName } from "@/lib/format";
import { numlOnboardingSchema, type NumlOnboardingInput } from "@/lib/validators/schemas";

const STEPS = ["Campus", "Department", "Year", "Sign in", "Launch"] as const;

export function OnboardingWizard() {
  const reduce = useReducedMotion() ?? false;
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [codePending, startCodeTransition] = useTransition();
  const [authPhase, setAuthPhase] = useState<"email" | "code">("email");
  const [devHint, setDevHint] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const defaultYear =
    NUML_ACADEMIC_YEARS.find((item) => item.isCurrent) ?? NUML_ACADEMIC_YEARS[0];
  const defaultCampus = NUML_CAMPUSES[0];
  const defaultDepartment = DEPARTMENT_MASTER[0];

  const form = useForm<NumlOnboardingInput>({
    defaultValues: {
      campusCity: defaultCampus.city,
      departmentSlug: defaultDepartment.slug,
      academicYearKey: defaultYear.key,
      hodEmail: "",
      verificationCode: "",
      workspaceName: numlWorkspaceName(defaultCampus.city, defaultDepartment.name),
      semesterCount: 8,
      workingDays: DEFAULT_WORKING_DAYS,
      openingTime: "08:00",
      closingTime: "17:00",
      lectureDurationMinutes: 75,
      breakDurationMinutes: 15,
      lunchBreakEnabled: false,
      lunchBreakStart: "13:00",
      lunchBreakEnd: "14:00",
      slotPreference: "morning",
      avoidTeacherBackToBack: true,
      reduceStudentIdle: true,
      distributeLectures: true,
      balanceTeacherWorkload: true,
      maxDailyLecturesPerSection: 4,
    },
  });

  const values = form.watch();
  const selectedDepartment = DEPARTMENT_MASTER.find((item) => item.slug === values.departmentSlug);
  const selectedYear = NUML_ACADEMIC_YEARS.find((item) => item.key === values.academicYearKey);

  const summary = useMemo(
    () => [
      ["University", INSTITUTION_MASTER.name],
      ["Campus", values.campusCity],
      ["Department", selectedDepartment?.name ?? ""],
      ["Academic year", selectedYear?.label ?? ""],
      ["Head of department", values.hodEmail || "—"],
      ["Workspace", values.workspaceName ?? ""],
    ],
    [selectedDepartment?.name, selectedYear?.label, values],
  );

  function syncWorkspaceName(campusCity: string, departmentSlug: string) {
    const dept = DEPARTMENT_MASTER.find((item) => item.slug === departmentSlug);
    if (dept) {
      form.setValue("workspaceName", numlWorkspaceName(campusCity, dept.name));
    }
  }

  async function next() {
    if (step === 0 && !values.campusCity) {
      toast.error("Select your campus city.");
      return;
    }
    if (step === 1 && !values.departmentSlug) {
      toast.error("Select your department.");
      return;
    }
    if (step === 2 && !values.academicYearKey) {
      toast.error("Select the academic year.");
      return;
    }
    if (step === 3) {
      if (authPhase === "email") {
        const emailValid = await form.trigger("hodEmail");
        if (!emailValid) return;
        startCodeTransition(async () => {
          const result = await requestHodCodeAction({ hodEmail: values.hodEmail });
          if (result && "ok" in result && !result.ok) {
            toast.error(result.error);
            return;
          }
          setDevHint(result && "ok" in result && result.ok ? result.data.devHint : null);
          setAuthPhase("code");
          toast.success("Verification code sent (simulated in development).");
        });
        return;
      }
      const codeValid = await form.trigger(["hodEmail", "verificationCode"]);
      if (!codeValid) return;
    }
    setStep((current) => current + 1);
  }

  function back() {
    if (step === 3 && authPhase === "code") {
      setAuthPhase("email");
      return;
    }
    setStep((current) => Math.max(0, current - 1));
  }

  function submit(data: NumlOnboardingInput) {
    const parsed = numlOnboardingSchema.safeParse(data);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your details.");
      return;
    }
    startTransition(async () => {
      const result = await completeNumlOnboardingAction(parsed.data);
      if (result && "ok" in result && !result.ok) {
        toast.error(result.error);
      }
    });
  }

  return (
    <OnboardingShell step={step} steps={STEPS}>
      <div className="lg:hidden">
        <NumlMark />
      </div>
      <h2 className="mt-4 text-[24px] font-medium tracking-tight lg:mt-0">
        {STEPS[step]}
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {step === 0 && "Choose the NUML campus you administer."}
        {step === 1 && "Pick the department workspace you are opening."}
        {step === 2 && "Select the academic year for timetabling."}
        {step === 3 && "Verify you are the head of department with an official email."}
        {step === 4 && "Review scheduling defaults, then open your workspace."}
      </p>

      <QuickStepper step={step} steps={STEPS} reduceMotion={reduce} className="mt-6 lg:hidden" />

      <form className="mt-8" onSubmit={form.handleSubmit(submit)}>
        <motion.div
          key={`${step}-${authPhase}`}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="grid gap-4"
        >
          {step === 0 ? (
            <motion.div className="grid gap-2 sm:grid-cols-2">
              {NUML_CAMPUSES.map((campus) => {
                const active = values.campusCity === campus.city;
                return (
                  <button
                    key={campus.city}
                    type="button"
                    onClick={() => {
                      form.setValue("campusCity", campus.city);
                      syncWorkspaceName(campus.city, values.departmentSlug);
                    }}
                    className={[
                      "flex items-start gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                      active
                        ? "border-foreground bg-muted/50"
                        : "border-border hover:border-foreground/40",
                    ].join(" ")}
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <span>
                      <span className="block text-[13px] font-medium">{campus.label}</span>
                      <span className="text-[12px] text-muted-foreground">{campus.subtitle}</span>
                    </span>
                  </button>
                );
              })}
            </motion.div>
          ) : null}

          {step === 1 ? (
            <motion.div className="grid gap-2 sm:grid-cols-2">
              {DEPARTMENT_MASTER.map((department) => {
                const active = values.departmentSlug === department.slug;
                return (
                  <button
                    key={department.slug}
                    type="button"
                    onClick={() => {
                      form.setValue("departmentSlug", department.slug);
                      syncWorkspaceName(values.campusCity, department.slug);
                    }}
                    className={[
                      "rounded-xl border px-3 py-3 text-left transition-colors",
                      active
                        ? "border-foreground bg-muted/50"
                        : "border-border hover:border-foreground/40",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-2">
                      <Building2 className="size-4 text-muted-foreground" />
                      <span className="text-[13px] font-medium">{department.name}</span>
                    </div>
                    <p className="mt-1 pl-6 text-[12px] text-muted-foreground">
                      {department.defaultProgram.name} ({department.defaultProgram.code})
                    </p>
                  </button>
                );
              })}
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div className="grid gap-2">
              {NUML_ACADEMIC_YEARS.map((year) => {
                const active = values.academicYearKey === year.key;
                return (
                  <button
                    key={year.key}
                    type="button"
                    onClick={() => form.setValue("academicYearKey", year.key)}
                    className={[
                      "flex items-center justify-between rounded-xl border px-3 py-3 text-left transition-colors",
                      active
                        ? "border-foreground bg-muted/50"
                        : "border-border hover:border-foreground/40",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-2">
                      <GraduationCap className="size-4 text-muted-foreground" />
                      <span className="text-[13px] font-medium">{year.label}</span>
                    </div>
                    {year.isCurrent ? (
                      <span className="rounded-full bg-foreground px-2 py-0.5 text-[10px] font-medium text-background">
                        Current
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div className="grid gap-4">
              <DevAuthBanner devHint={devHint} />
              {authPhase === "email" ? (
                <>
                  <Field
                    label="Head of department email"
                    hint="We will send a one-time code to this official address."
                    error={form.formState.errors.hodEmail?.message}
                  >
                    <motion.div className="relative">
                      <Mail className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                      <Input
                        className="pl-9"
                        type="email"
                        placeholder="hod@numl.edu.pk"
                        {...form.register("hodEmail")}
                      />
                    </motion.div>
                  </Field>
                </>
              ) : (
                <>
                  <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-[13px]">
                    <p className="text-muted-foreground">Code sent to</p>
                    <p className="font-medium">{values.hodEmail}</p>
                  </div>
                  <Field
                    label="Verification code"
                    error={form.formState.errors.verificationCode?.message}
                  >
                    <motion.div className="relative">
                      <ShieldCheck className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                      <Input
                        className="pl-9 tracking-widest"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="6-digit code"
                        {...form.register("verificationCode")}
                      />
                    </motion.div>
                  </Field>
                </>
              )}
            </motion.div>
          ) : null}

          {step === 4 ? (
            <motion.div className="grid gap-4">
              <div className="overflow-hidden rounded-xl border border-border">
                {summary.map(([label, value]) => (
                  <motion.div
                    key={label}
                    className="flex items-center justify-between border-b border-border px-3 py-2.5 last:border-b-0"
                  >
                    <span className="text-[13px] text-muted-foreground">{label}</span>
                    <span className="max-w-[60%] truncate text-right text-[13px] font-medium">{value}</span>
                  </motion.div>
                ))}
              </div>

              <Field
                label="Workspace name"
                hint="Used in the sidebar and workspace switcher."
              >
                <Input
                  disabled
                  value={numlWorkspaceName(
                    values.campusCity,
                    selectedDepartment?.name ?? "",
                  )}
                />
              </Field>

              <div className="rounded-xl border border-border">
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-3 py-2.5 text-[13px] font-medium"
                  onClick={() => setShowAdvanced((value) => !value)}
                >
                  Scheduling defaults
                  <span className="text-muted-foreground">{showAdvanced ? "Hide" : "Customize"}</span>
                </button>
                {showAdvanced ? (
                  <motion.div className="grid gap-3 border-t border-border px-3 py-3">
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Semesters">
                        <Input type="number" {...form.register("semesterCount")} />
                      </Field>
                      <Field label="Lecture (min)">
                        <Input type="number" {...form.register("lectureDurationMinutes")} />
                      </Field>
                      <Field label="Opens">
                        <Input type="time" {...form.register("openingTime")} />
                      </Field>
                      <Field label="Closes">
                        <Input type="time" {...form.register("closingTime")} />
                      </Field>
                    </div>
                    <Field label="Working days">
                      <motion.div className="flex flex-wrap gap-3">
                        {DAY_NAMES.slice(0, 5).map((day) => {
                          const checked = values.workingDays.includes(day);
                          return (
                            <label key={day} className="flex items-center gap-2 text-[13px] capitalize">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(value) => {
                                  const next = value
                                    ? [...values.workingDays, day]
                                    : values.workingDays.filter((item) => item !== day);
                                  form.setValue("workingDays", next, { shouldValidate: true });
                                }}
                              />
                              {day.slice(0, 3)}
                            </label>
                          );
                        })}
                      </motion.div>
                    </Field>
                    <Field label="Slot preference">
                      <Select
                        value={values.slotPreference}
                        onValueChange={(value) =>
                          form.setValue("slotPreference", value as NumlOnboardingInput["slotPreference"])
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">Morning</SelectItem>
                          <SelectItem value="balanced">Balanced</SelectItem>
                          <SelectItem value="afternoon">Afternoon</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                      <span className="text-[13px]">Lunch break</span>
                      <Switch
                        checked={values.lunchBreakEnabled}
                        onCheckedChange={(value) => form.setValue("lunchBreakEnabled", value)}
                      />
                    </div>
                  </motion.div>
                ) : (
                  <p className="border-t border-border px-3 py-2.5 text-[12px] text-muted-foreground">
                    Weekdays 8:00–17:00 · 75-minute periods · 15-minute breaks · 8 semesters
                  </p>
                )}
              </div>
            </motion.div>
          ) : null}
        </motion.div>

        <motion.div className="mt-8 flex items-center justify-between">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={back}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 4 ? (
            <Button
              type="button"
              loading={step === 3 && authPhase === "email" ? codePending : false}
              onClick={() => void next()}
            >
              {step === 3 && authPhase === "email" ? "Send verification code" : "Continue"}
            </Button>
          ) : (
            <Button type="submit" loading={pending}>
              {pending ? "Opening workspace..." : "Enter department"}
            </Button>
          )}
        </motion.div>
      </form>
    </OnboardingShell>
  );
}

function QuickStepper({
  step,
  steps,
  reduceMotion,
  className,
}: {
  step: number;
  steps: readonly string[];
  reduceMotion: boolean;
  className?: string;
}) {
  return (
    <div className={["flex gap-1.5", className].filter(Boolean).join(" ")}>
      {steps.map((label, index) => (
        <motion.div key={label} className="flex-1">
          <div className="h-1 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full bg-foreground"
              initial={false}
              animate={{ width: step >= index ? "100%" : "0%" }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}