import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";

const BUCKET = "teacher-avatars";
const MAX_BYTES = 2 * 1024 * 1024;

export async function uploadTeacherAvatar(
  workspaceId: string,
  teacherId: string,
  file: File,
) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Profile picture must be an image.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Profile picture must be under 2 MB.");
  }

  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${workspaceId}/${teacherId}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = await createServerSupabase();
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType: file.type,
    upsert: true,
  });
  throwIfError(uploadError);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  if (!data.publicUrl) {
    throw new Error("Could not resolve the uploaded image URL.");
  }
  return data.publicUrl;
}