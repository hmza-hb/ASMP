import { emptyToNull, throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { RequestInput } from "@/lib/validators/schemas";
import type { RequestDecision, RequestRecord } from "@/types/database";

export async function listRequests(workspaceId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  throwIfError(error);
  return (data ?? []) as RequestRecord[];
}

export async function getRequestDecisions(requestIds: string[]) {
  if (requestIds.length === 0) return [] as RequestDecision[];
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("request_decisions")
    .select("*")
    .in("request_id", requestIds)
    .order("created_at", { ascending: false });
  throwIfError(error);
  return (data ?? []) as RequestDecision[];
}

export async function createRequest(workspaceId: string, input: RequestInput) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("requests")
    .insert({
      workspace_id: workspaceId,
      request_type: input.requestType,
      title: input.title.trim(),
      description: emptyToNull(input.description),
      requester_name: input.requesterName.trim(),
      requester_role: input.requesterRole,
      status: "pending",
    })
    .select("*")
    .single();
  throwIfError(error);
  return data as RequestRecord;
}

export async function decideRequest(
  requestId: string,
  decision: "approved" | "rejected",
  decidedBy: string,
  note?: string,
) {
  const supabase = await createServerSupabase();
  const { error: decisionError } = await supabase.from("request_decisions").insert({
    request_id: requestId,
    decision,
    decided_by: decidedBy,
    note: emptyToNull(note),
  });
  throwIfError(decisionError);
  const { data, error } = await supabase
    .from("requests")
    .update({ status: decision })
    .eq("id", requestId)
    .select("*")
    .single();
  throwIfError(error);
  return data as RequestRecord;
}
