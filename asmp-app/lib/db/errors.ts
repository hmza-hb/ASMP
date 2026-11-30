type DbError = { message?: string; code?: string } | null;

export function isMissingStudentsTable(error: DbError) {
  return error?.code === "PGRST205" && (error.message ?? "").includes("students");
}

/** Shown in the student/teacher app only. Never mention migrations or internal paths. */
export function userFacingDbError(error: { message?: string; code?: string } | null | undefined) {
  if (!error) return "Something went wrong. Try again.";
  if (isMissingStudentsTable(error)) {
    return "We could not save your profile right now. You can still continue.";
  }
  return "Something went wrong. Try again.";
}

/** Server logs / admin tooling. */
export function formatDbError(error: { message?: string; code?: string }) {
  if (isMissingStudentsTable(error)) {
    return "The students table is missing on Supabase. Run migrations/0004_students.sql, then reload the schema cache.";
  }
  return error.message ?? "Database request failed.";
}

export function throwIfError(error: DbError) {
  if (error) {
    throw new Error(formatDbError(error));
  }
}