import "server-only";

import { practiceApplications } from "@/config/practice-applications";
import { reviewRubric, weightedScore } from "@/config/review-rubric";
import { DELETED_ACCOUNT, MAX_CONCERN_NOTE } from "@/lib/constants/review";
import { isUuid } from "@/lib/utils/validation";
import { applicationService } from "@/server/applications/applications.service";
import { peopleService } from "@/server/people/people.service";
import {
  CONCERN_OUTCOMES,
  type ApplicantIdentity,
  type ClaimResult,
  type ConcernCase,
  type ConcernKind,
  type ConcernOutcome,
  type EditReviewResult,
  type MyReview,
  type QueueStatus,
  type ResolveConcernResult,
  type ResumeLinkResult,
  type ReviewFlags,
  type ReviewRubric,
  type ReviewSession,
  type ReviewView,
  type ReviewWithReviewer,
  type SaveDraftResult,
  type SubmitReviewResult,
} from "@/types/review";

import { ReviewRepository, type ReviewRow } from "./review.repository";
import {
  automaticScores,
  isResumeUnlocked,
  parseFlags,
  parseNote,
  parsePartialScores,
  parseScores,
  readScores,
  toReviewView,
} from "./review.rules";

const rubric: ReviewRubric = reviewRubric;
const RULES = { target: rubric.targetReviews, gap: rubric.thirdReviewGap };

/**
 * Reviewing applications. Reviewers only ever get a {@link ReviewView}, which has no
 * identifying fields, so the blinding holds whatever the UI does.
 */
export class ReviewService {
  private readonly repository: ReviewRepository;

  constructor(private readonly userId: string) {
    this.repository = new ReviewRepository(userId);
  }

  /**
   * Holds the next application for the caller; `applicationId` is `null` when nothing is left
   * for them. Refused until they've finished the practice round, while it is required.
   */
  async next(): Promise<ClaimResult> {
    const { required, round } = rubric.practice;
    const { applicationId, practiceNeeded } = await this.repository.claimNext(
      RULES,
      rubric.leaseMinutes,
      { round, ids: required ? practiceApplications.map(({ id }) => id) : [] }
    );
    if (practiceNeeded) return { ok: false, reason: "practice_needed" };
    return { ok: true, applicationId };
  }

  async queueStatus(): Promise<QueueStatus> {
    const row = await this.repository.queueStatus(RULES);
    if (!row) throw new Error("review_queue_status returned no row");
    return row;
  }

  /** The application the caller is holding, or `null`. */
  async current(): Promise<ReviewSession | null> {
    const lease = await this.repository.findLease();
    if (!lease) return null;

    const application = await this.findApplication(lease.applicationId);
    if (!application) return null;

    const draftScores = readScores(lease.draftScores);
    return {
      view: toReviewView(application, draftScores),
      expiresAt: lease.expiresAt.toISOString(),
      draftScores,
    };
  }

  /** Saves scores before submitting, and returns the resume section once it unlocks. */
  async saveDraft(applicationId: string, input: unknown): Promise<SaveDraftResult> {
    const parsed = parsePartialScores(input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };

    const application = await this.findApplication(applicationId);
    if (!application || !(await this.repository.saveDraft(applicationId, parsed.value))) {
      return { ok: false, reason: "lease_lost" };
    }
    return { ok: true, resume: toReviewView(application, parsed.value).resume };
  }

  /** A short-lived resume link, refused until the written answers are scored. */
  async resumeLink(applicationId: string): Promise<ResumeLinkResult> {
    const application = await this.findApplication(applicationId);
    if (!application) return { ok: false, reason: "not_found" };

    const lease = await this.repository.findLease(applicationId);
    const unlocked = lease
      ? isResumeUnlocked(readScores(lease.draftScores), automaticScores(application))
      : (await this.findMine()).some((review) => review.applicationId === applicationId);
    if (!unlocked) return { ok: false, reason: "locked" };

    const url = await applicationService.getReviewResumeUrl(this.userId, applicationId);
    return url ? { ok: true, url } : { ok: false, reason: "not_found" };
  }

