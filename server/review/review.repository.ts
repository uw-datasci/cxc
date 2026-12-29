import "server-only";

import { BaseRepository } from "@/server/shared/base.repository";
import type { ReviewFlags } from "@/types/review";

interface LeaseRow {
  applicationId: string;
  expiresAt: Date;
  draftScores: unknown;
}

interface ClaimRow {
  applicationId: string | null;
  practiceNeeded: boolean;
}

interface QueueStatusRow {
  submitted: number;
  complete: number;
  needsThird: number;
  available: number;
  mine: number;
}

export interface ReviewRow {
  id: string;
  applicationId: string;
  reviewerId: string;
  scores: unknown;
  weighted: string;
  championNote: string | null;
  concernKind: string | null;
  concernNote: string | null;
  submittedAt: Date;
}

interface ConcernRow {
  applicationId: string;
  latestConcernAt: Date;
  open: boolean;
  outcome: string | null;
  note: string | null;
  resolvedBy: string | null;
  resolvedAt: Date | null;
}

export interface ReviewRules {
  target: number;
  gap: number;
}

export interface ReviewWrite {
  rubricVersion: string;
  scores: Record<string, number>;
  weighted: number;
  flags: ReviewFlags;
}

/**
 * Data access for reviewing. Internal to this folder. Writes go through the `review_*`
 * SECURITY DEFINER functions; RLS limits reads to the reviewer's own rows, or all of them
 * for organizers.
 */
export class ReviewRepository extends BaseRepository {
  constructor(userId: string) {
    super(userId);
  }

  /** Practice in `practice.ids` must be finished first; an empty list skips the check. */
  async claimNext(
    { target, gap }: ReviewRules,
    leaseMinutes: number,
    practice: { round: number; ids: string[] }
  ): Promise<ClaimRow> {
    const row = await this.queryOne<ClaimRow>(
      (txn) => txn`
        select application_id as "applicationId", practice_needed as "practiceNeeded"
        from review_claim_next(
          ${target}, ${gap}, ${leaseMinutes}, ${practice.round}, ${practice.ids}::text[]
        )`
    );
    return row ?? { applicationId: null, practiceNeeded: false };
  }

  async queueStatus({ target, gap }: ReviewRules): Promise<QueueStatusRow | null> {
    return this.queryOne<QueueStatusRow>(
      (txn) => txn`
        select submitted, complete, needs_third as "needsThird", available, mine
        from review_queue_status(${target}, ${gap})`
    );
  }

  /** The bound user's hold on an application, expired or not; without an id, their live one. */
  async findLease(applicationId?: string): Promise<LeaseRow | null> {
    return this.queryOne<LeaseRow>(
      (txn) => txn`
        select
          application_id as "applicationId",
          expires_at     as "expiresAt",
          draft_scores   as "draftScores"
        from review_assignment
        where reviewer_id = ${this.userId}::uuid
          and ${
            applicationId
              ? txn`application_id = ${applicationId}::uuid`
              : txn`expires_at > now()`
          }
        limit 1`
    );
  }

  async saveDraft(applicationId: string, scores: Record<string, number>): Promise<boolean> {
    const row = await this.queryOne<{ saved: boolean }>(
      (txn) => txn`
        select review_save_draft(${applicationId}::uuid, ${JSON.stringify(scores)}::jsonb)
          as saved`
    );
    return row?.saved ?? false;
  }

  /** `'submitted'`, `'already_reviewed'` or `'lease_lost'`. */
  async submit(
    applicationId: string,
    { rubricVersion, scores, weighted, flags }: ReviewWrite,
    { target, gap }: ReviewRules
  ): Promise<string> {
    const row = await this.queryOne<{ status: string }>(
      (txn) => txn`
        select review_submit(
          ${applicationId}::uuid, ${rubricVersion}, ${JSON.stringify(scores)}::jsonb,
          ${weighted}, ${flags.championNote}, ${flags.concern?.kind ?? null},
          ${flags.concern?.note ?? null}, ${target}, ${gap}
        ) as status`
    );
    return row?.status ?? "lease_lost";
  }

  async update(
    reviewId: string,
    { rubricVersion, scores, weighted, flags }: ReviewWrite
  ): Promise<boolean> {
    const row = await this.queryOne<{ updated: boolean }>(
      (txn) => txn`
        select review_update(
          ${reviewId}::uuid, ${rubricVersion}, ${JSON.stringify(scores)}::jsonb, ${weighted},
          ${flags.championNote}, ${flags.concern?.kind ?? null}, ${flags.concern?.note ?? null}
        ) as updated`
    );
    return row?.updated ?? false;
  }

  async recuse(applicationId: string): Promise<boolean> {
    const row = await this.queryOne<{ recused: boolean }>(
      (txn) => txn`select review_recuse(${applicationId}::uuid) as recused`
    );
    return row?.recused ?? false;
  }

  /** The bound user's own reviews, newest first. */
  async findMine(): Promise<ReviewRow[]> {
    return this.query<ReviewRow>(
      (txn) => txn`
        select
          id,
          application_id as "applicationId",
          reviewer_id    as "reviewerId",
          scores,
          weighted,
          champion_note  as "championNote",
          concern_kind   as "concernKind",
          concern_note   as "concernNote",
          submitted_at   as "submittedAt"
        from review
        where reviewer_id = ${this.userId}::uuid
        order by submitted_at desc`
    );
  }

  /** Organizer: every review of the given applications, oldest first. */
  async findForApplications(applicationIds: string[]): Promise<ReviewRow[]> {
    return this.query<ReviewRow>(
      (txn) => txn`
        select
          id,
          application_id as "applicationId",
          reviewer_id    as "reviewerId",
          scores,
          weighted,
          champion_note  as "championNote",
          concern_kind   as "concernKind",
          concern_note   as "concernNote",
          submitted_at   as "submittedAt"
        from review
        where application_id = any (${applicationIds}::uuid[])
        order by submitted_at`
    );
  }

  /** Superadmin: applications with a Concern and how each was settled, newest concern first. */
  async findConcerns(): Promise<ConcernRow[]> {
    return this.query<ConcernRow>(
      (txn) => txn`
        select
          r.application_id         as "applicationId",
          max(r.concern_raised_at) as "latestConcernAt",
          concern_is_open(max(r.concern_raised_at), c.outcome, c.resolved_at) as "open",
          c.outcome,
          c.note,
          c.resolved_by            as "resolvedBy",
          c.resolved_at            as "resolvedAt"
        from review r
        left join concern_resolution c on c.application_id = r.application_id
        where r.concern_kind is not null
        group by r.application_id, c.application_id
        order by max(r.concern_raised_at) desc`
    );
  }

  /**
   * Superadmin: settles the Concerns raised up to `seenAt`. False when there are none, or a
   * newer one has come in since the superadmin loaded the page.
   */
  async resolveConcern(
    applicationId: string,
    outcome: string,
    note: string,
    seenAt: Date
  ): Promise<boolean> {
    const row = await this.queryOne<{ id: string }>(
      (txn) => txn`
        insert into concern_resolution (application_id, outcome, note, resolved_by)
        select ${applicationId}::uuid, ${outcome}, ${note}, ${this.userId}::uuid
        from review
        where application_id = ${applicationId}::uuid and concern_kind is not null
        having date_trunc('milliseconds', max(concern_raised_at)) <= ${seenAt}::timestamptz
        on conflict (application_id) do update set
          outcome     = excluded.outcome,
          note        = excluded.note,
          resolved_by = excluded.resolved_by,
          resolved_at = now()
        returning application_id as id`
    );
    return row !== null;
  }
}
