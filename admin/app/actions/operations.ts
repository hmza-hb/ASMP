"use server";

import { revalidatePath } from "next/cache";
import { createEvent, deleteEvent, updateEvent } from "@/lib/db/events";
import { createRequest, decideRequest } from "@/lib/db/requests";
import { searchWorkspace } from "@/lib/db/search";
import { getWorkspaceBySlug } from "@/lib/db/workspaces";
import { fromUnknown, ok } from "@/lib/result";
import { getDevIdentity } from "@/lib/session/dev-identity";
import { eventSchema, requestSchema } from "@/lib/validators/schemas";

export async function saveEventAction(
  slug: string,
  workspaceId: string,
  institutionId: string,
  input: unknown,
  eventId?: string,
) {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid event." };
  }
  try {
    const event = eventId
      ? await updateEvent(eventId, parsed.data)
      : await createEvent(workspaceId, institutionId, parsed.data);
    revalidatePath(`/w/${slug}`);
    revalidatePath(`/w/${slug}/events`);
    revalidatePath(`/w/${slug}/timetable`);
    return ok(event);
  } catch (error) {
    return fromUnknown(error, "Could not save event.");
  }
}

export async function deleteEventAction(slug: string, eventId: string) {
  try {
    await deleteEvent(eventId);
    revalidatePath(`/w/${slug}/events`);
    return ok(true);
  } catch (error) {
    return fromUnknown(error, "Could not delete event.");
  }
}

export async function saveRequestAction(slug: string, workspaceId: string, input: unknown) {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid request." };
  }
  try {
    const request = await createRequest(workspaceId, parsed.data);
    revalidatePath(`/w/${slug}`);
    revalidatePath(`/w/${slug}/requests`);
    return ok(request);
  } catch (error) {
    return fromUnknown(error, "Could not create request.");
  }
}

export async function decideRequestAction(
  slug: string,
  requestId: string,
  decision: "approved" | "rejected",
  note?: string,
) {
  try {
    const identity = await getDevIdentity();
    const request = await decideRequest(requestId, decision, identity.id, note);
    revalidatePath(`/w/${slug}`);
    revalidatePath(`/w/${slug}/requests`);
    return ok(request);
  } catch (error) {
    return fromUnknown(error, "Could not update the request.");
  }
}

export async function searchAction(slug: string, query: string) {
  try {
    const workspace = await getWorkspaceBySlug(slug);
    if (!workspace) return ok([]);
    const hits = await searchWorkspace(workspace, query);
    return ok(hits);
  } catch (error) {
    return fromUnknown(error, "Search failed.");
  }
}
