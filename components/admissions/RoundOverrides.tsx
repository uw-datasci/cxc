"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { removeOverride } from "@/lib/api/admissions";
import { OVERRIDE_LABELS, OVERRIDE_STATUS_LABELS } from "@/lib/constants/admissions";
import { formatDateTime } from "@/lib/utils/date";
import type { RoundOverride } from "@/types/admissions";

type RoundOverridesProps = {
  roundId: string;
  overrides: RoundOverride[];
  canEdit: boolean;
};

/** Everyone included or excluded by hand, with who did it and why. */
export function RoundOverrides({ roundId, overrides, canEdit }: RoundOverridesProps) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleUndo(applicationId: string) {
    setPendingId(applicationId);
    setError(null);
    try {
      await removeOverride(roundId, applicationId);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.");
    }
    setPendingId(null);
  }

  return (
    <section aria-labelledby="overrides" className="flex flex-col gap-4">
      <h3 id="overrides" className="text-header-tiny font-bold uppercase">
        Included and excluded ({overrides.length})
      </h3>
      {error ? (
        <p role="alert" className="font-mono text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {overrides.length === 0 ? (
        <p className="font-mono text-sm">Nobody yet. The round is the top of the ranking.</p>
      ) : (
        <ul className="divide-y divide-border border border-border bg-card">
          {overrides.map((override) => (
            <li
              key={override.applicationId}
              className="flex flex-wrap items-start justify-between gap-3 p-4"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1 font-mono text-xs leading-relaxed">
                <p className="font-sans text-sm">
                  {OVERRIDE_LABELS[override.action]} <strong>{override.name}</strong>
                </p>
                <p className="text-sm break-words">{override.reason}</p>
                {override.status !== "applied" ? (
                  <p className="font-bold">{OVERRIDE_STATUS_LABELS[override.status]}</p>
                ) : null}
                <p>
                  {override.createdByName}, {formatDateTime(override.createdAt)}
                </p>
              </div>
              {canEdit ? (
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Undo for ${override.name}`}
                  disabled={pendingId === override.applicationId}
                  onClick={() => handleUndo(override.applicationId)}
                >
                  Undo
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
