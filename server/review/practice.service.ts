import "server-only";

import { practiceApplications } from "@/config/practice-applications";
import { reviewRubric, weightedScore } from "@/config/review-rubric";
import { DELETED_ACCOUNT } from "@/lib/constants/review";
import { peopleService } from "@/server/people/people.service";
import type {
  PracticeApplication,
  PracticeComparison,
  PracticeProgress,
  PracticeResults,
  PracticeSession,
  ReviewableApplication,
  ReviewRubric,
  SubmitPracticeResult,
} from "@/types/review";

import { PracticeRepository } from "./practice.repository";
import { applicationPractice, reviewerPractice } from "./practice.rules";
import {
  automaticScores,
  parseScores,
  readScores,
  toReviewView,
  WRITTEN_CRITERIA,
} from "./review.rules";

const rubric: ReviewRubric = reviewRubric;
const PRACTICE_IDS = practiceApplications.map(({ id }) => id);

/**
 * The practice round: everyone scores the same made-up applications, so differences come
 * from the reviewers. Practice scores never count toward a real application.
 */
export class PracticeService {
  private readonly repository: PracticeRepository;

  constructor(private readonly userId: string) {
    this.repository = new PracticeRepository(userId, rubric.practice.round);
  }

  async progress(): Promise<PracticeProgress> {
    const done = (await this.remaining()).done;
    const total = practiceApplications.length;
    return { done, total, blocksReviewing: rubric.practice.required && done < total };
  }

  /** The caller's next practice application, or `null` once they've scored them all. */
  async next(): Promise<PracticeSession | null> {
    const { application, done } = await this.remaining();
    if (!application) return null;

    const reviewable = toReviewable(application);
    const { github, linkedin, hackathonsAttended } = application;
    return {
      view: {
        ...toReviewView(reviewable, {}),
        resume: {
          hasResume: reviewable.hasResume,
          github,
          linkedin,
          hackathonsAttended,
        },
      },
      resumeText: application.resume,
      writtenCriteria: WRITTEN_CRITERIA,
      position: done + 1,
    };
  }

  /** Scores one practice application. It can't be changed afterwards. */
  async submit(practiceId: string, input: unknown): Promise<SubmitPracticeResult> {
    const application = practiceApplications.find(({ id }) => id === practiceId);
    if (!application) return { ok: false, reason: "not_found" };

    const scores = parseScores(input, automaticScores(toReviewable(application)));
    if (!scores.ok) return { ok: false, reason: "invalid_input", message: scores.message };

    const saved = await this.repository.insert({
      practiceId,
      rubricVersion: rubric.version,
      scores: scores.value,
      weighted: weightedScore(scores.value),
    });
    return saved ? { ok: true } : { ok: false, reason: "already_scored" };
  }

  /** The caller's scores beside the others' average. Empty until they've finished. */
  async compareMine(): Promise<PracticeComparison[]> {
    const rows = await this.repository.compareMine(PRACTICE_IDS);
    return practiceApplications.flatMap(({ id, label }) => {
      const row = rows.find(({ practiceId }) => practiceId === id);
      if (!row) return [];
      const difference = row.othersAverage === null ? null : row.mine - row.othersAverage;
      return [
        {
          ...row,
          label,
          difference,
          farApart: difference !== null && Math.abs(difference) >= rubric.thirdReviewGap,
        },
      ];
    });
  }

  /** Organizer: everyone's practice, including people who haven't started. */
  async results(): Promise<PracticeResults> {
    const [rows, reviewers] = await Promise.all([
      this.repository.findAll(PRACTICE_IDS),
      peopleService.reviewers(this.userId),
    ]);
    const scores = rows.map((row) => ({ ...row, scores: readScores(row.scores) }));

    const names = new Map(reviewers.map(({ userId, name }) => [userId, name]));
    const others = await peopleService.namesFor(
      this.userId,
      rows.map(({ reviewerId }) => reviewerId).filter((id) => !names.has(id))
    );
    for (const { reviewerId } of rows) {
      if (names.has(reviewerId)) continue;
      names.set(reviewerId, others.get(reviewerId)?.name ?? DELETED_ACCOUNT);
    }

    return {
      total: practiceApplications.length,
      reviewers: [...names]
        .map(([reviewerId, name]) => ({
          reviewerId,
          name,
          ...reviewerPractice(reviewerId, scores),
        }))
        .sort((a, b) => b.done - a.done || a.name.localeCompare(b.name)),
      applications: practiceApplications.map(({ id, label }) => ({
        practiceId: id,
        label,
        ...applicationPractice(scores.filter(({ practiceId }) => practiceId === id)),
      })),
    };
  }

  /** Everyone goes through the applications in the same order. */
  private async remaining(): Promise<{
    application: PracticeApplication | undefined;
    done: number;
  }> {
    const mine = await this.repository.findMyIds();
    const left = practiceApplications.filter(({ id }) => !mine.includes(id));
    return { application: left[0], done: practiceApplications.length - left.length };
  }
}

function toReviewable(application: PracticeApplication): ReviewableApplication {
  return { ...application, hasResume: application.resume !== null };
}
