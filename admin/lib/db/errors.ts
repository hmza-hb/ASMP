type DbError = { message?: string; code?: string; details?: string } | null;

export function throwIfError(error: DbError) {
  if (error) {
    throw new Error(formatDbError(error));
  }
}

export function formatDbError(error: { message?: string; code?: string }) {
  if (error.code === "23505") {
    if (error.message?.includes("teachers_workspace_email_live")) {
      return "A teacher with this official email already exists in this workspace.";
    }
    return "This record conflicts with an existing one. Check unique fields and try again.";
  }
  return error.message ?? "Database request failed.";
}

export function emptyToNull(value: string | undefined | null) {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}
