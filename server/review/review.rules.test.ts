import { describe, expect, it } from "vitest";

import type { ReviewableApplication } from "@/types/review";

import {
  automaticScores,
  isResumeUnlocked,
  parseFlags,
  parseScores,
  toReviewView,
} from "./review.rules";

const application: ReviewableApplication = {
  id: "00000000-0000-4000-8000-000000000000",
  program: "Statistics",
  yearOfStudy: "Undergraduate",
  skills: ["programming"],
  hackathonExperience: ["none"],
  hackathonsAttended: "0",
  github: "https://github.com/example",
  linkedin: null,
  hasResume: true,
  answers: { project: "A", aiHallucination: "B", prompt: "C", cxcName: "D" },
};
const complete = { technical: 3, non_technical: 4, fit: 5, resume: 2 };

describe("automaticScores", () => {
  it("scores nothing when there is something to read", () => {
    expect(automaticScores(application)).toEqual({});
  });

  it("scores 1 only when every answer a criterion reads is blank", () => {
    const answers = { ...application.answers, project: " " };
    expect(automaticScores({ ...application, answers })).toEqual({});
    expect(
      automaticScores({ ...application, answers: { ...answers, aiHallucination: null } })
    ).toEqual({ technical: 1 });
  });

  it("scores a missing resume 1", () => {
    expect(automaticScores({ ...application, hasResume: false })).toEqual({ resume: 1 });
  });
});

describe("toReviewView", () => {
  it("keeps the resume and links back until both written criteria are scored", () => {
    expect(toReviewView(application, {}).resume).toBeNull();
    expect(toReviewView(application, { technical: 3, fit: 3 }).resume).toBeNull();
    expect(toReviewView(application, { technical: 3, non_technical: 3 }).resume).toEqual({
      hasResume: true,
      github: "https://github.com/example",
      linkedin: null,
      hackathonsAttended: "0",
    });
  });

  it("sends only the allowed fields, even if more are passed in", () => {
    const leaky = { ...application, firstName: "Ada", email: "a@example.com", resumeKey: "k" };
    expect(Object.keys(toReviewView(leaky, {})).sort()).toEqual([
      "answers",
      "applicationId",
      "automaticScores",
      "hackathonExperience",
      "program",
      "resume",
      "skills",
      "yearOfStudy",
    ]);
  });

  it("counts an automatic score as scored", () => {
    expect(isResumeUnlocked({ technical: 2 }, { non_technical: 1 })).toBe(true);
  });
});

describe("parseScores", () => {
  it("accepts a full set", () => {
    expect(parseScores(complete, {})).toEqual({ ok: true, value: complete });
  });

  it("puts automatic scores over what was sent", () => {
    expect(parseScores(complete, { resume: 1 })).toEqual({
      ok: true,
      value: { ...complete, resume: 1 },
    });
  });

  it.each([
    ["a missing criterion", { technical: 3 }],
    ["an unknown criterion", { ...complete, charm: 5 }],
    ["a score out of range", { ...complete, fit: 6 }],
    ["a fractional score", { ...complete, fit: 2.5 }],
    ["a score sent as text", { ...complete, fit: "3" }],
    ["no object", null],
  ])("refuses %s", (_case, input) => {
    expect(parseScores(input, {}).ok).toBe(false);
  });
});

describe("parseFlags", () => {
  it("reads no flags", () => {
    expect(parseFlags({ championNote: null, concern: null })).toEqual({
      ok: true,
      value: { championNote: null, concern: null },
    });
  });

  it("needs a reason to champion", () => {
    expect(parseFlags({ championNote: "  " }).ok).toBe(false);
    expect(parseFlags({ championNote: " Great " })).toMatchObject({
      value: { championNote: "Great" },
    });
  });

  it("needs a known kind and a note for a concern", () => {
    expect(parseFlags({ concern: { kind: "ai_written", note: "" } }).ok).toBe(false);
    expect(parseFlags({ concern: { kind: "vibes", note: "Hm" } }).ok).toBe(false);
    expect(parseFlags({ concern: { kind: "duplicate", note: "Same essay" } }).ok).toBe(true);
  });
});
