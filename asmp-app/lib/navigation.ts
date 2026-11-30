import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getAppSession,
  getStudentProfile,
  getTeacherByEmail,
  type AppSession,
  type StudentProfile,
} from "@/lib/session/app-session";

export async function requireSession() {
  if (!isSupabaseConfigured()) redirect("/welcome");
  const session = await getAppSession();
  if (!session) redirect("/welcome");
  return session;
}

export async function loadStudent(session: AppSession): Promise<StudentProfile | null> {
  if (session.role !== "student") return null;
  return getStudentProfile(session.identityId);
}

export async function requireStudent() {
  const session = await requireSession();
  if (session.role !== "student") redirect("/home");
  const profile = await getStudentProfile(session.identityId);
  if (!profile) redirect("/onboarding");
  return { session, profile };
}

export async function requireTeacher() {
  const session = await requireSession();
  if (session.role !== "teacher") redirect("/home");
  if (session.teacherId) return session;
  const matches = await getTeacherByEmail(session.email);
  if (matches.length === 1) return { ...session, teacherId: matches[0].id };
  redirect("/onboarding/teacher");
}
