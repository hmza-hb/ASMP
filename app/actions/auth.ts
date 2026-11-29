"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEV_IDENTITY_COOKIE, LAST_WORKSPACE_COOKIE } from "@/lib/session/dev-identity";

export async function logoutAction() {
  const store = await cookies();
  store.delete(DEV_IDENTITY_COOKIE);
  store.delete(LAST_WORKSPACE_COOKIE);
  redirect("/onboarding");
}