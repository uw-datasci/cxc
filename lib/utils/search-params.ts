/** A single trimmed query-string value; repeated or missing params read as `""`. */
export function textParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/** A 1-based page number; anything else reads as page 1. */
export function pageParam(value: string | string[] | undefined): number {
  return Math.min(Math.max(1, Math.trunc(Number(textParam(value))) || 1), 10_000);
}
