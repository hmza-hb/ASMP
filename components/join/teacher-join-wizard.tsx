"use client";

import { CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  completeTeacherJoinAction,
  requestTeacherJoinCodeAction,
} from "@/app/actions/teacher-invites";
import { DevAuthBanner } from "@/components/onboarding/dev-auth-banner";
import { JoinShell } from "@/components/join/join-shell";
import { Field } from "@/components/app/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INVITE_LINK_VALIDITY_LABEL } from "@/lib/constants/teacher-invites";

const STEPS = ["Email", "Verify"] as const;

export function TeacherJoinWizard({
  token,
  teacherName,
  officialEmail,
  workspaceName,
}: {
  token: string;
  teacherName: string;
  officialEmail: string;
  workspaceName: string;
}) {
  const [phase, setPhase] = useState<"email" | "code" | "done">("email");
  const [email, setEmail] = useState(officialEmail);
  const [code, setCode] = useState("");
  const [devHint, setDevHint] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const stepIndex = phase === "email" ? 0 : phase === "code" ? 1 : 2;

  function requestCode() {
    startTransition(async () => {
      const result = await requestTeacherJoinCodeAction({ token, email });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setDevHint(result.data.devHint);
      setPhase("code");
      toast.success("Verification code sent (simulated in development).");
    });
  }

  function complete() {
    startTransition(async () => {
      const result = await completeTeacherJoinAction({
        token,
        email,
        verificationCode: code,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setPhase("done");
      toast.success(`Welcome, ${result.data.teacherName}.`);
    });
  }

  if (phase === "done") {
    return (
      <JoinShell
        title="You're all set"
        description={`Signed in as ${teacherName} · ${workspaceName}`}
      >
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted/25 px-5 py-8 text-center">
          <CheckCircle2 className="size-10 text-foreground" strokeWidth={1.5} />
          <p className="text-[15px] font-medium">Teaching app access confirmed</p>
          <p className="max-w-sm text-[13px] leading-5 text-muted-foreground">
            Your session is ready for development. When the teacher app launches, you will use the
            same official email here.
          </p>
        </div>
      </JoinShell>
    );
  }

  return (
    <JoinShell
      title="Join your department"
      description={`${teacherName} · ${workspaceName}. This invite link stays valid for ${INVITE_LINK_VALIDITY_LABEL} until you complete sign-in or your admin generates a new one.`}
    >
      <div className="mb-6 flex gap-2">
        {STEPS.map((label, index) => (
          <div key={label} className="flex-1">
            <div className="h-1 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-foreground transition-[width] duration-200"
                style={{ width: stepIndex >= index ? "100%" : "0%" }}
              />
            </div>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-1 flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <DevAuthBanner devHint={devHint} />
        {phase === "email" ? (
          <Field
            label="Official email"
            hint="Must match the address your head of department registered."
          >
            <div className="relative">
              <Mail className="pointer-events-none absolute top-3 left-3.5 size-4 text-muted-foreground" />
              <Input
                className="h-11 pl-10 text-base sm:text-sm"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </Field>
        ) : (
          <>
            <div className="rounded-xl border border-border bg-muted/30 px-3.5 py-3 text-[13px]">
              <p className="text-muted-foreground">Code sent to</p>
              <p className="mt-0.5 font-medium break-all">{email}</p>
            </div>
            <Field label="Verification code" hint="Short code from your email—not the invite link.">
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute top-3 left-3.5 size-4 text-muted-foreground" />
                <Input
                  className="h-11 pl-10 text-base tracking-widest sm:text-sm"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                />
              </div>
            </Field>
          </>
        )}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {phase === "code" ? (
          <Button
            type="button"
            variant="ghost"
            className="h-11 w-full sm:w-auto"
            onClick={() => setPhase("email")}
          >
            Back
          </Button>
        ) : null}
        <Button
          className="h-11 w-full sm:min-w-44"
          loading={pending}
          onClick={() => void (phase === "email" ? requestCode() : complete())}
        >
          {phase === "email" ? "Send verification code" : "Confirm and continue"}
        </Button>
      </div>
    </JoinShell>
  );
}