  async submit(
    applicationId: string,
    input: { scores: unknown; flags: unknown }
  ): Promise<SubmitReviewResult> {
    const application = await this.findApplication(applicationId);
    if (!application) return { ok: false, reason: "lease_lost" };

    const scores = parseScores(input.scores, automaticScores(application));
    if (!scores.ok) return { ok: false, reason: "invalid_input", message: scores.message };
    const flags = parseFlags(input.flags);
    if (!flags.ok) return { ok: false, reason: "invalid_input", message: flags.message };

    const status = await this.repository.submit(
      applicationId,
      {
        rubricVersion: rubric.version,
        scores: scores.value,
        weighted: weightedScore(scores.value),
        flags: flags.value,
      },
      RULES
    );
    if (status === "submitted") return { ok: true };
    return {
      ok: false,
      reason: status === "already_reviewed" ? "already_reviewed" : "lease_lost",
    };
  }

  /** "I know this person": gives it back for good. False when the caller doesn't hold it. */
  async recuse(applicationId: string): Promise<boolean> {
    if (!rubric.flags.recuse || !isUuid(applicationId)) return false;
    return this.repository.recuse(applicationId);
  }

  /** The caller's own reviews, newest first. */
  async findMine(): Promise<MyReview[]> {
    return (await this.repository.findMine()).map(toMyReview);
  }

  /** One of the caller's own reviews with its application, for editing. */
  async findMineForEdit(
    reviewId: string
  ): Promise<{ review: MyReview; view: ReviewView } | null> {
    if (!rubric.editsAllowed) return null;
    const review = (await this.findMine()).find(({ id }) => id === reviewId);
    const application = review && (await this.findApplication(review.applicationId));
    if (!review || !application) return null;
    return { review, view: toReviewView(application, review.scores) };
  }

  async edit(
    reviewId: string,
    input: { scores: unknown; flags: unknown }
  ): Promise<EditReviewResult> {
    if (!rubric.editsAllowed) return { ok: false, reason: "edits_closed" };

    const review = (await this.findMine()).find(({ id }) => id === reviewId);
    const application = review && (await this.findApplication(review.applicationId));
    if (!application) return { ok: false, reason: "not_found" };

    const scores = parseScores(input.scores, automaticScores(application));
    if (!scores.ok) return { ok: false, reason: "invalid_input", message: scores.message };
    const flags = parseFlags(input.flags);
    if (!flags.ok) return { ok: false, reason: "invalid_input", message: flags.message };

    const updated = await this.repository.update(reviewId, {
      rubricVersion: rubric.version,
      scores: scores.value,
      weighted: weightedScore(scores.value),
      flags: flags.value,
    });
    return updated ? { ok: true } : { ok: false, reason: "not_found" };
  }

  /** Superadmin: every application with a Concern, open ones first. */
  async listConcerns(): Promise<ConcernCase[]> {
    const concerns = await this.repository.findConcerns();
    if (concerns.length === 0) return [];

    const ids = concerns.map(({ applicationId }) => applicationId);
    const [applications, reviews] = await Promise.all([
      applicationService.getForReview(this.userId, ids),
      this.repository.findForApplications(ids),
    ]);
    const names = await peopleService.namesFor(this.userId, [
      ...reviews.map(({ reviewerId }) => reviewerId),
      ...concerns.flatMap(({ resolvedBy }) => resolvedBy ?? []),
    ]);
    const nameOf = (id: string) => names.get(id)?.name ?? DELETED_ACCOUNT;

    return concerns
      .flatMap((concern): ConcernCase[] => {
        const application = applications.get(concern.applicationId);
        if (!application) return [];

        const { outcome, note, resolvedBy, resolvedAt, latestConcernAt } = concern;
        const resolution =
          outcome && note && resolvedBy && resolvedAt
            ? {
                outcome: outcome as ConcernOutcome,
                note,
                resolvedByName: nameOf(resolvedBy),
                resolvedAt: resolvedAt.toISOString(),
              }
            : null;
        return [
          {
            applicationId: concern.applicationId,
            open: concern.open,
            latestConcernAt: latestConcernAt.toISOString(),
            answers: application.answers,
            reviews: reviews
              .filter(({ applicationId }) => applicationId === concern.applicationId)
              .map((row) => toReviewWithReviewer(row, nameOf(row.reviewerId))),
            resolution,
          },
        ];
      })
      .sort((a, b) => Number(b.open) - Number(a.open));
  }

