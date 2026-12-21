"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fetchApplicant, resolveConcern } from "@/lib/api/review";
import { APPLICATION_QUESTIONS } from "@/lib/constants/application-form";
import {
  applicationReference,
  CONCERN_OUTCOME_LABELS,
  MAX_CONCERN_NOTE,
} from "@/lib/constants/review";
import { formatDateTime } from "@/lib/utils/date";
import type { ApplicantIdentity, ConcernCase, ConcernOutcome } from "@/types/review";

import { Answer } from "./ApplicationEvidence";
import { ReviewFlagNotes, ReviewScores } from "./ReviewScores";

/** One application with a Concern: its answers, its reviews, and the form that settles it. */
export function ConcernCard({ concern }: { concern: ConcernCase }) {
  const { applicationId, answers, reviews, resolution } = concern;
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleResolve(outcome: ConcernOutcome) {
    setPending(true);
    setError(null);
    try {
      await resolveConcern(applicationId, { outcome, note, seenAt: concern.latestConcernAt });
      setNote("");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.");
    }
    setPending(false);
  }

  return (
    <article className="flex flex-col border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <h3 className="font-mono text-sm tracking-widest">
          Application {applicationReference(applicationId)}
        </h3>
        <ApplicantReveal applicationId={applicationId} />
      </header>

      <div className="flex flex-col gap-4 p-5">
        {reviews.map((review) => (
          <div key={review.id} className="flex flex-col gap-2 border-l-2 border-border pl-4">
            <p className="font-bold">{review.reviewerName}</p>
            <ReviewFlagNotes {...review} />
            <ReviewScores {...review} />
          </div>
        ))}
      </div>

      <details className="border-t border-border">
        <summary className="cursor-pointer px-5 py-3 font-mono text-sm">
          Read the answers
        </summary>
        <div className="flex flex-col gap-6 px-5 pb-5">
          {APPLICATION_QUESTIONS.map((question) => (
            <Answer key={question.key} question={question} answers={answers} />
          ))}
        </div>
      </details>

      <div className="flex flex-col gap-3 border-t border-border p-5">
        {resolution ? (
          <p className="font-mono text-sm">
            <strong>{CONCERN_OUTCOME_LABELS[resolution.outcome]}</strong> by{" "}
            {resolution.resolvedByName}, {formatDateTime(resolution.resolvedAt)}:{" "}
            {resolution.note}
          </p>
        ) : null}
        <Textarea
          aria-label="Note on your decision"
          placeholder={
            resolution ? "Why you're changing it" : "Why you're clearing or disqualifying"
          }
          maxLength={MAX_CONCERN_NOTE}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="flex flex-wrap gap-3">
          <Button
            disabled={pending || !note.trim()}
            onClick={() => handleResolve("cleared")}
            variant="outline"
          >
            Clear
          </Button>
          <Button
            disabled={pending || !note.trim()}
            onClick={() => handleResolve("disqualified")}
            variant="destructive"
          >
            Disqualify
          </Button>
        </div>
        {error ? (
          <p role="alert" className="font-mono text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </article>
  );
}

/** Reviewing is blind, so the applicant is fetched only when an organizer asks. */
function ApplicantReveal({ applicationId }: { applicationId: string }) {
  const [applicant, setApplicant] = useState<ApplicantIdentity | null>(null);
  const [failed, setFailed] = useState(false);

  if (applicant) {
    return (
      <p className="font-mono text-sm break-all">
        {[applicant.name, applicant.email, applicant.university].filter(Boolean).join(" · ")}
      </p>
    );
  }

  async function handleShow() {
    setFailed(false);
    try {
      setApplicant(await fetchApplicant(applicationId));
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {failed ? (
        <span role="alert" className="font-mono text-xs text-destructive">
          Couldn&apos;t load the applicant.
        </span>
      ) : null}
      <Button size="sm" variant="outline" onClick={handleShow}>
        Show applicant
      </Button>
    </div>
  );
}
