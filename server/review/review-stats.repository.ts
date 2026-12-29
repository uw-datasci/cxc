import "server-only";

import { BaseRepository } from "@/server/shared/base.repository";
import type { ReviewerMetrics } from "@/types/review";

interface ProgressRow {
  reviews: number;
  applications: number;
  reviewsLeft: number;
}

interface TotalsRow {
  reviews: number;
  average: number | null;
  lastHour: number;
  lastDay: number;
  firstReviewAt: Date | null;
  olderRubric: number;
}

interface ScoreCountRow {
  criterion: string;
  score: number;
  total: number;
}

type ReviewerRow = Omit<ReviewerMetrics, "criterionAverages"> & {
  reviewerId: string;
  criterionAverages: Record<string, number>;
};

export interface ReviewStatsRows {
  progress: ProgressRow[];
  totals: TotalsRow;
  scoreCounts: ScoreCountRow[];
  reviewers: ReviewerRow[];
}

export interface ScoreRules {
  target: number;
  gap: number;
  minReviews: number;
}

/**
 * Totals over every review, for organizers. Internal to this folder. RLS shows anyone below
 * organizer only their own reviews, and `application_scores` refuses them.
 */
export class ReviewStatsRepository extends BaseRepository {
  constructor(userId: string) {
    super(userId);
  }

  async load(
    { target, gap, minReviews }: ScoreRules,
    rubricVersion: string
  ): Promise<ReviewStatsRows> {
    const [progress, totals, scoreCounts, reviewers] = await this.transaction((txn) => [
      txn`
        select
          review_count                              as "reviews",
          count(*)::int                             as "applications",
          sum(greatest(reviews_needed - review_count, 0))::int as "reviewsLeft"
        from application_scores(${target}, ${gap}, ${minReviews})
        where reviews_needed is not null
        group by review_count
        order by review_count`,
      txn`
        select
          count(*)::int                             as "reviews",
          avg(weighted)::float8                     as "average",
          (count(*) filter (where submitted_at > now() - interval '1 hour'))::int
                                                    as "lastHour",
          (count(*) filter (where submitted_at > now() - interval '24 hours'))::int
                                                    as "lastDay",
          min(submitted_at)                         as "firstReviewAt",
          (count(*) filter (where rubric_version <> ${rubricVersion}))::int
                                                    as "olderRubric"
        from review`,
      txn`
        select s.key as "criterion", s.value::int as "score", count(*)::int as "total"
        from review
        cross join lateral jsonb_each_text(review.scores) s
        group by s.key, s.value`,
      txn`
        with peers as (
          select r.reviewer_id, avg(abs(r.weighted - other.weighted)) as gap
          from review r
          join review other
            on other.application_id = r.application_id and other.reviewer_id <> r.reviewer_id
          group by r.reviewer_id
        ),
        criteria as (
          select reviewer_id, jsonb_object_agg(criterion, mean) as averages
          from (
            select review.reviewer_id, s.key as criterion, avg(s.value::int)::float8 as mean
            from review
            cross join lateral jsonb_each_text(review.scores) s
            group by review.reviewer_id, s.key
          ) by_criterion
          group by reviewer_id
        ),
        recusals as (
          select reviewer_id, count(*)::int as total from review_recusal group by reviewer_id
        )
        select
          r.reviewer_id                             as "reviewerId",
          count(*)::int                             as "reviews",
          avg(r.weighted)::float8                   as "average",
          criteria.averages                         as "criterionAverages",
          stddev_pop(r.weighted)::float8            as "spread",
          peers.gap::float8                         as "peerGap",
          avg((s.needs_third or s.review_count > ${target})::int)::float8
                                                    as "thirdReviewShare",
          percentile_cont(0.5) within group (
            order by extract(epoch from r.submitted_at - r.opened_at)
          )::float8                                 as "medianSeconds",
          count(r.champion_note)::int               as "champions",
          count(r.concern_kind)::int                as "concerns",
          coalesce(recusals.total, 0)               as "recusals"
        from review r
        join application_scores(${target}, ${gap}, ${minReviews}) s
          on s.application_id = r.application_id
        left join criteria on criteria.reviewer_id = r.reviewer_id
        left join peers on peers.reviewer_id = r.reviewer_id
        left join recusals on recusals.reviewer_id = r.reviewer_id
        group by r.reviewer_id, criteria.averages, peers.gap, recusals.total
        order by count(*) desc, r.reviewer_id`,
    ]);

    return {
      progress: progress as unknown as ProgressRow[],
      totals: totals![0] as unknown as TotalsRow,
      scoreCounts: scoreCounts as unknown as ScoreCountRow[],
      reviewers: reviewers as unknown as ReviewerRow[],
    };
  }
}
