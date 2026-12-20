const EASTERN = "America/Toronto";

/** Whether `at` is now or in the past. Call it per request, never at module scope or build time. */
export function isPast(at: string | Date, now: number = Date.now()): boolean {
  return now >= new Date(at).getTime();
}

/**
 * `at` in Eastern time for display: `"date"` gives "December 28", `"datetime"` gives
 * "December 28 at 8:00 PM ET".
 */
export function formatDate(
  at: string | Date,
  format: "date" | "datetime" = "datetime"
): string {
  const value = new Date(at);
  const day = value.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: EASTERN,
  });
  if (format === "date") return day;

  const time = value.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: EASTERN,
  });
  return `${day} at ${time} ET`;
}
