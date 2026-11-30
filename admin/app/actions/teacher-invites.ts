"use server";

import { revalidatePath } from "next/cache";
import {
  requestTeacherJoinCode,
  verifyTeacherJoinCode,
} from "@/lib/auth/teacher-verification";
import {
  completeTeacherInvite,
  createTeacherInvite,
  lookupTeacherInviteByToken,
} from "@/lib/db/teacher-invites";
import { getTeacher } from "@/lib/db/teachers";
import { fromUnknown, ok } from "@/lib/result";
import { getDevIdentity } from "@/lib/session/dev-identity";
import { upsertDevIdentity } from "@/lib/session/hod-identity";
import { z } from "zod";

const joinEmailSchema = z.object({
  token: z.string().min(10),
  email: z.email(),
});

const completeJoinSchema = z.object({
  token: z.string().min(10),
  email: z.email(),
  verificationCode: z.string().trim().min(1),
});

export async function rotateTeacherInviteAction(teacherId: string, slug: string) {
  try {
    const teacher = await getTeacher(teacherId);
    if (!teacher) {
      return { ok: false as const, error: "Teacher not found." };
    }
    const identity = await getDevIdentity();
    const invite = await createTeacherInvite({
      teacherId,
      workspaceId: teacher.workspace_id,
      createdBy: identity.id,
    });
    revalidatePath(`/w/${slug}/teachers/${teacherId}`);
    return ok(invite);
  } catch (error) {
    return fromUnknown(error, "Could not generate invite link.");
  }
}

export async function requestTeacherJoinCodeAction(input: unknown) {
  const parsed = joinEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid email.",
    };
  }

  const invite = await lookupTeacherInviteByToken(parsed.data.token);
  if (!invite) {
    return { ok: false as const, error: "This invite link is invalid or has expired." };
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (email !== invite.teacher.official_email.toLowerCase()) {
    return {
      ok: false as const,
      error: "Use the official email address your department registered for you.",
    };
  }

  const result = await requestTeacherJoinCode(email);
  if (!result.ok) return result;
  return ok({ devHint: result.devHint ?? null });
}

export async function completeTeacherJoinAction(input: unknown) {
  const parsed = completeJoinSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid verification details.",
    };
  }

  const invite = await lookupTeacherInviteByToken(parsed.data.token);
  if (!invite) {
    return { ok: false as const, error: "This invite link is invalid or has expired." };
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (email !== invite.teacher.official_email.toLowerCase()) {
    return {
      ok: false as const,
      error: "Use the official email address your department registered for you.",
    };
  }

  const verification = await verifyTeacherJoinCode(email, parsed.data.verificationCode);
  if (!verification.ok) {
    return { ok: false as const, error: verification.error };
  }

  try {
    await upsertDevIdentity(email, "teacher");
    await completeTeacherInvite({
      inviteId: invite.id,
      teacherId: invite.teacher.id,
    });
    return ok({
      workspaceSlug: invite.workspace.slug,
      teacherName: invite.teacher.full_name,
    });
  } catch (error) {
    return fromUnknown(error, "Could not complete teacher sign-in.");
  }
}