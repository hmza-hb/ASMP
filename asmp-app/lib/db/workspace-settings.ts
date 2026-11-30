import { throwIfError } from "@/lib/db/errors";
import { DEFAULT_GRID, type ScheduleGridConfig } from "@/lib/timetable/grid";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getWorkspaceGridConfig(workspaceId: string): Promise<ScheduleGridConfig> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("workspace_settings")
    .select(
      "opening_time, closing_time, lecture_duration_minutes, break_duration_minutes",
    )
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  throwIfError(error);

  if (!data) return DEFAULT_GRID;

  return {
    openingTime: String(data.opening_time).slice(0, 5),
    closingTime: String(data.closing_time).slice(0, 5),
    lectureDurationMinutes: Number(data.lecture_duration_minutes) || DEFAULT_GRID.lectureDurationMinutes,
    breakDurationMinutes: Number(data.break_duration_minutes) || DEFAULT_GRID.breakDurationMinutes,
  };
}