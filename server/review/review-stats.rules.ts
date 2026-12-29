/** What the stats page highlights and estimates. Pure: no database, no request. */

import { reviewRubric } from "@/config/review-rubric";
import type { MonitoringThresholds, ReviewerHighlight, ReviewerMetrics } from "@/types/review";

const HOUR_MS = 60 * 60 * 1000;
const PACE_WINDOW_MS = 24 * HOUR_MS;

/** What to look at for one reviewer. Empty until they have enough reviews to judge. */
export function reviewerHighlights(
  reviewer: ReviewerMetrics,
  teamAverage: number,
  limits: MonitoringThresholds = reviewRubric.monitoring
): ReviewerHighlight[] {
  if (reviewer.reviews < limits.minReviews) return [];

  const difference = reviewer.average - teamAverage;
  const highlights: ReviewerHighlight[] = [];
  if (difference < -limits.maxAverageDifference) highlights.push("scores_low");
  if (difference > limits.maxAverageDifference) highlights.push("scores_high");
  if (reviewer.spread < limits.minSpread) highlights.push("same_scores");
  if (reviewer.peerGap !== null && reviewer.peerGap > limits.maxPeerGap) {
    highlights.push("disagrees");
  }
  if (reviewer.medianSeconds < limits.minMedianSeconds) highlights.push("fast");
  if (reviewer.champions / reviewer.reviews > limits.maxChampionShare) {
    highlights.push("many_champions");
  }
  return highlights;
}

/**
 * When the remaining reviews would be done at the pace of the last 24 hours, or since the
 * first review if that is sooner. `null` when nothing is left or nobody has been reviewing.
 */
export function estimateFinish(
  pace: { reviewsLeft: number; lastDay: number; firstReviewAt: Date | null },
  now: Date
): Date | null {
  const { reviewsLeft, lastDay, firstReviewAt } = pace;
  if (reviewsLeft === 0 || lastDay === 0 || !firstReviewAt) return null;

  // At least an hour, so the first few reviews don't promise a finish in minutes.
  const elapsed = Math.max(now.getTime() - firstReviewAt.getTime(), HOUR_MS);
  const msPerReview = Math.min(elapsed, PACE_WINDOW_MS) / lastDay;
  return new Date(now.getTime() + reviewsLeft * msPerReview);
}
