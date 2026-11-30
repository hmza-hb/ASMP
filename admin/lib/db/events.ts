import { emptyToNull, throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { EventInput } from "@/lib/validators/schemas";
import type { EventRecord } from "@/types/database";

export async function listEvents(workspaceId: string, institutionId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .is("deleted_at", null)
    .or(`workspace_id.eq.${workspaceId},visibility.eq.university`)
    .eq("institution_id", institutionId)
    .order("starts_at");
  throwIfError(error);
  return (data ?? []) as EventRecord[];
}

export async function listUpcomingEvents(workspaceId: string, institutionId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .is("deleted_at", null)
    .eq("institution_id", institutionId)
    .or(`workspace_id.eq.${workspaceId},visibility.eq.university`)
    .gte("ends_at", new Date().toISOString())
    .order("starts_at")
    .limit(8);
  throwIfError(error);
  return (data ?? []) as EventRecord[];
}

export async function createEvent(
  workspaceId: string,
  institutionId: string,
  input: EventInput,
) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("events")
    .insert({
      workspace_id: workspaceId,
      institution_id: institutionId,
      title: input.title.trim(),
      description: emptyToNull(input.description),
      event_type: input.eventType,
      starts_at: new Date(input.startsAt).toISOString(),
      ends_at: new Date(input.endsAt).toISOString(),
      venue: emptyToNull(input.venue),
      classroom_id: emptyToNull(input.classroomId),
      reserves_classroom: input.reservesClassroom,
      organizer: emptyToNull(input.organizer),
      visibility: input.visibility,
      registration_url: emptyToNull(input.registrationUrl),
    })
    .select("*")
    .single();
  throwIfError(error);
  return data as EventRecord;
}

export async function updateEvent(id: string, input: EventInput) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("events")
    .update({
      title: input.title.trim(),
      description: emptyToNull(input.description),
      event_type: input.eventType,
      starts_at: new Date(input.startsAt).toISOString(),
      ends_at: new Date(input.endsAt).toISOString(),
      venue: emptyToNull(input.venue),
      classroom_id: emptyToNull(input.classroomId),
      reserves_classroom: input.reservesClassroom,
      organizer: emptyToNull(input.organizer),
      visibility: input.visibility,
      registration_url: emptyToNull(input.registrationUrl),
    })
    .eq("id", id)
    .select("*")
    .single();
  throwIfError(error);
  return data as EventRecord;
}

export async function deleteEvent(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("events")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  throwIfError(error);
}
