import type { DraftSaveStatus } from "@/lib/hooks/useStepDraft";
import { cn } from "@/lib/utils";

const MESSAGES: Record<DraftSaveStatus, string | null> = {
  idle: null,
  saving: "Saving draft…",
  saved: "Draft saved",
  error: "Couldn’t save your draft. We’ll try again when you continue.",
};

/** Live "Saving draft… / Draft saved" line for an autosaving application step. */
export function DraftStatus({
  status,
  className,
}: {
  status: DraftSaveStatus;
  className?: string;
}) {
  const message = MESSAGES[status];
  return (
    <p
      aria-live="polite"
      className={cn(
        "min-h-4 font-mono text-xs tracking-widest uppercase",
        status === "error" ? "text-destructive" : "text-muted-foreground",
        className
      )}
    >
      {message}
    </p>
  );
}
