import { HOD_VERIFICATION_ENABLED } from "@/lib/auth/hod-verification";

export function DevAuthBanner({ devHint }: { devHint?: string | null }) {
  if (HOD_VERIFICATION_ENABLED) return null;

  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[12px] leading-5 text-amber-950 dark:text-amber-100">
      <p className="font-medium">Development authentication</p>
      <p className="mt-0.5 text-amber-950/80 dark:text-amber-100/80">
        Email delivery is not connected yet. Continue with any verification code
        {devHint ? (
          <>
            {" "}
            or use <span className="font-mono font-semibold">{devHint}</span> while testing.
          </>
        ) : (
          "."
        )}{" "}
        When you enable production sign-in, wire{" "}
        <span className="font-mono">lib/auth/hod-verification.ts</span> and{" "}
        <span className="font-mono">lib/auth/teacher-verification.ts</span> to your email provider.
      </p>
    </div>
  );
}