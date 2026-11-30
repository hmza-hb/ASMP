"use client";

import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";

export function TeacherInviteDialog({
  open,
  onOpenChange,
  inviteUrl,
  expiresAt,
  teacherName,
  email,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inviteUrl: string | null;
  expiresAt: string | null;
  teacherName: string;
  email: string;
}) {
  if (!inviteUrl) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share teaching app invite</DialogTitle>
          <DialogDescription>
            Send this link only to {teacherName}. They must verify with {email}.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
          <p className="min-w-0 flex-1 break-all font-mono text-[11px] leading-5">{inviteUrl}</p>
          <Button
            size="icon-xs"
            variant="ghost"
            onClick={() => {
              void navigator.clipboard.writeText(inviteUrl);
              toast.success("Invite link copied.");
            }}
          >
            <CopyIcon className="size-3.5" />
          </Button>
        </div>
        {expiresAt ? (
          <p className="text-[12px] text-muted-foreground">Expires {formatDateTime(expiresAt)}</p>
        ) : null}
        <Button onClick={() => onOpenChange(false)}>Done</Button>
      </DialogContent>
    </Dialog>
  );
}