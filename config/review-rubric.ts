import type { CriterionScores, ReviewRubric } from "@/types/review";

/**
 * How applications are scored. Change it through a PR, and bump `version` whenever the
 * criteria, weights or level descriptions change: every review stores the version it used.
 *
 * Weights and level descriptions are placeholders until the CxC team settles them.
 *
 * `monitoring` sets when the stats page highlights a reviewer, once they have `minReviews`.
 *
 * `practice.required` keeps people from claiming real applications until they've scored the
 * ones in config/practice-applications.ts. Raising `practice.round` starts everyone over.
 */
export const reviewRubric = {
  version: "2027.1",
  criteria: [
    {
      id: "technical",
      label: "Technical ability",
      weight: 0.25,
      reads: ["project", "aiHallucination"],
      levels: {
        1: "Blank, off-topic, or nothing specific.",
        3: "Names a real project, says what they did and one concrete challenge.",
        5: "Clear ownership, a hard problem, how they solved it and what they learned.",
      },
    },
    {
      id: "non_technical",
      label: "Non-technical response",
      weight: 0.25,
      reads: ["prompt", "cxcName"],
      levels: {
        1: "Blank or one generic line.",
        3: "Sincere and specific: a prompt with real context, and a genuine go at the name.",
        5: "Specific, thoughtful, shows who they are. Memorable.",
      },
    },
    {
      id: "fit",
      label: "Hackathon fit",
      weight: 0.25,
      reads: ["skills", "hackathonExperience"],
      levels: {
        1: "Nothing suggests they'd take part.",
        3: "Skills or experience they could use to build something at CxC.",
        5: "Would clearly make the most of CxC, experienced or not.",
      },
    },
    {
      id: "resume",
      label: "Resume",
      weight: 0.25,
      reads: ["resumeKey", "github", "linkedin", "hackathonsAttended"],
      levels: {
        1: "No resume, or nothing technical.",
        3: "At least one real project, internship, research role or past hackathon.",
        5: "Several substantial projects or relevant data, ML or software work, with evidence.",
      },
    },
  ],
  targetReviews: 2,
  thirdReviewGap: 1,
  leaseMinutes: 20,
  minReviewsForAdjustment: 20,
  monitoring: {
    minReviews: 20,
    maxAverageDifference: 0.5,
    minSpread: 0.4,
    maxPeerGap: 1,
    minMedianSeconds: 45,
    maxChampionShare: 0.1,
  },
  practice: { required: true, round: 1 },
  flags: { champion: true, concern: true, recuse: true },
  editsAllowed: true,
} as const satisfies ReviewRubric;

/** Weighted sum of the scores, on the same 1–5 scale. Rounded like `review.weighted`. */
export function weightedScore(
  scores: CriterionScores,
  rubric: Pick<ReviewRubric, "criteria"> = reviewRubric
): number {
  const total = rubric.criteria.reduce((sum, { id, weight }) => sum + weight * scores[id], 0);
  return Math.round(total * 1000) / 1000;
}
