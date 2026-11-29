import Link from "next/link";
import { TeacherJoinWizard } from "@/components/join/teacher-join-wizard";
import { JoinShell } from "@/components/join/join-shell";
import { Button } from "@/components/ui/button";
import { lookupTeacherInviteByToken } from "@/lib/db/teacher-invites";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function TeacherJoinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <JoinShell title="Unavailable" description="Supabase is not configured. Contact your administrator.">
        <div />
      </JoinShell>
    );
  }

  const { token } = await params;
  const invite = await lookupTeacherInviteByToken(token);
  if (!invite) {
    return (
      <JoinShell
        title="Invite expired or invalid"
        description="The link may have been replaced or has passed its validity period. Ask your head of department to generate a new teaching app invite."
      >
        <Button asChild className="h-11 w-full sm:w-auto" variant="outline">
          <Link href="/">Go home</Link>
        </Button>
      </JoinShell>
    );
  }

  if (invite.teacher.claimed_at) {
    return (
      <JoinShell
        title="Already joined"
        description="This invite was already used. If you need access again, request a new link from your department admin."
      >
        <Button asChild className="h-11 w-full sm:w-auto" variant="outline">
          <Link href="/">Go home</Link>
        </Button>
      </JoinShell>
    );
  }

  return (
    <TeacherJoinWizard
      token={token}
      teacherName={invite.teacher.full_name}
      officialEmail={invite.teacher.official_email}
      workspaceName={invite.workspace.name}
    />
  );
}