"use client";

import { createContext, use, useEffect, useRef, useState } from "react";

import { Answer } from "@/components/review/ApplicationEvidence";
import { ReviewFlagNotes, ReviewScores } from "@/components/review/ReviewScores";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { fetchApplicationDetail } from "@/lib/api/admissions";
import { APPLICATION_QUESTIONS } from "@/lib/constants/application-form";
import type { ApplicationDetail, RankedApplicant } from "@/types/admissions";

type ApplicantDrawerValue = {
  openId: string | null;
  openApplicant: (applicant: RankedApplicant, trigger: HTMLElement | null) => void;
};

const ApplicantDrawerContext = createContext<ApplicantDrawerValue | null>(null);

export function useApplicantDrawer() {
  const value = use(ApplicantDrawerContext);
  if (!value) throw new Error("useApplicantDrawer needs an ApplicantDrawer above it.");
  return value;
}

/** One drawer for every applicant row inside it. The page stays usable, so rows can be switched. */
export function ApplicantDrawer({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // Kept after closing, so the drawer isn't empty while it slides out.
  const [applicant, setApplicant] = useState<RankedApplicant | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  function openApplicant(next: RankedApplicant, trigger: HTMLElement | null) {
    triggerRef.current = trigger;
    setApplicant(next);
    setOpen(true);
  }

  return (
    <ApplicantDrawerContext
      value={{ openId: open && applicant ? applicant.applicationId : null, openApplicant }}
    >
      {children}
      <Sheet modal={false} open={open} onOpenChange={setOpen}>
        {applicant ? (
          <SheetContent
            onInteractOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              triggerRef.current?.focus({ preventScroll: true });
            }}
            className="gap-0 data-[side=right]:w-full data-[side=right]:sm:w-1/2 data-[side=right]:sm:max-w-2xl"
          >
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
            <DrawerBody key={applicant.applicationId} applicationId={applicant.applicationId} />
          </SheetContent>
        ) : null}
      </Sheet>
    </ApplicantDrawerContext>
  );
}

/** Keyed by application, so each one starts at the top with its own loading state. */
function DrawerBody({ applicationId }: { applicationId: string }) {
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetchApplicationDetail(applicationId).then(
      (loaded) => {
        if (!ignore) setDetail(loaded);
      },
      () => {
        if (!ignore) setFailed(true);
      }
    );
    return () => {
      ignore = true;
    };
  }, [applicationId]);

  return (
    <div className="flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain p-6">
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
    </div>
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
