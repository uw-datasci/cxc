import { reviewRubric } from "@/config/review-rubric";
import { CONCERN_KIND_LABELS } from "@/lib/constants/review";
import type { CriterionScores, ReviewFlags } from "@/types/review";

/** One review's scores on a line: each criterion, then the weighted score. */
export function ReviewScores({
  scores,
  weighted,
}: {
  scores: Partial<CriterionScores>;
  weighted: number;
}) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs">
      {reviewRubric.criteria.map(({ id, label }) => (
        <div key={id} className="flex gap-2">
          <dt>{label}</dt>
          <dd className="font-bold">{scores[id] ?? "–"}</dd>
        </div>
      ))}
      <div className="flex gap-2">
        <dt>Weighted</dt>
        <dd className="font-bold">{weighted.toFixed(2)}</dd>
      </div>
    </dl>
  );
}

/** A review's flags with their notes. Renders nothing when there are none. */
export function ReviewFlagNotes({ championNote, concern }: ReviewFlags) {
  if (!championNote && !concern) return null;
  return (
    <ul className="flex flex-col gap-1 font-mono text-sm break-words">
      {championNote ? (
        <li>
          <strong>Champion:</strong> {championNote}
        </li>
      ) : null}
      {concern ? (
        <li>
          <strong>Concern, {CONCERN_KIND_LABELS[concern.kind].toLowerCase()}:</strong>{" "}
          {concern.note}
        </li>
      ) : null}
    </ul>
  );
}
