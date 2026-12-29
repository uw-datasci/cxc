import { clientConfig } from "@/config/client";
import { serverConfig } from "@/config/server";
import { formatLongDate, isPast } from "@/lib/utils/date";
import type { ApplicationPhase, DeadlineNotice } from "@/types/application";

const { applicationsDueAt: DUE_AT, applicationsExtendedTo: EXTENDED_TO } = serverConfig;

/** Whether applications can be written right now. Only `extended`'s end is a real cutoff. */
export function applicationPhase(now: number = Date.now()): ApplicationPhase {
  if (!isPast(clientConfig.launchAt, now)) return "not_open";
  if (!isPast(DUE_AT, now)) return "open";
  if (!isPast(EXTENDED_TO, now)) return "extended";
  return "closed";
}

/**
 * The deadline as applicants may see it at `now`, or `null` before launch. The wording is built
 * here, not in a client constant, so the browser never holds a later deadline early.
 */
export function deadlineNotice(now: number = Date.now()): DeadlineNotice | null {
  const dueDate = formatLongDate(DUE_AT);
  const extendedDate = formatLongDate(EXTENDED_TO);

  switch (applicationPhase(now)) {
    case "not_open":
      return null;
    case "open":
      return {
        label: "Applications due",
        date: dueDate,
        summary: `Applications are due ${dueDate}.`,
        refreshAt: DUE_AT,
      };
    case "extended":
      return {
        tag: "Extended",
        label: "Applications due",
        previousDate: formatLongDate(DUE_AT, "date"),
        date: extendedDate,
        summary: `The application deadline has been extended to ${extendedDate}.`,
        refreshAt: EXTENDED_TO,
      };
    case "closed":
      return { label: "Applications closed", summary: "Applications are closed." };
  }
}
