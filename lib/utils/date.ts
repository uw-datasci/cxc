// Every time on the site is shown in Toronto time.
export const TIME_ZONE = "America/Toronto";

const DATE = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: TIME_ZONE });
const ISO_DATE = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});
const DATE_TIME = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: TIME_ZONE,
});
const TIME = new Intl.DateTimeFormat("en-CA", { timeStyle: "short", timeZone: TIME_ZONE });

export function formatDate(value: Date | string): string {
  return DATE.format(new Date(value));
}

/** The Toronto date as `YYYY-MM-DD`, for date inputs. */
export function toDateInput(value: Date | string): string {
  return ISO_DATE.format(new Date(value));
}

export function formatDateTime(value: Date | string): string {
  return DATE_TIME.format(new Date(value));
}

export function formatTime(value: Date | string): string {
  return TIME.format(new Date(value));
}

/**
 * For prose: `"date"` gives "December 28", `"datetime"` gives "December 28 at 8:00 PM ET".
 */
export function formatLongDate(
  value: Date | string,
  format: "date" | "datetime" = "datetime"
): string {
  const at = new Date(value);
  const day = at.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: TIME_ZONE,
  });
  if (format === "date") return day;

  const time = at.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });
  return `${day} at ${time} ET`;
}

/** Whether `at` is now or in the past. Call it per request, never at module scope or build time. */
export function isPast(at: Date | string, now: number = Date.now()): boolean {
  return now >= new Date(at).getTime();
}
