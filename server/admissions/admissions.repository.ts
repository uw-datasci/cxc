import "server-only";

import { TIME_ZONE } from "@/lib/utils/date";
import { BaseRepository, type Txn } from "@/server/shared/base.repository";
import type {
  DraftRoundPlace,
  OverrideAction,
  OverrideInput,
  RankedApplicant,
  RoundApplicant,
  RoundSettings,
  ScoreMode,
} from "@/types/admissions";

export interface ScoreRules {
  target: number;
  gap: number;
  minReviews: number;
}

type RankedRow = Omit<RankedApplicant, "name" | "university">;
type RoundApplicantRow = Omit<RoundApplicant, "name" | "university">;

interface RankingCounts {
  total: number;
  stillInReview: number;
}

export interface RoundRow {
  id: string;
  number: number;
  size: number;
  rsvpBy: Date | null;
  scoreMode: ScoreMode;
  updatedBy: string;
  updatedAt: Date;
}

interface OverrideRow {
  applicationId: string;
  action: OverrideAction;
  reason: string;
  createdBy: string;
  createdAt: Date;
  concernOpen: boolean;
  disqualified: boolean;
  reviewCount: number;
  reviewsNeeded: number | null;
}

const ROUND_COLUMNS = (txn: Txn) => txn`
  decision_round.id,
  decision_round.number,
  decision_round.size,
  decision_round.rsvp_by    as "rsvpBy",
  decision_round.score_mode as "scoreMode",
  decision_round.updated_by as "updatedBy",
  decision_round.updated_at as "updatedAt"`;

const RANKED_COLUMNS = (txn: Txn) => txn`
  application_id   as "applicationId",
  rank,
  raw::float8      as "raw",
  adjusted::float8 as "adjusted",
  review_count     as "reviewCount",
  champions,
  concern_open     as "concernOpen"`;

/** The end of a date in Toronto, as an instant. */
const RSVP_BY = (txn: Txn, date: string | null) =>
  txn`(${date}::date + time '23:59:59') at time zone ${TIME_ZONE}`;

/**
 * The ranking and offer rounds. Internal to this folder. RLS lets organizers read and only
 * superadmins write, while a round is a draft.
 */
export class AdmissionsRepository extends BaseRepository {
  constructor(
    userId: string,
    private readonly rules: ScoreRules
  ) {
    super(userId);
  }

  async findRanking(
    scoreMode: ScoreMode,
    { limit, offset }: { limit: number; offset: number }
  ): Promise<{ rows: RankedRow[]; counts: RankingCounts }> {
    const { target, gap, minReviews } = this.rules;
    const [rows, counts] = await this.transaction((txn) => [
      txn`
        select ${RANKED_COLUMNS(txn)}
        from application_ranking(${scoreMode}, ${target}, ${gap}, ${minReviews})
        order by rank
        limit ${limit} offset ${offset}`,
      this.countsQuery(txn),
    ]);
    return {
      rows: rows as unknown as RankedRow[],
      counts: counts![0] as unknown as RankingCounts,
    };
  }

  /** The whole ranking, for the CSV. */
  async findAllRanked(scoreMode: ScoreMode): Promise<RankedRow[]> {
    const { target, gap, minReviews } = this.rules;
    return this.query(
      (txn) => txn`
        select ${RANKED_COLUMNS(txn)}
        from application_ranking(${scoreMode}, ${target}, ${gap}, ${minReviews})
        order by rank`
    );
  }

  /** The draft offer round's number and who it touches. `null` when there's no draft. */
  async findDraftPlaces(): Promise<{
    number: number;
    places: Map<string, DraftRoundPlace>;
  } | null> {
    const { target, gap, minReviews } = this.rules;
    const [rounds, rows] = await this.transaction((txn) => [
      txn`
        select number
        from decision_round
        where kind = 'offer' and status = 'draft'`,
      txn`
        select l.application_id as "applicationId", l.override, l.picked
        from decision_round r
        cross join lateral decision_round_list(r.id, ${target}, ${gap}, ${minReviews}) l
        where r.kind = 'offer' and r.status = 'draft'`,
    ]);

    const round = rounds![0] as { number: number } | undefined;
    if (!round) return null;
    const places = rows as unknown as (DraftRoundPlace & { applicationId: string })[];
    return {
      number: round.number,
      places: new Map(places.map(({ applicationId, ...place }) => [applicationId, place])),
    };
  }

  /** Whether an application is fully reviewed and still in the running. */
  async isRanked(applicationId: string): Promise<boolean> {
    const { target, gap, minReviews } = this.rules;
    const row = await this.queryOne(
      (txn) => txn`
        select 1
        from application_scores(${target}, ${gap}, ${minReviews})
        where application_id = ${applicationId}::uuid and review_count >= reviews_needed`
    );
    return row !== null;
  }

