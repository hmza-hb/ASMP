"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  getAppSession,
  getStudentProfile,
  setAppSession,
  type StudentProfileSnapshot,
} from "@/lib/session/app-session";
import { createServerSupabase } from "@/lib/supabase/server";

const studentSchema = z.object({
  campusCity: z.string().min(1),
  departmentId: z.string().uuid(),
  workspaceId: z.string().uuid().optional().nullable(),
  institutionId: z.string().uuid().optional().nullable(),
  programId: z.string().uuid().optional().nullable(),
  semesterId: z.string().uuid().optional().nullable(),
  sectionId: z.string().uuid().optional().nullable(),
});

const teacherPickSchema = z.object({
  teacherId: z.string().uuid(),
});

export async function completeStudentOnboardingAction(input: unknown) {
  const session = await getAppSession();
  if (!session || session.role !== "student") {
    return { ok: false as const, error: "Sign in as a student first." };
  }
  const parsed = studentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Check your selections and try again." };
  }

  const snapshot: StudentProfileSnapshot = {
    campus_city: parsed.data.campusCity,
    institution_id: parsed.data.institutionId ?? null,
    department_id: parsed.data.departmentId,
    workspace_id: parsed.data.workspaceId ?? null,
    program_id: parsed.data.programId ?? null,
    semester_id: parsed.data.semesterId ?? null,
    section_id: parsed.data.sectionId ?? null,
  };

  const baseSession = session;

  async function saveSnapshot() {
    await setAppSession({ ...baseSession, studentProfile: snapshot });
  }

  const payload = {
    identity_id: session.identityId,
    full_name: session.displayName,
    email: session.email,
    campus_city: snapshot.campus_city,
    institution_id: snapshot.institution_id,
    department_id: snapshot.department_id,
    workspace_id: snapshot.workspace_id,
    program_id: snapshot.program_id,
    semester_id: snapshot.semester_id,
    section_id: snapshot.section_id,
    deleted_at: null,
  };

  const supabase = await createServerSupabase();
  const existing = await getStudentProfile(session.identityId);
  const hasDbRow = existing && !existing.id.startsWith("local-");

  if (hasDbRow) {
    const { error } = await supabase.from("students").update(payload).eq("id", existing.id);
    if (error) {
      await saveSnapshot();
      revalidatePath("/", "layout");
      return { ok: true as const, savedLocally: true as const };
    }
    await setAppSession({ ...baseSession, studentProfile: undefined });
    revalidatePath("/", "layout");
    return { ok: true as const };
  }

  const { error } = await supabase.from("students").insert(payload);
  if (error) {
    await saveSnapshot();
    revalidatePath("/", "layout");
    return { ok: true as const, savedLocally: true as const };
  }

  await setAppSession({ ...baseSession, studentProfile: undefined });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function completeTeacherOnboardingAction(input: unknown) {
  const session = await getAppSession();
  if (!session || session.role !== "teacher") {
    return { ok: false as const, error: "Sign in as a teacher first." };
  }
  const parsed = teacherPickSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Pick your teacher profile." };
  }
  await setAppSession({
    ...session,
    teacherId: parsed.data.teacherId,
  });
  redirect("/home");
}