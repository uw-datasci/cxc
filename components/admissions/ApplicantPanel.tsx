"use client";

import { Answer } from "@/components/review/ApplicationEvidence";
import { ReviewFlagNotes, ReviewScores } from "@/components/review/ReviewScores";
import { DrawerBody } from "@/components/staff/RowDrawer";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fetchApplicationDetail } from "@/lib/api/admissions";
import { APPLICATION_QUESTIONS } from "@/lib/constants/application-form";
import type { ApplicationDetail, RankedApplicant } from "@/types/admissions";

/** A ranked applicant's scores, reviews and answers, for a `RowDrawer`. */
export function ApplicantPanel({ applicant }: { applicant: RankedApplicant }) {
  return (
    <>
      <SheetHeader className="border-b border-border p-6 pr-14">
        <SheetTitle className="text-header-small font-bold">{applicant.name}</SheetTitle>
        <SheetDescription className="font-mono text-foreground">
          {[
            applicant.university,
            `Rank ${applicant.rank}`,
            `Adjusted ${applicant.adjusted.toFixed(2)}`,
            `Raw ${applicant.raw.toFixed(2)}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </SheetDescription>
      </SheetHeader>
      <DrawerBody
        id={applicant.applicationId}
        load={fetchApplicationDetail}
        errorText="This application couldn't be loaded. It may have gone back to review."
      >
        {(detail) => <DetailContent detail={detail} />}
      </DrawerBody>
    </>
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
