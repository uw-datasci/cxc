import type { PersonalStep, QuestionsStep } from "@/types/application";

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

export interface ReviewRubric {
  version: string;
  criteria: readonly RubricCriterion[];
  targetReviews: number;
  thirdReviewGap: number;
  leaseMinutes: number;
  minReviewsForAdjustment: number;
  flags: { champion: boolean; concern: boolean; recuse: boolean };
  editsAllowed: boolean;
}
