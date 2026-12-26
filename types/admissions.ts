import type { QuestionsStep } from "@/types/application";
import type { ReviewWithReviewer } from "@/types/review";

export const SCORE_MODES = ["adjusted", "raw"] as const;
export type ScoreMode = (typeof SCORE_MODES)[number];

export const OVERRIDE_ACTIONS = ["include", "exclude"] as const;
export type OverrideAction = (typeof OVERRIDE_ACTIONS)[number];

export interface RankedApplicant {
  applicationId: string;
  name: string;
  university: string | null;
  rank: number;
  raw: number;
  adjusted: number;
  reviewCount: number;
  champions: number;
  concernOpen: boolean;
}

export interface Ranking {
  applicants: RankedApplicant[];
  scoreMode: ScoreMode;
  total: number;
  stillInReview: number;
  page: number;
  pages: number;
}

export interface OfferRound {
  id: string;
  number: number;
  size: number;
  rsvpBy: string | null;
  scoreMode: ScoreMode;
  updatedAt: string;
}

export type OfferRoundSummary = OfferRound & { picked: number };

export interface RoundApplicant extends RankedApplicant {
  override: OverrideAction | null;
  picked: boolean;
}

export type OverrideStatus =
  "applied" | "round_full" | "concern_open" | "disqualified" | "needs_review" | "not_in_queue";

export interface RoundOverride {
  applicationId: string;
  name: string;
  action: OverrideAction;
  reason: string;
  status: OverrideStatus;
  createdByName: string;
  createdAt: string;
}

export interface OfferRoundDetail extends OfferRound {
  updatedByName: string;
  stillInReview: number;
  applicants: RoundApplicant[];
  overrides: RoundOverride[];
}

export interface ApplicationDetail {
  answers: QuestionsStep;
  reviews: ReviewWithReviewer[];
}

export interface RoundSettings {
  size: number;
  rsvpDate: string | null;
  scoreMode: ScoreMode;
}

export interface OverrideInput {
  action: OverrideAction;
  reason: string;
}

export type CreateRoundResult =
  | { ok: true; id: string }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "draft_exists" };

export type UpdateRoundResult =
  | { ok: true }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "not_found" };

export interface DraftRoundPlace {
  override: OverrideAction | null;
  picked: boolean;
}

export interface ExportedApplicant extends Omit<RankedApplicant, "name"> {
  name: string | null;
  email: string | null;
  draftRound: DraftRoundPlace | null;
}

export interface RankingExport {
  filename: string;
  csv: string;
}

export type SetOverrideResult =
  | { ok: true }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "not_eligible" };
