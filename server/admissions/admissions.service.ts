import "server-only";

import { reviewRubric } from "@/config/review-rubric";
import { DELETED_ACCOUNT } from "@/lib/constants/review";
import { toCsv } from "@/lib/utils/csv";
import { toDateInput } from "@/lib/utils/date";
import { isUuid } from "@/lib/utils/validation";
import { applicationService } from "@/server/applications/applications.service";
import { peopleService } from "@/server/people/people.service";
import { ReviewService } from "@/server/review/review.service";
import type {
  ApplicationDetail,
  CreateRoundResult,
  OfferRound,
  OfferRoundDetail,
  OfferRoundSummary,
  Ranking,
  RankingExport,
  ScoreMode,
  SetOverrideResult,
  UpdateRoundResult,
} from "@/types/admissions";

import { AdmissionsRepository, type RoundRow } from "./admissions.repository";
import {
  overrideStatus,
  parseOverride,
  parseRoundSettings,
  rankingCsvRows,
} from "./admissions.rules";

const PAGE_SIZE = 100;

/**
 * Turning scores into offers. Organizers read; superadmins set up rounds, which the database
 * enforces. Rounds stay drafts: nothing here decides or sends anything.
 */
export class AdmissionsService {
  private readonly repository: AdmissionsRepository;

  constructor(private readonly userId: string) {
    this.repository = new AdmissionsRepository(userId, {
      target: reviewRubric.targetReviews,
      gap: reviewRubric.thirdReviewGap,
      minReviews: reviewRubric.minReviewsForAdjustment,
    });
  }

  /** Every fully reviewed application, best first, a page at a time. */
  async getRanking(scoreMode: ScoreMode, page: number): Promise<Ranking> {
    const { rows, counts } = await this.repository.findRanking(scoreMode, {
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
    return {
      applicants: await this.withNames(rows),
      scoreMode,
      ...counts,
      page,
      pages: Math.max(1, Math.ceil(counts.total / PAGE_SIZE)),
    };
  }

  /**
   * The whole ranking as a CSV, with emails and the draft round. Superadmins only, which the
   * route enforces: organizers can read the same rows on the page, but not take them away.
   */
  async exportRanking(scoreMode: ScoreMode): Promise<RankingExport> {
    const [rows, draft] = await Promise.all([
      this.repository.findAllRanked(scoreMode),
      this.repository.findDraftPlaces(),
    ]);
    const applicants = await applicationService.getApplicantNames(
      this.userId,
      rows.map(({ applicationId }) => applicationId)
    );
    const people = await peopleService.namesFor(
      this.userId,
      [...applicants.values()].map(({ userId }) => userId)
    );

    const exported = rows.map((row) => {
      const applicant = applicants.get(row.applicationId);
      return {
        ...row,
        name: applicant?.name || null,
        email: (applicant && people.get(applicant.userId)?.email) ?? null,
        university: applicant?.university ?? null,
        draftRound: draft?.places.get(row.applicationId) ?? null,
      };
    });
    return {
      filename: `cxc-ranking-${scoreMode}-${toDateInput(new Date())}.csv`,
      csv: toCsv(rankingCsvRows(exported, draft?.number ?? null)),
    };
  }

  async listRounds(): Promise<OfferRoundSummary[]> {
    const rounds = await this.repository.findOfferRounds();
    return rounds.map((row) => ({ ...toOfferRound(row), picked: row.picked }));
  }

  async getRound(id: string): Promise<OfferRoundDetail | null> {
    if (!isUuid(id)) return null;
    const found = await this.repository.findOfferRound(id);
    if (!found) return null;

    const { round, overrides, counts } = found;
    const [applicants, overridden, staff] = await Promise.all([
      this.withNames(found.applicants),
      this.withNames(overrides),
      peopleService.namesFor(this.userId, [
        round.updatedBy,
        ...overrides.map(({ createdBy }) => createdBy),
      ]),
    ]);
    const staffName = (id: string) => staff.get(id)?.name ?? DELETED_ACCOUNT;
    const picked = new Set(
      applicants.filter((row) => row.picked).map(({ applicationId }) => applicationId)
    );

    return {
      ...toOfferRound(round),
      updatedByName: staffName(round.updatedBy),
      stillInReview: counts.stillInReview,
      applicants,
      overrides: overridden.map((row) => ({
        applicationId: row.applicationId,
        name: row.name,
        action: row.action,
        reason: row.reason,
        status: overrideStatus({ ...row, picked: picked.has(row.applicationId) }),
        createdByName: staffName(row.createdBy),
        createdAt: row.createdAt.toISOString(),
      })),
    };
  }

  /**
   * One ranked application's answers and reviews. `null` while it's still being reviewed, so
   * nobody reads other people's scores before giving their own.
   */
  async getApplication(id: string): Promise<ApplicationDetail | null> {
    if (!isUuid(id) || !(await this.repository.isRanked(id))) return null;
    const [answers, reviews] = await Promise.all([
      applicationService.getAnswers(this.userId, id),
      new ReviewService(this.userId).listReviews(id),
    ]);
    return answers && { answers, reviews };
  }

  async createRound(input: unknown): Promise<CreateRoundResult> {
    const parsed = parseRoundSettings(input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };

    const id = await this.repository.createOfferRound(parsed.value);
    return id ? { ok: true, id } : { ok: false, reason: "draft_exists" };
  }

  async updateRound(id: string, input: unknown): Promise<UpdateRoundResult> {
    const parsed = parseRoundSettings(input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };

    const updated = isUuid(id) && (await this.repository.updateRound(id, parsed.value));
    return updated ? { ok: true } : { ok: false, reason: "not_found" };
  }

  /** False when there's no such draft. */
  async deleteRound(id: string): Promise<boolean> {
    return isUuid(id) && this.repository.deleteRound(id);
  }

  async setOverride(
    roundId: string,
    applicationId: string,
    input: unknown
  ): Promise<SetOverrideResult> {
    const parsed = parseOverride(input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };

    const saved =
      isUuid(roundId) &&
      isUuid(applicationId) &&
      (await this.repository.setOverride(roundId, applicationId, parsed.value));
    return saved ? { ok: true } : { ok: false, reason: "not_eligible" };
  }

  async removeOverride(roundId: string, applicationId: string): Promise<void> {
    if (!isUuid(roundId) || !isUuid(applicationId)) return;
    await this.repository.removeOverride(roundId, applicationId);
  }

  private async withNames<T extends { applicationId: string }>(
    rows: T[]
  ): Promise<(T & { name: string; university: string | null })[]> {
    const applicants = await applicationService.getApplicantNames(
      this.userId,
      rows.map(({ applicationId }) => applicationId)
    );
    return rows.map((row) => {
      const applicant = applicants.get(row.applicationId);
      return {
        ...row,
        name: applicant?.name || "No name",
        university: applicant?.university ?? null,
      };
    });
  }
}

function toOfferRound(row: RoundRow): OfferRound {
  return {
    id: row.id,
    number: row.number,
    size: row.size,
    rsvpBy: row.rsvpBy?.toISOString() ?? null,
    scoreMode: row.scoreMode,
    updatedAt: row.updatedAt.toISOString(),
  };
}
