import { describe, expect, it } from "vitest";

import { ANSWER_CHARACTER_LIMITS, countCharacters } from "@/types/application";

import { practiceApplications } from "./practice-applications";

describe("practiceApplications", () => {
  it("has 8 applications with unique, URL-safe ids", () => {
    const ids = practiceApplications.map(({ id }) => id);
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(8);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it("stays within the limits real applicants have", () => {
    for (const { answers } of practiceApplications) {
      for (const [key, limit] of Object.entries(ANSWER_CHARACTER_LIMITS)) {
        const answer = answers[key as keyof typeof answers] ?? "";
        expect(countCharacters(answer)).toBeLessThanOrEqual(limit);
      }
    }
  });
});
