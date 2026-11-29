"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createWorkspace, rememberWorkspaceSlug, updateWorkspaceSettings } from "@/lib/db/workspaces";
import { fromUnknown, ok } from "@/lib/result";
import { getDevIdentity } from "@/lib/session/dev-identity";
import { onboardingSchema, workspaceSettingsSchema } from "@/lib/validators/schemas";

export async function createWorkspaceAction(input: unknown) {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid workspace details." };
  }
  let slug: string;
  try {
    const identity = await getDevIdentity();
    const workspace = await createWorkspace(parsed.data, identity.id, {
      display_name: identity.display_name,
      email: identity.email,
    });
    await rememberWorkspaceSlug(workspace.slug);
    slug = workspace.slug;
  } catch (error) {
    return fromUnknown(error, "Could not create the workspace.");
  }
  redirect(`/w/${slug}`);
}

export async function switchWorkspaceAction(slug: string) {
  await rememberWorkspaceSlug(slug);
  redirect(`/w/${slug}`);
}

export async function updateWorkspaceSettingsAction(workspaceId: string, slug: string, input: unknown) {
  const parsed = workspaceSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }
  try {
    await updateWorkspaceSettings(workspaceId, {
      name: parsed.data.name,
      semester_count: parsed.data.semesterCount,
      working_days: parsed.data.workingDays,
      opening_time: parsed.data.openingTime,
      closing_time: parsed.data.closingTime,
      lecture_duration_minutes: parsed.data.lectureDurationMinutes,
      break_duration_minutes: parsed.data.breakDurationMinutes,
      lunch_break_enabled: parsed.data.lunchBreakEnabled,
      lunch_break_start: parsed.data.lunchBreakStart || null,
      lunch_break_end: parsed.data.lunchBreakEnd || null,
      slot_preference: parsed.data.slotPreference,
      avoid_teacher_back_to_back: parsed.data.avoidTeacherBackToBack,
      reduce_student_idle: parsed.data.reduceStudentIdle,
      distribute_lectures: parsed.data.distributeLectures,
      balance_teacher_workload: parsed.data.balanceTeacherWorkload,
      max_daily_lectures_per_section: parsed.data.maxDailyLecturesPerSection,
    });
    revalidatePath(`/w/${slug}`);
    revalidatePath(`/w/${slug}/settings`);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not save settings.");
  }
}
