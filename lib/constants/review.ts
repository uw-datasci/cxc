import type { ConcernKind, ConcernOutcome, ReviewerHighlight } from "@/types/review";

export const REVIEW_ROUTES = {
  home: "/admin/applications",
  review: "/admin/review",
  mine: "/admin/review/mine",
  practice: "/admin/review/practice",
  concerns: "/admin/review/concerns",
} as const;

export const DELETED_ACCOUNT = "Deleted account";

export const MAX_CHAMPION_NOTE = 200;
export const MAX_CONCERN_NOTE = 1000;

export const CONCERN_KIND_LABELS: Record<ConcernKind, string> = {
  plagiarism: "Plagiarism",
  ai_written: "AI-written answers",
  offensive: "Offensive content",
  duplicate: "Suspected duplicate",
  eligibility: "Eligibility doubt",
};

export const CONCERN_OUTCOME_LABELS: Record<ConcernOutcome, string> = {
  cleared: "Cleared",
  disqualified: "Disqualified",
};

export const REVIEWER_HIGHLIGHT_LABELS: Record<ReviewerHighlight, string> = {
  scores_low: "Scores low",
  scores_high: "Scores high",
  same_scores: "Gives everyone similar scores",
  disagrees: "Often disagrees",
  fast: "Very fast",
  many_champions: "Champions a lot",
};

export const REVIEW_COPY = {
  leaseLost:
    "Your hold on this application ran out and someone else picked it up. Your scores weren't saved. Get the next one to keep going.",
  alreadyReviewed: "You've already reviewed this application. You can edit it in My reviews.",
  resumeLocked: "Score the written answers first. The resume opens after that.",
  resumeMissing: "The resume file couldn't be found.",
  editsClosed: "Reviews can't be changed any more.",
  concernOutOfDate:
    "This changed while you had it open. Reload the page to see the latest concern.",
  practiceNeeded: "Finish the practice applications first, then you can review real ones.",
  practiceScored: "You've already scored this one. Reload the page to get the next.",
  queueEmpty: "Nothing left for you to review right now. Check back later.",
} as const;

/** A short name for an application that says nothing about the applicant. */
export function applicationReference(applicationId: string): string {
  return applicationId.slice(0, 8).toUpperCase();
}
