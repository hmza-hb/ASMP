/**
 * Teacher join verification (email OTP after invite link).
 * Mirror of head-of-department flow; enable in production via TEACHER_VERIFICATION_ENABLED.
 */

export const TEACHER_VERIFICATION_ENABLED = false;

const DEV_OTP_HINT = "482193";

export async function requestTeacherJoinCode(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes("@")) {
    return { ok: false as const, error: "Enter a valid official email address." };
  }

  if (TEACHER_VERIFICATION_ENABLED) {
    throw new Error("TEACHER_VERIFICATION_ENABLED is set but email delivery is not implemented yet.");
  }

  return {
    ok: true as const,
    delivery: "email" as const,
    devHint: DEV_OTP_HINT,
  };
}

export async function verifyTeacherJoinCode(email: string, code: string) {
  const normalized = email.trim().toLowerCase();
  const trimmedCode = code.trim();
  if (!normalized.includes("@")) {
    return { ok: false as const, error: "Enter a valid official email address." };
  }
  if (!trimmedCode) {
    return { ok: false as const, error: "Enter the verification code from your email." };
  }

  if (TEACHER_VERIFICATION_ENABLED) {
    return { ok: false as const, error: "Verification service is not configured." };
  }

  return { ok: true as const };
}