  /** Superadmin: clears or disqualifies, covering the Concerns raised up to `seenAt`. */
  async resolveConcern(
    applicationId: string,
    input: { outcome: unknown; note: unknown; seenAt: unknown }
  ): Promise<ResolveConcernResult> {
    const outcome = CONCERN_OUTCOMES.find((candidate) => candidate === input.outcome);
    const note = parseNote(input.note, MAX_CONCERN_NOTE);
    const seenAt = new Date(typeof input.seenAt === "string" ? input.seenAt : NaN);
    if (!outcome || Number.isNaN(seenAt.getTime()) || !isUuid(applicationId)) {
      return { ok: false, reason: "invalid_input", message: "Choose clear or disqualify." };
    }
    if (note === null) {
      return {
        ok: false,
        reason: "invalid_input",
        message: `Add a note of up to ${MAX_CONCERN_NOTE} characters.`,
      };
    }

    const resolved = await this.repository.resolveConcern(applicationId, outcome, note, seenAt);
    return resolved ? { ok: true } : { ok: false, reason: "out_of_date" };
  }

  /** Superadmin: who sent an application that has a Concern. `null` for any other. */
  async revealApplicant(applicationId: string): Promise<ApplicantIdentity | null> {
    if (!isUuid(applicationId)) return null;
    const concerns = await this.repository.findConcerns();
    if (!concerns.some((concern) => concern.applicationId === applicationId)) return null;

    const applicant = (
      await applicationService.getApplicantNames(this.userId, [applicationId])
    ).get(applicationId);
    if (!applicant) return null;
    const names = await peopleService.namesFor(this.userId, [applicant.userId]);
    return {
      name: applicant.name,
      email: names.get(applicant.userId)?.email ?? null,
      university: applicant.university,
    };
  }

  /** Organizer: every review of one application, oldest first. */
  async listReviews(applicationId: string): Promise<ReviewWithReviewer[]> {
    const reviews = await this.repository.findForApplications([applicationId]);
    const names = await peopleService.namesFor(
      this.userId,
      reviews.map(({ reviewerId }) => reviewerId)
    );
    return reviews.map((row) =>
      toReviewWithReviewer(row, names.get(row.reviewerId)?.name ?? DELETED_ACCOUNT)
    );
  }

  private async findApplication(id: string) {
    if (!isUuid(id)) return undefined;
    return (await applicationService.getForReview(this.userId, [id])).get(id);
  }
}

function toFlags(row: ReviewRow): ReviewFlags {
  return {
    championNote: row.championNote,
    concern:
      row.concernKind && row.concernNote
        ? { kind: row.concernKind as ConcernKind, note: row.concernNote }
        : null,
  };
}

function toReviewWithReviewer(row: ReviewRow, reviewerName: string): ReviewWithReviewer {
  return {
    id: row.id,
    reviewerName,
    scores: readScores(row.scores),
    weighted: Number(row.weighted),
    ...toFlags(row),
  };
}

function toMyReview(row: ReviewRow): MyReview {
  return {
    id: row.id,
    applicationId: row.applicationId,
    scores: readScores(row.scores),
    weighted: Number(row.weighted),
    submittedAt: row.submittedAt.toISOString(),
    ...toFlags(row),
  };
}
