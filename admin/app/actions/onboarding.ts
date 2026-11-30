"use server";

import { redirect } from "next/navigation";
import {
  requestHodVerificationCode,
  verifyHodVerificationCode,
} from "@/lib/auth/hod-verification";
import { DEPARTMENT_MASTER } from "@/lib/data/departments";
import { ensureNumlCatalog } from "@/lib/db/numl-catalog";
import { createWorkspace, rememberWorkspaceSlug } from "@/lib/db/workspaces";
import { numlWorkspaceName, numlWorkspaceSlug } from "@/lib/format";
import { fromUnknown, ok } from "@/lib/result";
import { upsertHodIdentity } from "@/lib/session/hod-identity";
import { hodEmailSchema, numlOnboardingSchema, type OnboardingInput } from "@/lib/validators/schemas";

export async function requestHodCodeAction(input: unknown) {
  const parsed = hodEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }
  const result = await requestHodVerificationCode(parsed.data.hodEmail);
  if (!result.ok) {
    return { ok: false as const, error: result.error };
  }
  return ok({
    devHint: result.devHint ?? null,
  });
}

export async function completeNumlOnboardingAction(input: unknown) {
  const parsed = numlOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid onboarding details.",
    };
  }

  const verification = await verifyHodVerificationCode(
    parsed.data.hodEmail,
    parsed.data.verificationCode,
  );
  if (!verification.ok) {
    return { ok: false as const, error: verification.error };
  }

  try {
    const identity = await upsertHodIdentity(parsed.data.hodEmail);
    const catalog = await ensureNumlCatalog({
      campusCity: parsed.data.campusCity,
      departmentSlug: parsed.data.departmentSlug,
      academicYearKey: parsed.data.academicYearKey,
    });

    const department =
      DEPARTMENT_MASTER.find((item) => item.slug === parsed.data.departmentSlug) ??
      DEPARTMENT_MASTER[0];

    const workspaceName = numlWorkspaceName(parsed.data.campusCity, department.name);

    const workspacePayload = {
      institutionId: catalog.institutionId,
      departmentId: catalog.departmentId,
      academicYearId: catalog.academicYearId,
      workspaceName,
      semesterCount: parsed.data.semesterCount,
      workingDays: parsed.data.workingDays,
      openingTime: parsed.data.openingTime,
      closingTime: parsed.data.closingTime,
      lectureDurationMinutes: parsed.data.lectureDurationMinutes,
      breakDurationMinutes: parsed.data.breakDurationMinutes,
      lunchBreakEnabled: parsed.data.lunchBreakEnabled,
      lunchBreakStart: parsed.data.lunchBreakStart,
      lunchBreakEnd: parsed.data.lunchBreakEnd,
      slotPreference: parsed.data.slotPreference,
      avoidTeacherBackToBack: parsed.data.avoidTeacherBackToBack,
      reduceStudentIdle: parsed.data.reduceStudentIdle,
      distributeLectures: parsed.data.distributeLectures,
      balanceTeacherWorkload: parsed.data.balanceTeacherWorkload,
      maxDailyLecturesPerSection: parsed.data.maxDailyLecturesPerSection,
    } satisfies OnboardingInput;

    const workspace = await createWorkspace(
      workspacePayload,
      identity.id,
      {
        display_name: identity.display_name,
        email: identity.email,
      },
      {
        slugBase: numlWorkspaceSlug(parsed.data.campusCity, parsed.data.departmentSlug),
      },
    );

    await rememberWorkspaceSlug(workspace.slug);
    redirect(`/w/${workspace.slug}`);
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return fromUnknown(error, "Could not open your department workspace.");
  }
}