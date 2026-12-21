import { formatDateTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import type { ReviewProgress as Progress } from "@/types/review";

// Darker with every review; no reviews yet reads as the empty track.
const SEGMENT_COLORS = ["bg-grid-grey", "bg-chart-1", "bg-chart-2", "bg-chart-3"];

export function ReviewProgress({ progress }: { progress: Progress }) {
  const { byReviewCount, applications, reviewsLeft, lastHour, estimatedFinish } = progress;
  const tiles = [
    { label: "Reviews left", value: String(reviewsLeft) },
    { label: "Reviews in the last hour", value: String(lastHour) },
    {
      label: "Estimated finish",
      value: estimatedFinish
        ? formatDateTime(estimatedFinish)
        : applications > 0 && reviewsLeft === 0
          ? "Done"
          : "–",
    },
  ];

  return (
    <section aria-labelledby="progress" className="flex flex-col gap-4">
      <h2 id="progress" className="text-header-small font-bold uppercase">
        Progress
      </h2>
      <div className="flex flex-col gap-5 border border-border bg-card p-5">
        <div aria-hidden className="flex h-2 gap-0.5">
          {byReviewCount.map(({ reviews, applications: count }) =>
            count > 0 ? (
              <div
                key={reviews}
                className={cn("min-w-1", SEGMENT_COLORS[reviews])}
                style={{ flexGrow: count, flexBasis: 0 }}
              />
            ) : null
          )}
        </div>
        <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {byReviewCount.map(({ reviews, applications: count }) => (
            <div key={reviews} className="flex flex-col-reverse justify-end gap-1">
              <dt className="flex items-center gap-2 font-mono text-xs">
                <span aria-hidden className={cn("size-2.5", SEGMENT_COLORS[reviews])} />
                {reviews === 0
                  ? "No reviews yet"
                  : `${reviews} ${reviews === 1 ? "review" : "reviews"}`}
              </dt>
              <dd className="text-header-sub font-bold">
                {count}
                <span className="pl-2 font-mono text-xs font-normal">
                  {applications > 0 ? `${Math.round((count / applications) * 100)}%` : ""}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <dl className="grid gap-px border border-border bg-border sm:grid-cols-3">
        {tiles.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1 bg-card p-5">
            <dt className="font-mono text-xs tracking-widest uppercase">{label}</dt>
            <dd className="text-header-sub font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
