import "server-only";

import { BaseRepository } from "@/server/shared/base.repository";

export interface PracticeRow {
  practiceId: string;
  reviewerId: string;
  scores: unknown;
  weighted: number;
}

interface ComparisonRow {
  practiceId: string;
  mine: number;
  othersAverage: number | null;
}

export interface PracticeWrite {
  practiceId: string;
  rubricVersion: string;
  scores: Record<string, number>;
  weighted: number;
}

/**
 * Practice scores of one round. Internal to this folder. RLS lets reviewers add and read
 * their own, and organizers read everyone's; nobody can change one.
 */
export class PracticeRepository extends BaseRepository {
  constructor(
    userId: string,
    private readonly round: number
  ) {
    super(userId);
  }

  /** Ids of the practice applications the bound user has scored. */
  async findMyIds(): Promise<string[]> {
    const rows = await this.query<{ practiceId: string }>(
      (txn) => txn`
        select practice_id as "practiceId"
        from practice_review
        where round = ${this.round} and reviewer_id = ${this.userId}::uuid`
    );
    return rows.map(({ practiceId }) => practiceId);
  }

  /** False when the bound user already scored it. */
  async insert({
    practiceId,
    rubricVersion,
    scores,
    weighted,
  }: PracticeWrite): Promise<boolean> {
    const row = await this.queryOne(
      (txn) => txn`
        insert into practice_review
          (round, practice_id, reviewer_id, rubric_version, scores, weighted)
        values (
          ${this.round}, ${practiceId}, ${this.userId}::uuid, ${rubricVersion},
          ${JSON.stringify(scores)}::jsonb, ${weighted}
        )
        on conflict do nothing
        returning practice_id`
    );
    return row !== null;
  }

  /** The bound user's scores beside everyone else's average. Empty until they finish. */
  async compareMine(practiceIds: string[]): Promise<ComparisonRow[]> {
    return this.query<ComparisonRow>(
      (txn) => txn`
        select
          practice_id            as "practiceId",
          mine::float8           as "mine",
          others_average::float8 as "othersAverage"
        from practice_comparison(${this.round}, ${practiceIds}::text[])`
    );
  }

  /** Organizer: every practice score of the given applications. */
  async findAll(practiceIds: string[]): Promise<PracticeRow[]> {
    return this.query<PracticeRow>(
      (txn) => txn`
        select
          practice_id      as "practiceId",
          reviewer_id      as "reviewerId",
          scores,
          weighted::float8 as "weighted"
        from practice_review
        where round = ${this.round} and practice_id = any (${practiceIds}::text[])`
    );
  }
}
