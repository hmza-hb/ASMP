import { throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";

export type RequestRow = {
  id: string;
  workspace_id: string;
  request_type: string;
  status: string;
  title: string;
  description: string | null;
  requester_name: string;
  created_at: string;
};

export async function listTeacherRequests(workspaceId: string, requesterName: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("requests")
    .select("id, workspace_id, request_type, status, title, description, requester_name, created_at")
    .eq("workspace_id", workspaceId)
    .eq("requester_name", requesterName)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  throwIfError(error);
  return (data ?? []) as RequestRow[];
}

export async function createTeacherRequest(input: {
  workspaceId: string;
  requestType: "makeup_class" | "class_cancellation" | "room_change" | "schedule_change";
  title: string;
  description?: string;
  requesterName: string;
  scheduledClassId?: string;
}) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("requests")
    .insert({
      workspace_id: input.workspaceId,
      request_type: input.requestType,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      requester_name: input.requesterName.trim(),
      requester_role: "teacher",
      scheduled_class_id: input.scheduledClassId || null,
      status: "pending",
    })
    .select("id")
    .single();
  throwIfError(error);
  return data;
}
