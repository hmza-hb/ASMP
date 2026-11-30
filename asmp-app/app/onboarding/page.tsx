import { redirect } from "next/navigation";
import { StudentOnboarding } from "@/components/onboarding-student";
import { getAppSession, getStudentProfile } from "@/lib/session/app-session";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const session = await getAppSession();
  if (!session) redirect("/welcome");
  if (session.role !== "student") redirect("/");
  const existing = await getStudentProfile(session.identityId);
  if (existing) redirect("/home");

  return <StudentOnboarding name={session.displayName ?? ""} />;
}