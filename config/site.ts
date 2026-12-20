/**
 * Site-wide switches.
 *
 * These are plain constants, not environment variables: changing one is a reviewed code
 * change that ships with a deploy, not something that can drift per environment.
 * Safe to import from anywhere — proxy, server, or client code.
 */
export const siteConfig = {
  /**
   * When applications open (Dec 28, 2026, 8:00 PM Eastern). Until then the home page shows
   * the countdown and the application refuses drafts; accounts can still be created. An ISO
   * string with an explicit UTC offset.
   */
  launchAt: "2026-12-28T20:00:00-05:00",
} as const;

/** Whether `launchAt` has passed. Call it per request, never at module scope or build time. */
export function hasLaunched(now: number = Date.now()): boolean {
  return now >= new Date(siteConfig.launchAt).getTime();
}

/**
 * `launchAt` in Eastern time for display: `"date"` gives "December 28", `"datetime"` gives
 * "December 28 at 8:00 PM ET".
 */
export function formatLaunchAt(format: "date" | "datetime" = "datetime"): string {
  const at = new Date(siteConfig.launchAt);
  const day = at.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "America/Toronto",
  });
  if (format === "date") return day;

  const time = at.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Toronto",
  });
  return `${day} at ${time} ET`;
}
