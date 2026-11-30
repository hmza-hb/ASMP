"use client";

import { CopyIcon, LinkIcon, RefreshCwIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { rotateTeacherInviteAction } from "@/app/actions/teacher-invites";
import { Button } from "@/components/ui/button";
import { INVITE_LINK_VALIDITY_LABEL } from "@/lib/constants/teacher-invites";
import { formatDateTime } from "@/lib/format";
import type { Teacher, TeacherInvite } from "@/types/database";

export function TeacherInviteCard({
  teacher,
  slug,
  activeInvite,
}: {
  teacher: Teacher;
  slug: string;
  activeInvite: Pick<TeacherInvite, "id" | "expires_at" | "used_at" | "created_at"> | null;
}) {
  const [pending, startTransition] = useTransition();
  const [freshLink, setFreshLink] = useState<{ url: string; expiresAt: string } | null>(null);

  function copy(url: string) {
    void navigator.clipboard.writeText(url);
    toast.success("Invite link copied.");
  }

  function regenerate() {
    startTransition(async () => {
      const result = await rotateTeacherInviteAction(teacher.id, slug);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setFreshLink({
        url: result.data.inviteUrl,
        expiresAt: result.data.expiresAt,
      });
      toast.success("New invite link generated.");
    });
  }

  const expiresAt = freshLink?.expiresAt ?? activeInvite?.expires_at ?? null;

  return (
    <section className="border-b border-border bg-muted/20">
      <div className="flex flex-col gap-3 px-6 py-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-medium">Teaching app access</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Share a personal invite link (valid {INVITE_LINK_VALIDITY_LABEL} or until used). The
              teacher must sign in with{" "}
              <span className="font-medium text-foreground">{teacher.official_email}</span>.
            </p>
          </div>
          <Button size="sm" variant="outline" loading={pending} onClick={() => regenerate()}>
            <RefreshCwIcon className="size-3.5" />
            {teacher.claimed_at ? "Regenerate link" : "Generate link"}
          </Button>
        </div>

        {teacher.claimed_at ? (
          <p className="text-[12px] text-muted-foreground">
            Joined {formatDateTime(teacher.claimed_at)}. Regenerating revokes the previous unused
            link and issues a new one.
          </p>
        ) : null}

        {freshLink ? (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
            <LinkIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <p className="min-w-0 flex-1 truncate font-mono text-[11px]">{freshLink.url}</p>
            <Button size="icon-xs" variant="ghost" onClick={() => copy(freshLink.url)}>
              <CopyIcon className="size-3.5" />
            </Button>
          </div>
        ) : activeInvite && !teacher.claimed_at ? (
          <p className="text-[12px] text-muted-foreground">
            An invite is active until {formatDateTime(activeInvite.expires_at)}. Generate again to
            copy a fresh link (the token is only shown once).
          </p>
        ) : !activeInvite && !teacher.claimed_at ? (
          <p className="text-[12px] text-muted-foreground">No active invite. Generate a link to share.</p>
        ) : null}

        {expiresAt && freshLink ? (
          <p className="text-[11px] text-muted-foreground">Expires {formatDateTime(expiresAt)}</p>
        ) : null}
      </div>
    </section>
  );
}