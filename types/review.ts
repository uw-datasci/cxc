import type {
  HackathonExperience,
  PersonalStep,
  QuestionsStep,
  Skill,
} from "@/types/application";

export const CRITERION_IDS = ["technical", "non_technical", "resume", "fit"] as const;
export type CriterionId = (typeof CRITERION_IDS)[number];

export const SCORES = [1, 2, 3, 4, 5] as const;
export type Score = (typeof SCORES)[number];

export type CriterionScores = Record<CriterionId, Score>;

export type RubricField =
  | keyof QuestionsStep
  | keyof Pick<
      PersonalStep,
      | "resumeKey"
      | "github"
      | "linkedin"
      | "hackathonsAttended"
      | "skills"
      | "hackathonExperience"
    >;

export interface RubricCriterion {
  id: CriterionId;
  label: string;
  weight: number;
  reads: readonly RubricField[];
  levels: Record<1 | 3 | 5, string>;
}

export interface MonitoringThresholds {
  minReviews: number;
  maxAverageDifference: number;
  minSpread: number;
  maxPeerGap: number;
  minMedianSeconds: number;
  maxChampionShare: number;
}

export interface ReviewRubric {
  version: string;
  criteria: readonly RubricCriterion[];
  targetReviews: number;
  thirdReviewGap: number;
  leaseMinutes: number;
  minReviewsForAdjustment: number;
  monitoring: MonitoringThresholds;
  practice: { required: boolean; round: number };
  flags: { champion: boolean; concern: boolean; recuse: boolean };
  editsAllowed: boolean;
}

export const CONCERN_KINDS = [
  "plagiarism",
  "ai_written",
  "offensive",
  "duplicate",
  "eligibility",
] as const;
export type ConcernKind = (typeof CONCERN_KINDS)[number];

export const CONCERN_OUTCOMES = ["cleared", "disqualified"] as const;
export type ConcernOutcome = (typeof CONCERN_OUTCOMES)[number];

export interface ReviewFlags {
  championNote: string | null;
  concern: { kind: ConcernKind; note: string } | null;
}

export interface ReviewableApplication {
  id: string;
  program: string | null;
  yearOfStudy: string | null;
  skills: Skill[];
  hackathonExperience: HackathonExperience[];
  hackathonsAttended: string | null;
  github: string | null;
  linkedin: string | null;
  hasResume: boolean;
  answers: QuestionsStep;
}

export interface PracticeApplication extends Omit<ReviewableApplication, "hasResume"> {
  label: string;
  resume: string | null;
}

export interface ResumeEvidence {
  hasResume: boolean;
  github: string | null;
  linkedin: string | null;
  hackathonsAttended: string | null;
}

export interface ReviewView {
  applicationId: string;
  program: string | null;
  yearOfStudy: string | null;
  skills: Skill[];
  hackathonExperience: HackathonExperience[];
  answers: QuestionsStep;
  automaticScores: Partial<CriterionScores>;
  resume: ResumeEvidence | null;
}

export interface ReviewSession {
  view: ReviewView;
  expiresAt: string;
  draftScores: Partial<CriterionScores>;
}

export interface QueueStatus {
  submitted: number;
  complete: number;
  needsThird: number;
  available: number;
  mine: number;
}

export interface MyReview extends ReviewFlags {
  id: string;
  applicationId: string;
  scores: Partial<CriterionScores>;
  weighted: number;
  submittedAt: string;
}

export interface ReviewWithReviewer extends ReviewFlags {
  id: string;
  reviewerName: string;
  scores: Partial<CriterionScores>;
  weighted: number;
}

export interface ConcernCase {
  applicationId: string;
  open: boolean;
  latestConcernAt: string;
  answers: QuestionsStep;
  reviews: ReviewWithReviewer[];
  resolution: {
    outcome: ConcernOutcome;
    note: string;
    resolvedByName: string;
    resolvedAt: string;
  } | null;
}

export interface ApplicantIdentity {
  name: string;
  email: string | null;
  university: string | null;
}

export type ReviewerHighlight =
  "scores_low" | "scores_high" | "same_scores" | "disagrees" | "fast" | "many_champions";

export interface ReviewerMetrics {
  reviews: number;
  average: number;
  criterionAverages: Partial<Record<CriterionId, number>>;
  spread: number;
  peerGap: number | null;
  thirdReviewShare: number;
  medianSeconds: number;
  champions: number;
  concerns: number;
  recusals: number;
}

export interface ReviewerStats extends ReviewerMetrics {
  reviewerId: string;
  name: string;
  highlights: ReviewerHighlight[];
}

export interface ReviewProgress {
  byReviewCount: { reviews: number; applications: number }[];
  applications: number;
  reviewsLeft: number;
  lastHour: number;
  estimatedFinish: string | null;
}

export interface ReviewStats {
  generatedAt: string;
  progress: ReviewProgress;
  team: {
    reviews: number;
    average: number | null;
    criterionAverages: Partial<Record<CriterionId, number>>;
  };
  reviewers: ReviewerStats[];
  distribution: Record<CriterionId, Record<Score, number>>;
  olderRubricReviews: number;
}

export interface PracticeProgress {
  done: number;
  total: number;
  blocksReviewing: boolean;
}

export interface PracticeSession {
  view: ReviewView & { resume: ResumeEvidence };
  resumeText: string | null;
  writtenCriteria: readonly CriterionId[];
  position: number;
}

export interface PracticeComparison {
  practiceId: string;
  label: string;
  mine: number;
  othersAverage: number | null;
  difference: number | null;
  farApart: boolean;
}

export interface PracticeReviewer {
  reviewerId: string;
  name: string;
  done: number;
  average: number | null;
  difference: number | null;
  gap: number | null;
}

export interface PracticeApplicationResult {
  practiceId: string;
  label: string;
  reviews: number;
  average: number | null;
  lowest: number | null;
  highest: number | null;
  mostDisputed: CriterionId | null;
}

export interface PracticeResults {
  total: number;
  reviewers: PracticeReviewer[];
  applications: PracticeApplicationResult[];
}

export type ClaimResult =
  { ok: true; applicationId: string | null } | { ok: false; reason: "practice_needed" };

export type SubmitPracticeResult =
  | { ok: true }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "not_found" | "already_scored" };

export type SaveDraftResult =
  | { ok: true; resume: ResumeEvidence | null }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "lease_lost" };

export type SubmitReviewResult =
  | { ok: true }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "already_reviewed" | "lease_lost" };

export type EditReviewResult =
  | { ok: true }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "not_found" | "edits_closed" };

export type ResumeLinkResult =
  { ok: true; url: string } | { ok: false; reason: "locked" | "not_found" };

export type ResolveConcernResult =
  | { ok: true }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "out_of_date" };
