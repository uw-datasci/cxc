"use client";

import { useState } from "react";

import { Answer } from "@/components/review/ApplicationEvidence";
import { ReviewFlagNotes, ReviewScores } from "@/components/review/ReviewScores";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fetchApplicationDetail } from "@/lib/api/admissions";
import { APPLICATION_QUESTIONS } from "@/lib/constants/application-form";
import type { ApplicationDetail, RankedApplicant } from "@/types/admissions";

/** An applicant's name; opens their reviews and answers, fetched when asked for. */
export function ApplicantDetails({ applicant }: { applicant: RankedApplicant }) {
  const { applicationId, name, university, rank, adjusted, raw } = applicant;
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [failed, setFailed] = useState(false);

  async function handleOpenChange(open: boolean) {
    if (!open) return;
    setFailed(false);
    try {
      setDetail(await fetchApplicationDetail(applicationId));
    } catch {
      setFailed(true);
    }
  }

  return (
    <Dialog onOpenChange={handleOpenChange}>
      <DialogTrigger className="text-left font-bold underline-offset-4 hover:underline focus-visible:underline">
        {name}
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-header-small font-bold">{name}</DialogTitle>
          <DialogDescription className="font-mono text-foreground">
            {[
              university,
              `Rank ${rank}`,
              `Adjusted ${adjusted.toFixed(2)}`,
              `Raw ${raw.toFixed(2)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <p role="alert" className="font-mono text-sm text-destructive">
            This application couldn&apos;t be loaded. It may have gone back to review.
          </p>
        ) : detail ? (
          <DetailContent detail={detail} />
        ) : (
          <p role="status" className="font-mono text-sm">
            Loading…
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DetailContent({ detail: { reviews, answers } }: { detail: ApplicationDetail }) {
  return (
    <>
      <div className="flex flex-col gap-4">
        {reviews.map((review) => (
          <div key={review.id} className="flex flex-col gap-2 border-l-2 border-border pl-4">
            <p className="font-bold">{review.reviewerName}</p>
            <ReviewFlagNotes {...review} />
            <ReviewScores {...review} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-6 border-t border-border pt-6">
        {APPLICATION_QUESTIONS.map((question) => (
          <Answer key={question.key} question={question} answers={answers} />
        ))}
      </div>
    </>
  );
}
