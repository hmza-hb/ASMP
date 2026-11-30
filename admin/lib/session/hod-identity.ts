import { cookies } from "next/headers";
import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import { DEV_IDENTITY_COOKIE } from "@/lib/session/dev-identity";
import type { DevIdentity } from "@/types/database";

function displayNameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "Head of Department";
  const words = local.replace(/[._-]+/g, " ").trim();
  if (!words) return "Head of Department";
  return words
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function upsertDevIdentity(
  email: string,
  role: DevIdentity["role"] = "admin",
): Promise<DevIdentity> {
  const normalized = email.trim().toLowerCase();
  const displayName = displayNameFromEmail(normalized);
  const supabase = await createServerSupabase();

  const { data: existing, error: lookupError } = await supabase
    .from("dev_identities")
    .select("*")
    .eq("email", normalized)
    .maybeSingle();
  throwIfError(lookupError);

  if (existing) {
    const { data: updated, error: updateError } = await supabase
      .from("dev_identities")
      .update({ display_name: displayName, role })
      .eq("id", existing.id)
      .select("*")
      .single();
    throwIfError(updateError);
    await persistIdentityCookie(updated.id as string);
    return updated as DevIdentity;
  }

  const { data: created, error: createError } = await supabase
    .from("dev_identities")
    .insert({
      email: normalized,
      display_name: displayName,
      role,
    })
    .select("*")
    .single();
  throwIfError(createError);
  await persistIdentityCookie(created.id as string);
  return created as DevIdentity;
}

export async function upsertHodIdentity(email: string) {
  return upsertDevIdentity(email, "admin");
}

async function persistIdentityCookie(identityId: string) {
  try {
    const store = await cookies();
    store.set(DEV_IDENTITY_COOKIE, identityId, {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
    });
  } catch {
  }
}