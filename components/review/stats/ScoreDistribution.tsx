import { reviewRubric } from "@/config/review-rubric";
import { SCORES, type ReviewStats } from "@/types/review";

type ScoreDistributionProps = {
  distribution: ReviewStats["distribution"];
  averages: ReviewStats["team"]["criterionAverages"];
};

/** How often each score was given, one chart per criterion on a shared scale. */
export function ScoreDistribution({ distribution, averages }: ScoreDistributionProps) {
  const highest = Math.max(
    1,
    ...reviewRubric.criteria.flatMap(({ id }) => SCORES.map((score) => distribution[id][score]))
  );

  return (
    <section aria-labelledby="distribution" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="distribution" className="text-header-small font-bold uppercase">
          Scores given
        </h2>
        <p className="font-mono text-sm">Number of reviews that gave each score.</p>
      </div>
      <div className="grid gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
        {reviewRubric.criteria.map(({ id, label }) => {
          const total = SCORES.reduce((sum, score) => sum + distribution[id][score], 0);
          return (
            <figure key={id} className="flex flex-col gap-4 bg-card p-5">
              <figcaption className="flex flex-col gap-1">
                <span className="font-bold">{label}</span>
                <span className="font-mono text-xs">
                  Average {averages[id]?.toFixed(2) ?? "–"}
                </span>
              </figcaption>
              <ol className="grid grid-cols-5 font-mono text-xs">
                {SCORES.map((score) => {
                  const count = distribution[id][score];
                  const share = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <li
                      key={score}
                      title={`${count} reviews scored ${score} (${share}%)`}
                      className="group flex flex-col items-center"
                    >
                      <span className="sr-only">Scored {score}:</span>
                      <span className="flex h-28 w-full flex-col items-center justify-end gap-1 border-b border-border">
                        <span>{count}</span>
                        <span
                          aria-hidden
                          className="w-6 bg-chart-1 group-hover:bg-dark-blue"
                          style={{ height: `${(count / highest) * 80}%` }}
                        />
                      </span>
                      <span aria-hidden className="pt-2">
                        {score}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
