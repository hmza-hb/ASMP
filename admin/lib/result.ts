export type ActionOk<T> = { ok: true; data: T };
export type ActionErr = { ok: false; error: string };
export type ActionResult<T> = ActionOk<T> | ActionErr;

export function ok<T>(data: T): ActionOk<T> {
  return { ok: true, data };
}

export function err(error: string): ActionErr {
  return { ok: false, error };
}

export function fromUnknown(error: unknown, fallback = "Something went wrong.") {
  if (error instanceof Error && error.message) return err(error.message);
  if (typeof error === "object" && error && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) return err(message);
  }
  return err(fallback);
}
