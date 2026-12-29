"use client";

import { useEffect, useRef, useState } from "react";

import { fetchReviewStats } from "@/lib/api/review";
import { formatTime } from "@/lib/utils/date";
import type { ReviewStats as Stats } from "@/types/review";

import { ReviewerTable } from "./ReviewerTable";
import { ReviewProgress } from "./ReviewProgress";
import { ScoreDistribution } from "./ScoreDistribution";

const REFRESH_MS = 30_000;

/** The stats page's content. Refreshes itself while the tab is visible. */
export function ReviewStats({ initial }: { initial: Stats }) {
  const [stats, setStats] = useState(initial);
  const [failed, setFailed] = useState(false);
  const loading = useRef(false);

  useEffect(() => {
    async function refresh() {
      if (document.hidden || loading.current) return;
      loading.current = true;
      try {
        setStats(await fetchReviewStats());
        setFailed(false);
      } catch {
        setFailed(true);
      }
      loading.current = false;
    }

    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const { progress, team, reviewers, distribution, olderRubricReviews } = stats;
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3 font-mono text-sm">
        {failed ? (
          <p role="status">
            Couldn&apos;t refresh, trying again every 30 seconds. These numbers are from{" "}
            {formatTime(stats.generatedAt)}
          </p>
        ) : (
          <p>Refreshes every 30 seconds. Last updated {formatTime(stats.generatedAt)}</p>
        )}
        {olderRubricReviews > 0 ? (
          <p className="border border-border bg-card p-4">
            <strong>The rubric changed during review.</strong> {olderRubricReviews} of{" "}
            {team.reviews} reviews used an older version, so their scores may not compare with
            the rest.
          </p>
        ) : null}
      </div>
      <ReviewProgress progress={progress} />
      <ReviewerTable reviewers={reviewers} team={team} />
      {team.reviews > 0 ? (
        <ScoreDistribution distribution={distribution} averages={team.criterionAverages} />
      ) : null}
    </div>
  );
}
