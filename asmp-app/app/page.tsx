import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getAppSession,
  getStudentProfile,
  getTeacherByEmail,
} from "@/lib/session/app-session";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!isSupabaseConfigured()) redirect("/welcome");
  const session = await getAppSession();
  if (!session) redirect("/welcome");

  if (session.role === "student") {
    const profile = await getStudentProfile(session.identityId);
    if (!profile) redirect("/onboarding");
    redirect("/home");
  }

  if (!session.teacherId) {
    const matches = await getTeacherByEmail(session.email);
    if (matches.length === 0 || matches.length > 1) redirect("/onboarding/teacher");
  }
  redirect("/home");
}