  /** Offer rounds with how many people each one picks, newest first. */
  async findOfferRounds(): Promise<(RoundRow & { picked: number })[]> {
    const { target, gap, minReviews } = this.rules;
    return this.query(
      (txn) => txn`
        select ${ROUND_COLUMNS(txn)}, (
          select count(*)::int
          from decision_round_list(decision_round.id, ${target}, ${gap}, ${minReviews})
          where picked
        ) as "picked"
        from decision_round
        where kind = 'offer'
        order by number desc`
    );
  }

  async findOfferRound(id: string): Promise<{
    round: RoundRow;
    applicants: RoundApplicantRow[];
    overrides: OverrideRow[];
    counts: RankingCounts;
  } | null> {
    const { target, gap, minReviews } = this.rules;
    const [rounds, applicants, overrides, counts] = await this.transaction((txn) => [
      txn`
        select ${ROUND_COLUMNS(txn)}
        from decision_round
        where id = ${id}::uuid and kind = 'offer'`,
      txn`
        select ${RANKED_COLUMNS(txn)}, override, picked
        from decision_round_list(${id}::uuid, ${target}, ${gap}, ${minReviews})
        order by rank`,
      txn`
        select
          o.application_id as "applicationId",
          o.action,
          o.reason,
          o.created_by     as "createdBy",
          o.created_at     as "createdAt",
          s.concern_open   as "concernOpen",
          s.disqualified,
          s.review_count   as "reviewCount",
          s.reviews_needed as "reviewsNeeded"
        from decision_round_override o
        join application_scores(${target}, ${gap}, ${minReviews}) s
          on s.application_id = o.application_id
        where o.round_id = ${id}::uuid
        order by o.created_at desc`,
      this.countsQuery(txn),
    ]);

    const round = rounds![0];
    if (!round) return null;
    return {
      round: round as unknown as RoundRow,
      applicants: applicants as unknown as RoundApplicantRow[],
      overrides: overrides as unknown as OverrideRow[],
      counts: counts![0] as unknown as RankingCounts,
    };
  }

  /** Creates the next draft offer round. `null` when there already is one. */
  async createOfferRound({ size, rsvpDate, scoreMode }: RoundSettings): Promise<string | null> {
    const row = await this.queryOne<{ id: string }>(
      (txn) => txn`
        insert into decision_round
          (kind, number, size, rsvp_by, score_mode, created_by, updated_by)
        select
          'offer', coalesce(max(number), 0) + 1, ${size}, ${RSVP_BY(txn, rsvpDate)},
          ${scoreMode}, ${this.userId}::uuid, ${this.userId}::uuid
        from decision_round
        where kind = 'offer'
        on conflict do nothing
        returning id`
    );
    return row?.id ?? null;
  }

  /** False when there's no such draft. */
  async updateRound(
    id: string,
    { size, rsvpDate, scoreMode }: RoundSettings
  ): Promise<boolean> {
    const row = await this.queryOne(
      (txn) => txn`
        update decision_round set
          size       = ${size},
          rsvp_by    = ${RSVP_BY(txn, rsvpDate)},
          score_mode = ${scoreMode},
          updated_by = ${this.userId}::uuid,
          updated_at = now()
        where id = ${id}::uuid and status = 'draft'
        returning id`
    );
    return row !== null;
  }

  async deleteRound(id: string): Promise<boolean> {
    const row = await this.queryOne(
      (txn) => txn`
        delete from decision_round
        where id = ${id}::uuid and status = 'draft'
        returning id`
    );
    return row !== null;
  }

  /** False when the round is gone, or the application can't be included or excluded. */
  async setOverride(
    roundId: string,
    applicationId: string,
    { action, reason }: OverrideInput
  ): Promise<boolean> {
    const { target, gap, minReviews } = this.rules;
    const row = await this.queryOne(
      (txn) => txn`
        insert into decision_round_override
          (round_id, application_id, action, reason, created_by)
        select ${roundId}::uuid, application_id, ${action}, ${reason}, ${this.userId}::uuid
        from decision_round_list(${roundId}::uuid, ${target}, ${gap}, ${minReviews})
        where application_id = ${applicationId}::uuid
          and (${action} = 'exclude' or not concern_open)
        on conflict (round_id, application_id) do update set
          action     = excluded.action,
          reason     = excluded.reason,
          created_by = excluded.created_by,
          created_at = now()
        returning application_id`
    );
    return row !== null;
  }

  async removeOverride(roundId: string, applicationId: string): Promise<void> {
    await this.query(
      (txn) => txn`
        delete from decision_round_override
        where round_id = ${roundId}::uuid and application_id = ${applicationId}::uuid`
    );
  }

  private countsQuery(txn: Txn) {
    const { target, gap, minReviews } = this.rules;
    return txn`
      select
        (count(*) filter (where review_count >= reviews_needed))::int as "total",
        (count(*) filter (where review_count < reviews_needed))::int  as "stillInReview"
      from application_scores(${target}, ${gap}, ${minReviews})`;
  }
}
