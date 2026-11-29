import { createHash, randomBytes } from "node:crypto";

export function createTeacherInviteToken() {
  const token = randomBytes(24).toString("base64url");
  const tokenHash = hashTeacherInviteToken(token);
  return { token, tokenHash };
}

export function hashTeacherInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}