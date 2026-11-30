"use server";

import { revalidatePath } from "next/cache";
import { getAppSession, getStudentProfile } from "@/lib/session/app-session";
import { createServerSupabase } from "@/lib/supabase/server";

const MAX_DATA_URL = 120_000;

export async function updateAvatarAction(dataUrl: string) {
  const session = await getAppSession();
  if (!session) return { ok: false as const, error: "Sign in first." };
  if (!dataUrl.startsWith("data:image/")) {
    return { ok: false as const, error: "Choose a photo." };
  }
  if (dataUrl.length > MAX_DATA_URL) {
    return { ok: false as const, error: "Photo is too large. Try a smaller image." };
  }

  const supabase = await createServerSupabase();

  if (session.role === "student") {
    const profile = await getStudentProfile(session.identityId);
    if (profile && !profile.id.startsWith("local-")) {
      const { error } = await supabase
        .from("students")
        .update({ avatar_url: dataUrl })
        .eq("id", profile.id);
      if (error && !/avatar_url|column/i.test(error.message)) {
        return { ok: false as const, error: error.message };
      }
    }
  } else if (session.teacherId) {
    const { error } = await supabase
      .from("teachers")
      .update({ avatar_url: dataUrl })
      .eq("id", session.teacherId);
    if (error && !/avatar_url|column/i.test(error.message)) {
      return { ok: false as const, error: error.message };
    }
  }

  revalidatePath("/", "layout");
  return { ok: true as const };
}
