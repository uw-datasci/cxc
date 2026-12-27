import "server-only";

import { reviewRubric } from "@/config/review-rubric";
import { DELETED_ACCOUNT } from "@/lib/constants/review";
import { peopleService } from "@/server/people/people.service";
import {
  CRITERION_IDS,
  SCORES,
  type CriterionId,
  type ReviewRubric,
  type ReviewStats,
  type Score,
} from "@/types/review";

import { ReviewStatsRepository, type ReviewStatsRows } from "./review-stats.repository";
import { estimateFinish, reviewerHighlights } from "./review-stats.rules";

const rubric: ReviewRubric = reviewRubric;

/** Organizer: how far along review is, and whether its scores can be trusted. */
export class ReviewStatsService {
  private readonly repository: ReviewStatsRepository;

  constructor(private readonly userId: string) {
    this.repository = new ReviewStatsRepository(userId);
  }

  async get(): Promise<ReviewStats> {
    const { progress, totals, scoreCounts, reviewers } = await this.repository.load(
      {
        target: rubric.targetReviews,
        gap: rubric.thirdReviewGap,
        minReviews: rubric.minReviewsForAdjustment,
      },
      rubric.version
    );
    const names = await peopleService.namesFor(
      this.userId,
      reviewers.map(({ reviewerId }) => reviewerId)
    );

    const now = new Date();
    const reviewsLeft = progress.reduce((sum, row) => sum + row.reviewsLeft, 0);
    const distribution = toDistribution(scoreCounts);
    const { lastHour, lastDay, firstReviewAt } = totals;
    const finish = estimateFinish({ reviewsLeft, lastDay, firstReviewAt }, now);
    // Always 0 up to a third review, so the bar keeps its shape as review moves along.
    const byReviewCount = Array.from({ length: rubric.targetReviews + 2 }, (_, reviews) => ({
      reviews,
      applications: progress.find((row) => row.reviews === reviews)?.applications ?? 0,
    }));

    return {
      generatedAt: now.toISOString(),
      progress: {
        byReviewCount,
        applications: progress.reduce((sum, row) => sum + row.applications, 0),
        reviewsLeft,
        lastHour,
        estimatedFinish: finish?.toISOString() ?? null,
      },
      team: {
        reviews: totals.reviews,
        average: totals.average,
        criterionAverages: averagesOf(distribution),
      },
      reviewers: reviewers.map((row) => ({
        ...row,
        name: names.get(row.reviewerId)?.name ?? DELETED_ACCOUNT,
        highlights: reviewerHighlights(row, totals.average ?? 0),
      })),
      distribution,
      olderRubricReviews: totals.olderRubric,
    };
  }
}

/** Every criterion and score, with 0 where nobody gave it. */
function toDistribution(rows: ReviewStatsRows["scoreCounts"]): ReviewStats["distribution"] {
  const countOf = (criterion: CriterionId, score: Score) =>
    rows.find((row) => row.criterion === criterion && row.score === score)?.total ?? 0;

  return Object.fromEntries(
    CRITERION_IDS.map((id) => [
      id,
      Object.fromEntries(SCORES.map((score) => [score, countOf(id, score)])),
    ])
  ) as ReviewStats["distribution"];
}

function averagesOf(
  distribution: ReviewStats["distribution"]
): Partial<Record<CriterionId, number>> {
  const averages: Partial<Record<CriterionId, number>> = {};
  for (const id of CRITERION_IDS) {
    const total = SCORES.reduce((sum, score) => sum + distribution[id][score], 0);
    if (total === 0) continue;
    averages[id] =
      SCORES.reduce((sum, score) => sum + score * distribution[id][score], 0) / total;
  }
  return averages;
}
