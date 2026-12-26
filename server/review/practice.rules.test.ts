import { describe, expect, it } from "vitest";

import type { CriterionScores } from "@/types/review";

import { applicationPractice, reviewerPractice, type PracticeScore } from "./practice.rules";

function score(
  reviewerId: string,
  practiceId: string,
  weighted: number,
  scores: Partial<CriterionScores> = {}
): PracticeScore {
  return { reviewerId, practiceId, weighted, scores };
}

describe("reviewerPractice", () => {
  const all = [
    score("ana", "one", 2),
    score("ana", "two", 4),
    score("ben", "one", 3),
    score("ben", "two", 3),
    score("cal", "one", 5),
  ];

  it("compares each application with the others' average", () => {
    // Ana: 2 against (3 + 5) / 2, and 4 against 3.
    expect(reviewerPractice("ana", all)).toEqual({
      done: 2,
      average: 3,
      difference: -0.5,
      gap: 1.5,
    });
  });

  it("leaves out applications nobody else has scored", () => {
    const result = reviewerPractice("ana", [...all, score("ana", "three", 1)]);
    expect(result).toMatchObject({ done: 3, difference: -0.5, gap: 1.5 });
  });

  it("has nothing to compare for a lone or absent reviewer", () => {
    expect(reviewerPractice("ana", [score("ana", "one", 2)])).toEqual({
      done: 1,
      average: 2,
      difference: null,
      gap: null,
    });
    expect(reviewerPractice("dee", all)).toEqual({
      done: 0,
      average: null,
      difference: null,
      gap: null,
    });
  });
});

describe("applicationPractice", () => {
  it("finds the range and the criterion people disagreed on most", () => {
    const result = applicationPractice([
      score("ana", "one", 2, { technical: 3, non_technical: 1, fit: 3, resume: 2 }),
      score("ben", "one", 4, { technical: 4, non_technical: 5, fit: 3, resume: 2 }),
    ]);
    expect(result).toEqual({
      reviews: 2,
      average: 3,
      lowest: 2,
      highest: 4,
      mostDisputed: "non_technical",
    });
  });

  it("names no criterion when everyone agreed", () => {
    const scores = { technical: 3, non_technical: 3, fit: 3, resume: 3 } as const;
    const result = applicationPractice([
      score("ana", "one", 3, scores),
      score("ben", "one", 3, scores),
    ]);
    expect(result.mostDisputed).toBeNull();
  });

  it("is empty without scores", () => {
    expect(applicationPractice([])).toEqual({
      reviews: 0,
      average: null,
      lowest: null,
      highest: null,
      mostDisputed: null,
    });
  });
});
