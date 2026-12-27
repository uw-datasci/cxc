"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OVERRIDE_LABELS } from "@/lib/constants/admissions";
import type { OfferRoundDetail, RoundApplicant } from "@/types/admissions";

import { ApplicantDrawer } from "./ApplicantDrawer";
import { ApplicantTable } from "./ApplicantTable";
import { OverrideDialog } from "./OverrideDialog";

const BELOW_STEP = 25;

/** Who is in the round, then who comes next, with a search over both. */
export function RoundApplicants({
  round,
  canEdit,
}: {
  round: OfferRoundDetail;
  canEdit: boolean;
}) {
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(BELOW_STEP);

  const term = query.trim().toLowerCase();
  const matches = round.applicants.filter(({ name }) => name.toLowerCase().includes(term));
  const picked = matches.filter((applicant) => applicant.picked);
  const below = matches.filter((applicant) => !applicant.picked);

  const tableProps = {
    scoreMode: round.scoreMode,
    linkConcerns: canEdit,
    note: ({ override }: RoundApplicant) => override && OVERRIDE_LABELS[override],
    action: canEdit
      ? (applicant: RoundApplicant) => <RowAction roundId={round.id} applicant={applicant} />
      : undefined,
  };

  return (
    <div className="flex flex-col gap-8">
      <Input
        type="search"
        aria-label="Find someone by name"
        placeholder="Find someone by name"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="max-w-sm bg-card"
      />
      <ApplicantDrawer>
        <section className="flex flex-col gap-4">
          <h3 className="text-header-tiny font-bold uppercase">
            In this round ({picked.length})
          </h3>
          {picked.length > 0 ? (
            <ApplicantTable label="In this round" applicants={picked} {...tableProps} />
          ) : (
            <p className="font-mono text-sm">{term ? "No matches." : "Nobody yet."}</p>
          )}
        </section>
        <section className="flex flex-col gap-4">
          <h3 className="text-header-tiny font-bold uppercase">Not in it ({below.length})</h3>
          {below.length > 0 ? (
            <ApplicantTable
              label="Not in this round"
              applicants={below.slice(0, shown)}
              {...tableProps}
            />
          ) : (
            <p className="font-mono text-sm">{term ? "No matches." : "Nobody."}</p>
          )}
          {below.length > shown ? (
            <Button
              variant="outline"
              className="self-start"
              onClick={() => setShown(shown + BELOW_STEP)}
            >
              Show {Math.min(BELOW_STEP, below.length - shown)} more
            </Button>
          ) : null}
        </section>
      </ApplicantDrawer>
    </div>
  );
}

/** Nothing once someone is overridden: undo it from the list instead. */
function RowAction({ roundId, applicant }: { roundId: string; applicant: RoundApplicant }) {
  const { applicationId, name, picked, override, concernOpen } = applicant;
  if (override || (!picked && concernOpen)) return null;
  return (
    <OverrideDialog
      roundId={roundId}
      applicationId={applicationId}
      name={name}
      action={picked ? "exclude" : "include"}
    />
  );
}
