import { reviewRubric } from "@/config/review-rubric";
import type {
  CriterionId,
  CriterionScores,
  ResumeEvidence,
  ReviewView,
  Score,
} from "@/types/review";

import { ApplicationEvidence } from "./ApplicationEvidence";
import { CriterionScore } from "./CriterionScore";

type CriterionSectionsProps = {
  view: ReviewView;
  resume: ResumeEvidence | null;
  resumeText?: string | null;
  scores: Partial<CriterionScores>;
  onScore: (id: CriterionId, score: Score) => void;
};

/**
 * One section per criterion, with what it reads beside its buttons. The resume criterion
 * stays closed while `resume` is `null`.
 */
export function CriterionSections({
  view,
  resume,
  resumeText,
  scores,
  onScore,
}: CriterionSectionsProps) {
  return reviewRubric.criteria.map((criterion) => (
    <section
      key={criterion.id}
      aria-labelledby={`criterion-${criterion.id}`}
      className="border border-border bg-card"
    >
      <h2
        id={`criterion-${criterion.id}`}
        className="border-b border-border px-5 py-3 text-header-small font-bold uppercase"
      >
        {criterion.label}
      </h2>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="p-5">
          <ApplicationEvidence
            criterion={criterion}
            view={view}
            resume={resume}
            resumeText={resumeText}
          />
        </div>
        <div className="border-t border-border p-5 lg:border-t-0 lg:border-l">
          <CriterionScore
            criterion={criterion}
            value={scores[criterion.id]}
            automatic={view.automaticScores[criterion.id] !== undefined}
            disabled={!resume && criterion.id === "resume"}
            onChange={(score) => onScore(criterion.id, score)}
          />
        </div>
      </div>
    </section>
  ));
}
