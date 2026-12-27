import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { practiceApplications } from "@/config/practice-applications";
import { AdmissionsService } from "@/server/admissions/admissions.service";
import { PracticeService } from "@/server/review/practice.service";
import { ReviewService } from "@/server/review/review.service";

import { addReview, APPLICATION_ID, migrate, seed, USERS } from "./database";

vi.mock("@/config/db", async () => ({ sql: (await import("./database")).testSql }));

/** The services as a real reviewer uses them, down to the database. */

beforeAll(migrate);
beforeEach(seed);

const SCORES = { technical: 4, non_technical: 3, fit: 5, resume: 4 };
const NO_FLAGS = { championNote: null, concern: null };

async function finishPractice(userId: string) {
  const practice = new PracticeService(userId);
  for (const { id } of practiceApplications) {
    expect(await practice.submit(id, SCORES)).toEqual({ ok: true });
  }
}

describe("a reviewer", () => {
  it("practises, then reviews an application from start to finish", async () => {
    const reviews = new ReviewService(USERS.reviewer.id);
    expect(await reviews.next()).toEqual({ ok: false, reason: "practice_needed" });

    await finishPractice(USERS.reviewer.id);
    expect(await reviews.next()).toEqual({ ok: true, applicationId: APPLICATION_ID });

    const session = await reviews.current();
    expect(session?.view.applicationId).toBe(APPLICATION_ID);

    const draft = await reviews.saveDraft(APPLICATION_ID, {
      technical: 4,
      non_technical: 3,
      fit: 5,
    });
    expect(draft).toMatchObject({ ok: true, resume: { hasResume: true } });

    expect(await reviews.submit(APPLICATION_ID, { scores: SCORES, flags: NO_FLAGS })).toEqual({
      ok: true,
    });
    const [mine] = await reviews.findMine();
    expect(mine).toMatchObject({ applicationId: APPLICATION_ID, scores: SCORES });

    const edited = { scores: { ...SCORES, fit: 2 }, flags: NO_FLAGS };
    expect(await reviews.edit(mine.id, edited)).toEqual({ ok: true });
    expect((await reviews.findMine())[0].scores.fit).toBe(2);
  });

  it("never sees who the applicant is", async () => {
    await finishPractice(USERS.reviewer.id);
    const reviews = new ReviewService(USERS.reviewer.id);
    await reviews.next();

    const seen = JSON.stringify(await reviews.current());
    for (const secret of ["Ada", "Waterloo", "resumes/", USERS.applicant.id, "+1519"]) {
      expect(seen).not.toContain(secret);
    }
  });

  it("can't edit someone else's review", async () => {
    await addReview({ reviewerId: USERS.otherReviewer.id });
    const [theirs] = await new ReviewService(USERS.otherReviewer.id).findMine();
    expect(
      await new ReviewService(USERS.reviewer.id).edit(theirs.id, {
        scores: SCORES,
        flags: NO_FLAGS,
      })
    ).toEqual({ ok: false, reason: "not_found" });
  });
});

describe("staff", () => {
  it("see every reviewer in the practice results, started or not", async () => {
    await finishPractice(USERS.reviewer.id);
    const { reviewers, total } = await new PracticeService(USERS.organizer.id).results();
    const done = Object.fromEntries(reviewers.map(({ name, done }) => [name, done]));
    expect(done).toEqual({
      [USERS.reviewer.name]: total,
      [USERS.otherReviewer.name]: 0,
      [USERS.organizer.name]: 0,
      [USERS.superadmin.name]: 0,
    });
  });

  it("can clear a Concern as a superadmin, which unblocks the applicant", async () => {
    await addReview({ reviewerId: USERS.reviewer.id });
    await addReview({ reviewerId: USERS.otherReviewer.id, concern: "Copied" });

    const reviews = new ReviewService(USERS.superadmin.id);
    const ranking = async () =>
      (await new AdmissionsService(USERS.organizer.id).getRanking("adjusted", 1)).applicants;
    expect(await ranking()).toMatchObject([{ concernOpen: true }]);

    const [concern] = await reviews.listConcerns();
    expect(concern).toMatchObject({ applicationId: APPLICATION_ID, open: true });
    expect(await reviews.revealApplicant(APPLICATION_ID)).toMatchObject({
      name: "Ada Applicant",
    });

    const settled = { outcome: "cleared", note: "Checked", seenAt: concern.latestConcernAt };
    expect(await reviews.resolveConcern(APPLICATION_ID, settled)).toEqual({ ok: true });
    expect(await ranking()).toMatchObject([{ concernOpen: false }]);
  });
});
