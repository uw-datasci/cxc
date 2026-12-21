/*
 * Offer rounds: the ranking, and a round's size, deadline and overrides while it is a draft.
 *
 * Organizers read; only superadmins write, and only drafts. Nothing here can move a round out
 * of 'draft': sending gets its own SECURITY DEFINER function, which should freeze the picked
 * rows of decision_round_list().
 *
 * created_by and updated_by have no foreign key to neon_auth, like user_role.user_id.
 */
SET ROLE app_admin;

CREATE TABLE decision_round (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind       text NOT NULL DEFAULT 'offer' CHECK (kind IN ('offer', 'waitlist', 'rejection')),
  number     int  NOT NULL CHECK (number > 0),
  size       int  NOT NULL CHECK (size > 0),
  rsvp_by    timestamptz,
  score_mode text NOT NULL DEFAULT 'adjusted' CHECK (score_mode IN ('adjusted', 'raw')),
  status     text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sending', 'sent')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, number),
  CONSTRAINT decision_round_rsvp_offers_only CHECK (kind = 'offer' OR rsvp_by IS NULL)
);

/* One draft of each kind at a time, so the next round always knows who has a decision. */
CREATE UNIQUE INDEX decision_round_one_draft ON decision_round (kind) WHERE status = 'draft';

CREATE TABLE decision_round_override (
  round_id       uuid NOT NULL REFERENCES decision_round(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES application(id),
  action         text NOT NULL CHECK (action IN ('include', 'exclude')),
  reason         text NOT NULL CHECK (btrim(reason) <> ''),
  created_by     uuid NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (round_id, application_id)
);

/* ---- Access ---- */

ALTER TABLE decision_round          ENABLE ROW LEVEL SECURITY;
ALTER TABLE decision_round_override ENABLE ROW LEVEL SECURITY;

REVOKE UPDATE ON decision_round FROM app_public;
GRANT UPDATE (size, rsvp_by, score_mode, updated_by, updated_at) ON decision_round TO app_public;

CREATE POLICY decision_round_read ON decision_round
  FOR SELECT TO app_public
  USING ((SELECT app_role_at_least('organizer')));

CREATE POLICY decision_round_insert ON decision_round
  FOR INSERT TO app_public
  WITH CHECK (
    (SELECT app_role_at_least('superadmin'))
    AND status = 'draft'
    AND created_by = (SELECT app_current_user_id())
    AND updated_by = (SELECT app_current_user_id())
  );

CREATE POLICY decision_round_update ON decision_round
  FOR UPDATE TO app_public
  USING ((SELECT app_role_at_least('superadmin')) AND status = 'draft')
  WITH CHECK (updated_by = (SELECT app_current_user_id()));

CREATE POLICY decision_round_delete ON decision_round
  FOR DELETE TO app_public
  USING ((SELECT app_role_at_least('superadmin')) AND status = 'draft');

CREATE POLICY decision_round_override_read ON decision_round_override
  FOR SELECT TO app_public
  USING ((SELECT app_role_at_least('organizer')));

CREATE POLICY decision_round_override_insert ON decision_round_override
  FOR INSERT TO app_public
  WITH CHECK (
    (SELECT app_role_at_least('superadmin'))
    AND created_by = (SELECT app_current_user_id())
    AND EXISTS (SELECT 1 FROM decision_round r WHERE r.id = round_id AND r.status = 'draft')
  );

CREATE POLICY decision_round_override_update ON decision_round_override
  FOR UPDATE TO app_public
  USING (
    (SELECT app_role_at_least('superadmin'))
    AND EXISTS (SELECT 1 FROM decision_round r WHERE r.id = round_id AND r.status = 'draft')
  )
  WITH CHECK (
    created_by = (SELECT app_current_user_id())
    AND EXISTS (SELECT 1 FROM decision_round r WHERE r.id = round_id AND r.status = 'draft')
  );

CREATE POLICY decision_round_override_delete ON decision_round_override
  FOR DELETE TO app_public
  USING (
    (SELECT app_role_at_least('superadmin'))
    AND EXISTS (SELECT 1 FROM decision_round r WHERE r.id = round_id AND r.status = 'draft')
  );

/* ---- Ranking ---- */

/* Every fully reviewed application still in the queue, best first by `score_mode`. A tie goes
 * to the other score, then to the application id, which says nothing about the applicant. One
 * with an open Concern keeps its rank, but can't be picked. */
CREATE FUNCTION application_ranking(
  score_mode text, target int, gap numeric, min_reviews int
)
  RETURNS TABLE (
    application_id uuid, rank int, raw numeric, adjusted numeric, review_count int,
    champions int, concern_open boolean
  )
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT
    s.application_id,
    (row_number() OVER (
      ORDER BY
        CASE score_mode WHEN 'raw' THEN s.raw ELSE s.adjusted END DESC,
        CASE score_mode WHEN 'raw' THEN s.adjusted ELSE s.raw END DESC,
        s.application_id
    ))::int,
    s.raw, s.adjusted, s.review_count, s.champions, s.concern_open
  FROM application_scores(target, gap, min_reviews) s
  WHERE s.review_count >= s.reviews_needed
$$;

/* The ranking with who is in the round: included people first, then the best of the rest,
 * never more than its size. This is the only place that decides who is picked. */
CREATE FUNCTION decision_round_list(
  input_round uuid, target int, gap numeric, min_reviews int
)
  RETURNS TABLE (
    application_id uuid, rank int, raw numeric, adjusted numeric, review_count int,
    champions int, concern_open boolean, override text, picked boolean
  )
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  WITH listed AS (
    SELECT ranking.*, o.action, r.size
    FROM decision_round r
    CROSS JOIN LATERAL application_ranking(r.score_mode, target, gap, min_reviews) ranking
    LEFT JOIN decision_round_override o
      ON o.round_id = r.id AND o.application_id = ranking.application_id
    WHERE r.id = input_round
  ),
  places AS (
    SELECT
      application_id,
      row_number() OVER (ORDER BY (action IS NOT DISTINCT FROM 'include') DESC, rank) AS place
    FROM listed
    WHERE NOT concern_open AND action IS DISTINCT FROM 'exclude'
  )
  SELECT
    l.application_id, l.rank, l.raw, l.adjusted, l.review_count, l.champions, l.concern_open,
    l.action, coalesce(p.place <= l.size, false)
  FROM listed l
  LEFT JOIN places p ON p.application_id = l.application_id
  ORDER BY l.rank
$$;

REVOKE ALL ON FUNCTION application_ranking(text, int, numeric, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION decision_round_list(uuid, int, numeric, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION application_ranking(text, int, numeric, int) TO app_public;
GRANT EXECUTE ON FUNCTION decision_round_list(uuid, int, numeric, int) TO app_public;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
