import { redirect } from "next/navigation";
import { TeacherOnboarding } from "@/components/onboarding-teacher";
import { listCampuses, listDepartmentsForCampus } from "@/lib/db/catalog";
import { getAppSession } from "@/lib/session/app-session";

export const dynamic = "force-dynamic";

export default async function TeacherOnboardingPage() {
  const session = await getAppSession();
  if (!session) redirect("/welcome");
  if (session.role !== "teacher") redirect("/");

  const campuses = await listCampuses();
  const initialDepartments: Record<string, Awaited<ReturnType<typeof listDepartmentsForCampus>>> =
    {};
  for (const campus of campuses) {
    initialDepartments[campus.city] = await listDepartmentsForCampus(campus.city);
  }

  return (
    <TeacherOnboarding
      name={session.displayName}
      email={session.email}
      campuses={campuses}
      initialDepartments={initialDepartments}
    />
  );
}
