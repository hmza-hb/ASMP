import { emptyToNull, throwIfError } from "@/lib/db/errors";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ClassroomInput } from "@/lib/validators/schemas";
import type { Classroom } from "@/types/database";

export async function listClassrooms(institutionId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("classrooms")
    .select("*")
    .eq("institution_id", institutionId)
    .is("deleted_at", null)
    .order("name");
  throwIfError(error);
  return (data ?? []) as Classroom[];
}

export async function getClassroom(id: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("classrooms")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  throwIfError(error);
  return (data ?? null) as Classroom | null;
}

export async function createClassroom(institutionId: string, input: ClassroomInput) {
  const supabase = await createServerSupabase();
  const equipment = (input.equipment ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const { data, error } = await supabase
    .from("classrooms")
    .insert({
      institution_id: institutionId,
      name: input.name.trim(),
      building: input.building.trim(),
      floor: input.floor.trim(),
      capacity: input.capacity,
      room_type: input.roomType,
      equipment,
      availability_status: input.availabilityStatus,
    })
    .select("*")
    .single();
  throwIfError(error);
  return data as Classroom;
}

export async function updateClassroom(id: string, input: ClassroomInput) {
  const supabase = await createServerSupabase();
  const equipment = (input.equipment ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const { data, error } = await supabase
    .from("classrooms")
    .update({
      name: input.name.trim(),
      building: input.building.trim(),
      floor: input.floor.trim(),
      capacity: input.capacity,
      room_type: input.roomType,
      equipment,
      availability_status: input.availabilityStatus,
    })
    .eq("id", id)
    .select("*")
    .single();
  throwIfError(error);
  return data as Classroom;
}

export async function deleteClassroom(id: string) {
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("classrooms")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  throwIfError(error);
}
