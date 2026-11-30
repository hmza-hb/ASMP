"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fromUnknown } from "@/lib/result";
import {
  clearAppSession,
  getTeacherByEmail,
  setAppSession,
  upsertIdentity,
  type AppRole,
} from "@/lib/session/app-session";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name."),
  email: z.string().trim().email("Enter a valid email."),
  role: z.enum(["student", "teacher"]),
});

export async function continueSignupAction(input: unknown) {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check your details." };
  }

  let identity: { id: string; display_name: string; email: string };
  try {
    identity = await upsertIdentity({
      displayName: parsed.data.fullName,
      email: parsed.data.email,
      role: parsed.data.role,
    });
    await setAppSession({
      identityId: identity.id,
      role: parsed.data.role,
      displayName: identity.display_name,
      email: identity.email,
    });
  } catch (error) {
    return fromUnknown(error, "Could not start your session.");
  }

  if (parsed.data.role === "teacher") {
    const matches = await getTeacherByEmail(parsed.data.email);
    if (matches.length === 1) {
      await setAppSession({
        identityId: identity.id,
        role: "teacher",
        displayName: identity.display_name,
        email: identity.email,
        teacherId: matches[0].id,
      });
      redirect("/home");
    }
    redirect("/onboarding/teacher");
  }

  redirect("/onboarding");
}

export async function continueDemoAction(role: AppRole) {
  return continueSignupAction({
    fullName: role === "teacher" ? "Demo Teacher" : "Demo Student",
    email:
      role === "teacher"
        ? `teacher.demo.${Date.now()}@numl.edu.pk`
        : `student.demo.${Date.now()}@numl.edu.pk`,
    role,
  });
}

export async function logoutAction() {
  await clearAppSession();
  redirect("/welcome");
}
