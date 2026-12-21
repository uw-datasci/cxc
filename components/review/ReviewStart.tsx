import Link from "next/link";

import { Button } from "@/components/ui/button";
import { REVIEW_ROUTES } from "@/lib/constants/review";
import type { PracticeProgress } from "@/types/review";

import { StartReviewButton } from "./StartReviewButton";

type ReviewStartProps = { practice: PracticeProgress; holding?: boolean };

/** Starts reviewing, or sends the reviewer to practice first. */
export function ReviewStart({ practice, holding = false }: ReviewStartProps) {
  // Someone already holding an application may finish it.
  if (holding) return <StartReviewButton label="Continue reviewing" />;
  if (!practice.blocksReviewing) return <StartReviewButton />;

  const { done, total } = practice;
  return (
    <div className="flex flex-col items-start gap-4 border border-border bg-card p-5">
      <p className="max-w-prose font-mono text-sm leading-relaxed">
        <strong>Practice first.</strong> Everyone scores the same {total} made-up applications
        before real ones, so we can see where we read the rubric differently.
        {done > 0 ? ` You've done ${done}.` : ""}
      </p>
      <Button asChild size="lg" className="px-8 tracking-widest uppercase">
        <Link href={REVIEW_ROUTES.practice}>
          {done > 0 ? "Continue practice" : "Start practice"}
        </Link>
      </Button>
    </div>
  );
}
