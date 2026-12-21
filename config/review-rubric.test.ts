import { describe, expect, it } from "vitest";

import { CRITERION_IDS, SCORES, type CriterionScores, type ReviewRubric } from "@/types/review";

import { reviewRubric, weightedScore } from "./review-rubric";

const rubric: ReviewRubric = reviewRubric;

function allScored(score: (typeof SCORES)[number]): CriterionScores {
  return { technical: score, non_technical: score, resume: score, fit: score };
}

describe("reviewRubric", () => {
  it("has weights that sum to 1", () => {
    const total = rubric.criteria.reduce((sum, { weight }) => sum + weight, 0);
    expect(total).toBeCloseTo(1, 10);
    expect(rubric.criteria.every(({ weight }) => weight > 0)).toBe(true);
  });

  it("has each criterion exactly once", () => {
    const ids = rubric.criteria.map(({ id }) => id);
    expect([...ids].sort()).toEqual([...CRITERION_IDS].sort());
  });

  it("describes levels 1, 3 and 5 of every criterion", () => {
    for (const { levels } of rubric.criteria) {
      for (const level of [1, 3, 5] as const) expect(levels[level].trim()).not.toBe("");
    }
  });

  it("reads each field under one criterion only", () => {
    const fields = rubric.criteria.flatMap(({ reads }) => reads);
    expect(new Set(fields).size).toBe(fields.length);
  });
});

describe("weightedScore", () => {
  it("keeps the 1-5 scale", () => {
    for (const score of SCORES) expect(weightedScore(allScored(score))).toBe(score);
  });

  it("weighs each criterion", () => {
    const criteria = rubric.criteria.map((criterion) => ({
      ...criterion,
      weight: criterion.id === "technical" ? 0.7 : 0.1,
    }));
    expect(weightedScore({ ...allScored(1), technical: 5 }, { criteria })).toBe(3.8);
  });

  it("rounds to the three decimals the database stores", () => {
    const criteria = rubric.criteria.map((criterion) => ({ ...criterion, weight: 1 / 3 }));
    expect(weightedScore({ ...allScored(1), fit: 2 }, { criteria })).toBe(1.667);
  });
});
