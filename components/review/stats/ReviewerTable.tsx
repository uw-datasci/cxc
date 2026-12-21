import { WarningIcon } from "@phosphor-icons/react";

import { reviewRubric } from "@/config/review-rubric";
import { REVIEWER_HIGHLIGHT_LABELS } from "@/lib/constants/review";
import { cn } from "@/lib/utils";
import type { ReviewerHighlight, ReviewerStats, ReviewStats } from "@/types/review";

const CELL = "px-2 py-3 text-right";
const NAME_CELL = "sticky left-0 bg-card px-4 py-3 text-left";
const { monitoring } = reviewRubric;

type ReviewerTableProps = { reviewers: ReviewerStats[]; team: ReviewStats["team"] };

/** Every reviewer, most reviews first, with the numbers worth a conversation highlighted. */
export function ReviewerTable({ reviewers, team }: ReviewerTableProps) {
  return (
    <section aria-labelledby="reviewers" className="flex flex-col gap-4">
      <h2 id="reviewers" className="text-header-small font-bold uppercase">
        Reviewers
      </h2>
      {reviewers.length === 0 ? (
        <p className="font-mono text-sm">No reviews yet.</p>
      ) : (
        <>
          <div className="overflow-x-auto border border-border bg-card">
            <table className="w-full font-mono text-xs tabular-nums">
              <thead className="border-b border-border align-bottom">
                <tr>
                  <Head className={NAME_CELL}>Reviewer</Head>
                  <Head>Reviews</Head>
                  <Head>Average</Head>
                  {reviewRubric.criteria.map(({ id, label }) => (
                    <Head key={id}>{label}</Head>
                  ))}
                  <Head>Spread</Head>
                  <Head>Gap to others</Head>
                  <Head>Third reviews</Head>
                  <Head>Median time</Head>
                  <Head>Champion</Head>
                  <Head>Concern</Head>
                  <Head>Recused</Head>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <th scope="row" className={cn(NAME_CELL, "font-sans text-sm")}>
                    Team
                  </th>
                  <td className={CELL}>{team.reviews}</td>
                  <td className={CELL}>{formatScore(team.average)}</td>
                  {reviewRubric.criteria.map(({ id }) => (
                    <td key={id} className={CELL}>
                      {formatScore(team.criterionAverages[id])}
                    </td>
                  ))}
                  <td colSpan={7} />
                </tr>
                {reviewers.map((reviewer) => (
                  <ReviewerRow
                    key={reviewer.reviewerId}
                    reviewer={reviewer}
                    teamAverage={team.average ?? 0}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <p className="max-w-prose font-mono text-xs leading-relaxed">
            Highlighted once someone has {monitoring.minReviews} reviews: an average more than{" "}
            {monitoring.maxAverageDifference} from the team&apos;s, a spread (standard
            deviation) under {monitoring.minSpread}, an average gap over {monitoring.maxPeerGap}{" "}
            to others on the same applications, a median under {monitoring.minMedianSeconds}{" "}
            seconds, or Champion on more than {monitoring.maxChampionShare * 100}% of their
            reviews.
          </p>
        </>
      )}
    </section>
  );
}

type ReviewerRowProps = { reviewer: ReviewerStats; teamAverage: number };

function ReviewerRow({ reviewer, teamAverage }: ReviewerRowProps) {
  const { highlights } = reviewer;
  const has = (...any: ReviewerHighlight[]) => any.some((item) => highlights.includes(item));

  return (
    <tr>
      <th scope="row" className={cn(NAME_CELL, "min-w-40 font-normal")}>
        <span className="block font-sans text-sm font-bold">{reviewer.name}</span>
        {highlights.length > 0 ? (
          <span className="block pt-1">
            {highlights.map((item) => REVIEWER_HIGHLIGHT_LABELS[item]).join(" · ")}
          </span>
        ) : null}
      </th>
      <td className={CELL}>{reviewer.reviews}</td>
      <Metric highlighted={has("scores_low", "scores_high")}>
        {formatScore(reviewer.average)}
        <span className="block pt-1">{formatDifference(reviewer.average - teamAverage)}</span>
      </Metric>
      {reviewRubric.criteria.map(({ id }) => (
        <td key={id} className={CELL}>
          {formatScore(reviewer.criterionAverages[id])}
        </td>
      ))}
      <Metric highlighted={has("same_scores")}>{formatScore(reviewer.spread)}</Metric>
      <Metric highlighted={has("disagrees")}>{formatScore(reviewer.peerGap)}</Metric>
      <td className={CELL}>{Math.round(reviewer.thirdReviewShare * 100)}%</td>
      <Metric highlighted={has("fast")}>{formatDuration(reviewer.medianSeconds)}</Metric>
      <Metric highlighted={has("many_champions")}>{reviewer.champions}</Metric>
      <td className={CELL}>{reviewer.concerns}</td>
      <td className={CELL}>{reviewer.recusals}</td>
    </tr>
  );
}

function Head({ className = CELL, children }: React.ComponentProps<"th">) {
  return (
    <th scope="col" className={cn(className, "font-normal")}>
      {children}
    </th>
  );
}

function Metric({
  highlighted,
  children,
}: {
  highlighted: boolean;
  children: React.ReactNode;
}) {
  return (
    <td className={cn(CELL, "whitespace-nowrap", highlighted && "bg-accent font-bold")}>
      {highlighted ? (
        <WarningIcon weight="fill" aria-label="Highlighted" className="mr-1 inline size-3.5" />
      ) : null}
      {children}
    </td>
  );
}

function formatScore(value: number | null | undefined): string {
  return value == null ? "–" : value.toFixed(2);
}

/** Signed difference from the team, e.g. "+0.42". */
function formatDifference(value: number): string {
  const rounded = Math.abs(value).toFixed(2);
  if (rounded === "0.00") return "±0.00";
  return `${value < 0 ? "−" : "+"}${rounded}`;
}

function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  return minutes > 0 ? `${minutes}m ${total % 60}s` : `${total}s`;
}
