import { cookies } from "next/headers";
import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { DevIdentity } from "@/types/database";

export const DEV_IDENTITY_COOKIE = "asmp_dev_identity";
export const LAST_WORKSPACE_COOKIE = "asmp_workspace";

/** Fallback when no HoD session exists yet (pre-onboarding previews only). */
export const DEV_IDENTITY: DevIdentity = {
  id: "00000000-0000-4000-8000-000000000001",
  display_name: "Campus Administrator",
  email: "admin@numl.edu.pk",
  role: "admin",
  created_at: "2025-01-01T00:00:00.000Z",
  updated_at: "2025-01-01T00:00:00.000Z",
};

/**
 * Active session identity. After onboarding, this is the verified head-of-department
 * record stored in `dev_identities` (to be replaced by Supabase Auth).
 */
export async function getDevIdentity(): Promise<DevIdentity> {
  const store = await cookies();
  const identityId = store.get(DEV_IDENTITY_COOKIE)?.value;
  if (!identityId) return DEV_IDENTITY;

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("dev_identities")
    .select("*")
    .eq("id", identityId)
    .maybeSingle();
  throwIfError(error);
  if (data) return data as DevIdentity;
  return DEV_IDENTITY;
}

export async function getLastWorkspaceSlug() {
  const store = await cookies();
  return store.get(LAST_WORKSPACE_COOKIE)?.value ?? null;
}
