"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createTeacherRequest } from "@/lib/db/requests";
import { fromUnknown } from "@/lib/result";
import { getAppSession } from "@/lib/session/app-session";

const schema = z.object({
  workspaceId: z.string().uuid(),
  requestType: z.enum(["makeup_class", "class_cancellation", "room_change", "schedule_change"]),
  title: z.string().trim().min(3, "Give the request a short title."),
  description: z.string().optional(),
  scheduledClassId: z.string().uuid().optional(),
});

export async function submitTeacherRequestAction(input: unknown) {
  const session = await getAppSession();
  if (!session || session.role !== "teacher") {
    return { ok: false as const, error: "Only teachers can send requests." };
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  try {
    await createTeacherRequest({
      workspaceId: parsed.data.workspaceId,
      requestType: parsed.data.requestType,
      title: parsed.data.title,
      description: parsed.data.description,
      requesterName: session.displayName,
      scheduledClassId: parsed.data.scheduledClassId,
    });
  } catch (error) {
    return fromUnknown(error, "Could not send the request.");
  }
  revalidatePath("/requests");
  revalidatePath("/home");
  return { ok: true as const };
}
