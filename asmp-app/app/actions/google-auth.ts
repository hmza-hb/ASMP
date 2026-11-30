"use server";

import { redirect } from "next/navigation";
import { appOrigin } from "@/lib/app-url";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";

export async function startGoogleSignInAction() {
  if (!isSupabaseConfigured()) {
    return { ok: false as const, error: "Supabase is not configured." };
  }

  const supabase = await createServerSupabase();
  const redirectTo = `${appOrigin()}/auth/callback`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });

  if (error) {
    return { ok: false as const, error: error.message };
  }
  if (!data.url) {
    return { ok: false as const, error: "Could not start Google sign-in." };
  }

  redirect(data.url);
}