"use client";

import { cn } from "@/lib/utils";
import type { RankedApplicant } from "@/types/admissions";

import { useApplicantDrawer } from "./ApplicantDrawer";

type ApplicantRowProps = {
  applicant: RankedApplicant;
  children: React.ReactNode;
};

/**
 * A table row that shows the applicant in the drawer. One cell needs a button marked
 * `data-row-trigger`, so the keyboard can open it too.
 */
export function ApplicantRow({ applicant, children }: ApplicantRowProps) {
  const { openId, openApplicant } = useApplicantDrawer();
  const isOpen = openId === applicant.applicationId;

  function handleClick({ currentTarget, target }: React.MouseEvent<HTMLTableRowElement>) {
    // Clicks in a dialog opened from the row bubble here through React, but aren't in its DOM.
    if (!(target instanceof Element) || !currentTarget.contains(target)) return;
    if (target.closest("a, button:not([data-row-trigger])")) return;
    openApplicant(applicant, currentTarget.querySelector<HTMLElement>("[data-row-trigger]"));
  }

  return (
    <tr
      onClick={handleClick}
      aria-current={isOpen ? "true" : undefined}
      className={cn("cursor-pointer hover:bg-accent", isOpen && "bg-accent")}
    >
      {children}
    </tr>
  );
}
