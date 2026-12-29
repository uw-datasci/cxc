"use client";

import { createContext, useContext, type ReactNode } from "react";

import { RefreshAt } from "@/components/shared/RefreshAt";
import type { DeadlineNotice } from "@/types/application";

const DeadlineContext = createContext<DeadlineNotice | null>(null);

/**
 * Hands the deadline from a server layout to {@link PortalShell}, which the step forms render on
 * the client, and refreshes the page when the shown deadline passes.
 */
export function DeadlineProvider({
  notice,
  children,
}: Readonly<{ notice: DeadlineNotice | null; children: ReactNode }>) {
  return (
    <DeadlineContext value={notice}>
      {children}
      {notice?.refreshAt && <RefreshAt at={notice.refreshAt} />}
    </DeadlineContext>
  );
}

export function useDeadlineNotice(): DeadlineNotice | null {
  return useContext(DeadlineContext);
}
