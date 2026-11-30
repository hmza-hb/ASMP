import { NextResponse } from "next/server";
import { appOrigin } from "@/lib/app-url";
import { setAppSession, upsertIdentity } from "@/lib/session/app-session";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const origin = appOrigin();

  if (!code) {
    return NextResponse.redirect(`${origin}/welcome?auth=missing_code`);
  }

  const supabase = await createServerSupabase();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(`${origin}/welcome?auth=exchange_failed`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.redirect(`${origin}/welcome?auth=no_user`);
  }

  const meta = user.user_metadata ?? {};
  const displayName =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta.name === "string" && meta.name.trim()) ||
    user.email.split("@")[0] ||
    "Student";
  const avatarUrl =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;

  const identity = await upsertIdentity({
    displayName,
    email: user.email,
    role: "student",
  });

  await setAppSession({
    identityId: identity.id,
    role: "student",
    displayName: identity.display_name,
    email: identity.email,
    avatarUrl,
  });

  return NextResponse.redirect(`${origin}/onboarding`);
}