import { describe, expect, it } from "vitest";

import type { ReviewerMetrics } from "@/types/review";

import { estimateFinish, reviewerHighlights } from "./review-stats.rules";

const TEAM_AVERAGE = 3;
const typical: ReviewerMetrics = {
  reviews: 40,
  average: 3.1,
  criterionAverages: {},
  spread: 0.7,
  peerGap: 0.6,
  thirdReviewShare: 0.1,
  medianSeconds: 180,
  champions: 2,
  concerns: 1,
  recusals: 0,
};

describe("reviewerHighlights", () => {
  it("leaves a typical reviewer alone", () => {
    expect(reviewerHighlights(typical, TEAM_AVERAGE)).toEqual([]);
  });

  it.each([
    ["scores_low", { average: 2.4 }],
    ["scores_high", { average: 3.6 }],
    ["same_scores", { spread: 0.39 }],
    ["disagrees", { peerGap: 1.1 }],
    ["fast", { medianSeconds: 44 }],
    ["many_champions", { champions: 5 }],
  ] as const)("highlights %s", (highlight, change) => {
    expect(reviewerHighlights({ ...typical, ...change }, TEAM_AVERAGE)).toEqual([highlight]);
  });

  it("doesn't highlight a value right at a limit", () => {
    const atLimits = {
      ...typical,
      average: 2.5,
      spread: 0.4,
      peerGap: 1,
      medianSeconds: 45,
      champions: 4,
    };
    expect(reviewerHighlights(atLimits, TEAM_AVERAGE)).toEqual([]);
  });

  it("waits for enough reviews", () => {
    const extreme = { ...typical, average: 1, spread: 0, medianSeconds: 5 };
    expect(reviewerHighlights({ ...extreme, reviews: 19 }, TEAM_AVERAGE)).toEqual([]);
    expect(reviewerHighlights({ ...extreme, reviews: 20 }, TEAM_AVERAGE)).toHaveLength(3);
  });

  it("handles a reviewer nobody else has overlapped with", () => {
    expect(reviewerHighlights({ ...typical, peerGap: null }, TEAM_AVERAGE)).toEqual([]);
  });
});

describe("estimateFinish", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000);

  it("uses the last 24 hours once review has run longer", () => {
    const pace = { reviewsLeft: 48, lastDay: 24, firstReviewAt: hoursAgo(100) };
    expect(estimateFinish(pace, now)).toEqual(new Date("2027-01-12T12:00:00Z"));
  });

  it("uses the time since the first review before that", () => {
    const pace = { reviewsLeft: 10, lastDay: 20, firstReviewAt: hoursAgo(4) };
    expect(estimateFinish(pace, now)).toEqual(new Date("2027-01-10T14:00:00Z"));
  });

  it("doesn't extrapolate from less than an hour", () => {
    const pace = { reviewsLeft: 5, lastDay: 5, firstReviewAt: hoursAgo(0.1) };
    expect(estimateFinish(pace, now)).toEqual(new Date("2027-01-10T13:00:00Z"));
  });

  it("has no answer when nothing is left or nobody is reviewing", () => {
    const firstReviewAt = hoursAgo(50);
    expect(estimateFinish({ reviewsLeft: 0, lastDay: 9, firstReviewAt }, now)).toBeNull();
    expect(estimateFinish({ reviewsLeft: 9, lastDay: 0, firstReviewAt }, now)).toBeNull();
    expect(estimateFinish({ reviewsLeft: 9, lastDay: 0, firstReviewAt: null }, now)).toBeNull();
  });
});
