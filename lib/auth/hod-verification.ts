/**
 * Head-of-department email verification (OTP).
 *
 * Production: set HOD_VERIFICATION_ENABLED=true and implement sendHodVerificationEmail /
 * validateHodVerificationCode against your auth store or Supabase Auth.
 */

export const HOD_VERIFICATION_ENABLED = false;

const DEV_OTP_HINT = "567890";

export type HodCodeRequestResult =
  | { ok: true; delivery: "email"; devHint?: string }
  | { ok: false; error: string };

export type HodCodeVerifyResult = { ok: true } | { ok: false; error: string };

/** Called when the HoD requests a sign-in code. */
export async function requestHodVerificationCode(email: string): Promise<HodCodeRequestResult> {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes("@")) {
    return { ok: false, error: "Enter a valid official email address." };
  }

  if (HOD_VERIFICATION_ENABLED) {
    // TODO: rate-limit, persist hashed OTP + expiry, send via transactional email (Resend, etc.)
    throw new Error("HOD_VERIFICATION_ENABLED is set but email delivery is not implemented yet.");
  }

  return {
    ok: true,
    delivery: "email",
    devHint: DEV_OTP_HINT,
  };
}

/** Called before provisioning the department workspace. */
export async function verifyHodVerificationCode(
  email: string,
  code: string,
): Promise<HodCodeVerifyResult> {
  const normalized = email.trim().toLowerCase();
  const trimmedCode = code.trim();

  if (!normalized.includes("@")) {
    return { ok: false, error: "Enter a valid official email address." };
  }
  if (!trimmedCode) {
    return { ok: false, error: "Enter the verification code from your email." };
  }

  if (HOD_VERIFICATION_ENABLED) {
    // TODO: compare with stored OTP, check expiry, single-use
    return { ok: false, error: "Verification service is not configured." };
  }

  return { ok: true };
}