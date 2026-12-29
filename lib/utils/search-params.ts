/** A single trimmed query-string value; repeated or missing params read as `""`. */
export function textParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}
