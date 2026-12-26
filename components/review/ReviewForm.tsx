"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { reviewRubric } from "@/config/review-rubric";
import {
  claimNextApplication,
  recuseFromApplication,
  ReviewApiError,
  saveReviewDraft,
  submitReview,
  updateReview,
} from "@/lib/api/review";
import { REVIEW_ROUTES } from "@/lib/constants/review";
import type {
  CriterionId,
  CriterionScores,
  ReviewFlags,
  ReviewView,
  Score,
} from "@/types/review";

import { CriterionSections } from "./CriterionSections";
import { ReviewFlagFields } from "./ReviewFlagFields";
import { StartReviewButton } from "./StartReviewButton";

const NO_FLAGS: ReviewFlags = { championNote: null, concern: null };

type ReviewFormProps = {
  view: ReviewView;
  initialScores: Partial<CriterionScores>;
  initialFlags?: ReviewFlags;
  reviewId?: string;
};

/**
 * The scoring screen: one section per criterion, with what it reads beside its buttons.
 * With `reviewId` it edits a review already submitted. Render it with a `key` per
 * application, so nothing carries over to the next one.
 */
export function ReviewForm({
  view,
  initialScores,
  initialFlags = NO_FLAGS,
  reviewId,
}: ReviewFormProps) {
  const router = useRouter();
  const { applicationId, automaticScores } = view;
  const [scores, setScores] = useState({ ...initialScores, ...automaticScores });
  const [flags, setFlags] = useState(initialFlags);
  const [resume, setResume] = useState(view.resume);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message: string; lost: boolean } | null>(null);
  const lastSave = useRef<Promise<void>>(Promise.resolve());

  function showError(failure: unknown) {
    setError({
      message: failure instanceof Error ? failure.message : "Something went wrong.",
      lost: failure instanceof ReviewApiError && failure.status === 409,
    });
  }

  function handleScore(id: CriterionId, score: Score) {
    const next = { ...scores, [id]: score };
    setScores(next);
    if (reviewId) return;

    // One save at a time, so an older one can't land after a newer one.
    lastSave.current = lastSave.current.then(async () => {
      try {
        const unlocked = await saveReviewDraft(applicationId, next);
        if (unlocked) setResume(unlocked);
      } catch (failure) {
        showError(failure);
      }
    });
  }

  async function openNext() {
    const nextId = await claimNextApplication().catch((failure) => {
      // Practice started over while they were reviewing. The review home explains it.
      if (failure instanceof ReviewApiError && failure.status === 409) return null;
      throw failure;
    });
    if (!nextId) return router.push(REVIEW_ROUTES.home);
    window.scrollTo({ top: 0 });
    router.refresh();
  }

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      showError(failure);
      setPending(false);
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (reviewId) {
        await updateReview(reviewId, { scores, flags });
        router.push(REVIEW_ROUTES.mine);
        router.refresh();
        return;
      }
      await lastSave.current;
      await submitReview(applicationId, { scores, flags });
      await openNext();
    });
  }

  function handleRecuse() {
    void run(async () => {
      await recuseFromApplication(applicationId);
      await openNext();
    });
  }

  const complete = reviewRubric.criteria.every(({ id }) => scores[id] !== undefined);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <CriterionSections view={view} resume={resume} scores={scores} onScore={handleScore} />

      <ReviewFlagFields flags={flags} onChange={setFlags} />

      {error ? (
        <div role="alert" className="flex flex-col gap-4 border border-destructive bg-card p-5">
          <p className="font-mono text-sm">{error.message}</p>
          {error.lost ? <StartReviewButton label="Get the next one" /> : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button
          type="submit"
          size="lg"
          disabled={!complete || pending}
          className="px-8 tracking-widest uppercase"
        >
          {reviewId ? "Save changes" : "Submit and next"}
        </Button>
        {!reviewId && reviewRubric.flags.recuse ? (
          <RecuseDialog pending={pending} onConfirm={handleRecuse} />
        ) : null}
      </div>
    </form>
  );
}

function RecuseDialog({ pending, onConfirm }: { pending: boolean; onConfirm: () => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="lg" disabled={pending}>
          I know this person
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="uppercase">Hand this one back?</DialogTitle>
          <DialogDescription className="font-mono">
            Someone else will review it, and you won&apos;t see it again. Your scores for it are
            dropped.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button onClick={onConfirm}>Hand it back</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
