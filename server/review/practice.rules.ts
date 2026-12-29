/** Comparing practice scores. Pure: no database, no request. */

import {
  CRITERION_IDS,
  type CriterionId,
  type CriterionScores,
  type PracticeApplicationResult,
  type PracticeReviewer,
} from "@/types/review";

export interface PracticeScore {
  practiceId: string;
  reviewerId: string;
  scores: Partial<CriterionScores>;
  weighted: number;
}

/**
 * One reviewer's practice next to everyone else's. `difference` is signed (below 0 means they
 * score lower), `gap` ignores the direction. Both skip applications nobody else has scored.
 */
export function reviewerPractice(
  reviewerId: string,
  all: PracticeScore[]
): Omit<PracticeReviewer, "reviewerId" | "name"> {
  const mine = all.filter((score) => score.reviewerId === reviewerId);
  const differences = mine.flatMap(({ practiceId, weighted }) => {
    const others = all.filter(
      (score) => score.practiceId === practiceId && score.reviewerId !== reviewerId
    );
    const average = mean(others.map((score) => score.weighted));
    return average === null ? [] : [weighted - average];
  });

  return {
    done: mine.length,
    average: mean(mine.map(({ weighted }) => weighted)),
    difference: mean(differences),
    gap: mean(differences.map(Math.abs)),
  };
}

/** How one practice application was scored, and the criterion people disagreed on most. */
export function applicationPractice(
  scores: PracticeScore[]
): Omit<PracticeApplicationResult, "practiceId" | "label"> {
  const weighted = scores.map((score) => score.weighted);
  return {
    reviews: scores.length,
    average: mean(weighted),
    lowest: weighted.length > 0 ? Math.min(...weighted) : null,
    highest: weighted.length > 0 ? Math.max(...weighted) : null,
    mostDisputed: mostDisputed(scores),
  };
}

/** The criterion with the widest spread; `null` when everyone agreed on all of them. */
function mostDisputed(scores: PracticeScore[]): CriterionId | null {
  let widest: { id: CriterionId; spread: number } | null = null;
  for (const id of CRITERION_IDS) {
    const given = scores.flatMap((score) => score.scores[id] ?? []);
    const average = mean(given);
    if (average === null) continue;
    const spread = mean(given.map((value) => (value - average) ** 2)) ?? 0;
    if (spread > (widest?.spread ?? 0)) widest = { id, spread };
  }
  return widest?.id ?? null;
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
