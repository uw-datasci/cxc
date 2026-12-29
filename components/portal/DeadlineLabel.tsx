"use client";

import { useDeadlineNotice } from "@/components/portal/DeadlineProvider";
import { DeadlineText } from "@/components/shared/DeadlineText";
import { cn } from "@/lib/utils";

/** The application deadline in the portal's frame. Renders nothing outside a {@link DeadlineProvider}. */
export function DeadlineLabel({ className }: Readonly<{ className?: string }>) {
  const notice = useDeadlineNotice();
  if (!notice) return null;

  return (
    <div className={cn("flex items-start gap-3 bg-card", className)}>
      <span aria-hidden className="mt-1 size-3 shrink-0 border-2 border-primary" />
      <DeadlineText notice={notice} />
    </div>
  );
}
