import type { OverrideAction, OverrideStatus, ScoreMode } from "@/types/admissions";

export const ADMISSIONS_HOME = "/admin/admissions";
export const roundPath = (roundId: string) => `${ADMISSIONS_HOME}/rounds/${roundId}` as const;

export const MAX_ROUND_SIZE = 10_000;
export const MAX_OVERRIDE_REASON = 500;

export const SCORE_MODE_LABELS: Record<ScoreMode, string> = {
  adjusted: "Adjusted score",
  raw: "Raw score",
};

export const OVERRIDE_LABELS: Record<OverrideAction, string> = {
  include: "Included",
  exclude: "Excluded",
};

/** Why an include isn't in the round. `applied` needs no explanation. */
export const OVERRIDE_STATUS_LABELS: Record<Exclude<OverrideStatus, "applied">, string> = {
  round_full: "Not in the round: more people are included than it has offers",
  concern_open: "Not in the round: a Concern is open",
  disqualified: "Not in the round: disqualified",
  needs_review: "Not in the round: needs another review",
  not_in_queue: "Not in the round: this person is now on the team",
};

export const ADMISSIONS_COPY = {
  draftExists: "There's already a draft round. Edit that one, or delete it first.",
  roundNotFound: "This round was deleted. Go back to Admissions.",
  overrideNotEligible:
    "This changed while you had it open. They may have a new Concern or need another review. Reload the page.",
} as const;
