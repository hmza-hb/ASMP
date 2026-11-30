import { TabPage } from "@/components/app/tab-page";
import { RequestForm } from "@/components/request-form";
import { listTeacherRequests } from "@/lib/db/requests";
import { requireTeacher } from "@/lib/navigation";
import { getTeacherById } from "@/lib/session/app-session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  const session = await requireTeacher();
  if (!session.teacherId) redirect("/onboarding/teacher");
  const teacher = await getTeacherById(session.teacherId);
  if (!teacher) redirect("/onboarding/teacher");
  const requests = await listTeacherRequests(teacher.workspace_id, session.displayName);
  return (
    <TabPage>
      <RequestForm workspaceId={teacher.workspace_id} requests={requests} />
    </TabPage>
  );
}
