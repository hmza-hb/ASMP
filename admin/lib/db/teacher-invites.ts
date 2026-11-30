import { addDays } from "date-fns";
import {
  createTeacherInviteToken,
  hashTeacherInviteToken,
} from "@/lib/auth/teacher-invite-token";
import { INVITE_TTL_DAYS } from "@/lib/constants/teacher-invites";
import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import { teacherInviteUrl } from "@/lib/url";
import type { TeacherInvite } from "@/types/database";

export async function getTeacherInviteSummary(teacherId: string) {
  const supabase = await createServerSupabase();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("teacher_invites")
    .select("id, expires_at, used_at, revoked_at, created_at")
    .eq("teacher_id", teacherId)
    .is("revoked_at", null)
    .is("used_at", null)
    .gt("expires_at", now)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as Pick<
    TeacherInvite,
    "id" | "expires_at" | "used_at" | "revoked_at" | "created_at"
  > | null;
}

export async function revokeActiveTeacherInvites(teacherId: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("teacher_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("teacher_id", teacherId)
    .is("revoked_at", null)
    .is("used_at", null);
  throwIfError(error);
}

export async function createTeacherInvite(input: {
  teacherId: string;
  workspaceId: string;
  createdBy?: string | null;
}) {
  await revokeActiveTeacherInvites(input.teacherId);
  const { token, tokenHash } = createTeacherInviteToken();
  const expiresAt = addDays(new Date(), INVITE_TTL_DAYS).toISOString();

  const supabase = await createServerSupabase();
  const { error } = await supabase.from("teacher_invites").insert({
    teacher_id: input.teacherId,
    workspace_id: input.workspaceId,
    token_hash: tokenHash,
    expires_at: expiresAt,
    created_by: input.createdBy ?? null,
  });
  throwIfError(error);

  return {
    inviteUrl: teacherInviteUrl(token),
    expiresAt,
  };
}

export async function lookupTeacherInviteByToken(token: string) {
  const tokenHash = hashTeacherInviteToken(token);
  const supabase = await createServerSupabase();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("teacher_invites")
    .select(
      `
      *,
      teacher:teachers(id, full_name, official_email, workspace_id, deleted_at, claimed_at),
      workspace:workspaces(id, name, slug)
    `,
    )
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .is("used_at", null)
    .gt("expires_at", now)
    .maybeSingle();
  throwIfError(error);
  if (!data) return null;
  const row = data as TeacherInvite & {
    teacher: {
      id: string;
      full_name: string;
      official_email: string;
      workspace_id: string;
      deleted_at: string | null;
      claimed_at: string | null;
    };
    workspace: { id: string; name: string; slug: string };
  };
  if (row.teacher.deleted_at) return null;
  return row;
}

export async function completeTeacherInvite(input: {
  inviteId: string;
  teacherId: string;
}) {
  const supabase = await createServerSupabase();
  const claimedAt = new Date().toISOString();
  const { error: teacherError } = await supabase
    .from("teachers")
    .update({ claimed_at: claimedAt })
    .eq("id", input.teacherId);
  throwIfError(teacherError);

  const { error: inviteError } = await supabase
    .from("teacher_invites")
    .update({ used_at: claimedAt })
    .eq("id", input.inviteId);
  throwIfError(inviteError);
}

export async function getInviteHistoryCount(teacherId: string) {
  const supabase = await createServerSupabase();
  const { count, error } = await supabase
    .from("teacher_invites")
    .select("id", { count: "exact", head: true })
    .eq("teacher_id", teacherId);
  throwIfError(error);
  return count ?? 0;
}