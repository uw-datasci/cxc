/*
 * Tables for reviewing applications: leases, reviews and their edit history, recusals, and
 * how organizers settled a Concern.
 *
 * Who counts as a reviewer is decided in one place, app_can_review(). Its twin in the app is
 * REVIEWER_MIN_ROLE (lib/auth/roles.ts); change both together. Applicants never see any of
 * these tables.
 *
 * Reviewers write only through SECURITY DEFINER functions, which check the lease, so
 * app_public has no write privilege on those tables. Settling a Concern is a plain
 * organizer write, allowed by policy.
 *
 * reviewer_id and resolved_by have no foreign key to neon_auth, like user_role.user_id.
 */
SET ROLE app_admin;

CREATE FUNCTION app_can_review() RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT app_role_at_least('organizer')
$$;

REVOKE ALL ON FUNCTION app_can_review() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_can_review() TO app_public;

/* A reviewer's hold on an application. Expired rows count for nothing. `draft_scores` keeps
 * the written-answer scores saved before the resume opens. */
CREATE TABLE review_assignment (
  application_id uuid NOT NULL REFERENCES application(id),
  reviewer_id    uuid NOT NULL,
  opened_at      timestamptz NOT NULL DEFAULT now(),
  expires_at     timestamptz NOT NULL,
  draft_scores   jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(draft_scores) = 'object'),
  PRIMARY KEY (application_id, reviewer_id)
);

CREATE INDEX review_assignment_reviewer_idx ON review_assignment (reviewer_id);

/* `scores` is {"<criterion id>": 1-5} for the rubric in `rubric_version`; `weighted` is its
 * weighted sum. A flag is set when its note is: champion_note, or concern_kind with a note. */
CREATE TABLE review (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id    uuid NOT NULL REFERENCES application(id),
  reviewer_id       uuid NOT NULL,
  rubric_version    text NOT NULL,
  scores            jsonb NOT NULL CHECK (jsonb_typeof(scores) = 'object'),
  weighted          numeric(4,3) NOT NULL CHECK (weighted BETWEEN 1 AND 5),
  champion_note     text CHECK (btrim(champion_note) <> ''),
  concern_kind      text CHECK (
    concern_kind IN ('plagiarism', 'ai_written', 'offensive', 'duplicate', 'eligibility')
  ),
  concern_note      text CHECK (btrim(concern_note) <> ''),
  concern_raised_at timestamptz,
  opened_at         timestamptz NOT NULL,
  submitted_at      timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (application_id, reviewer_id),
  CONSTRAINT review_concern_complete CHECK (
    num_nonnulls(concern_kind, concern_note, concern_raised_at) IN (0, 3)
  )
);

CREATE INDEX review_reviewer_idx ON review (reviewer_id);

/* What a review held before each change to it. */
CREATE TABLE review_edit (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  review_id uuid NOT NULL REFERENCES review(id),
  before    jsonb NOT NULL,
  edited_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX review_edit_review_idx ON review_edit (review_id);

/* "I know this person": the application is never offered to this reviewer again. */
CREATE TABLE review_recusal (
  application_id uuid NOT NULL REFERENCES application(id),
  reviewer_id    uuid NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (application_id, reviewer_id)
);

/* Settles every Concern raised on the application up to `resolved_at`. */
CREATE TABLE concern_resolution (
  application_id uuid PRIMARY KEY REFERENCES application(id),
  outcome        text NOT NULL CHECK (outcome IN ('cleared', 'disqualified')),
  note           text NOT NULL CHECK (btrim(note) <> ''),
  resolved_by    uuid NOT NULL,
  resolved_at    timestamptz NOT NULL DEFAULT now()
);

/* ---- Access ---- */

ALTER TABLE review_assignment  ENABLE ROW LEVEL SECURITY;
ALTER TABLE review             ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_edit        ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_recusal     ENABLE ROW LEVEL SECURITY;
ALTER TABLE concern_resolution ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE ON review_assignment, review, review_edit, review_recusal
  FROM app_public;
REVOKE DELETE ON concern_resolution FROM app_public;

CREATE POLICY review_assignment_read ON review_assignment
  FOR SELECT TO app_public
  USING (
    (SELECT app_role_at_least('organizer'))
    OR (reviewer_id = (SELECT app_current_user_id()) AND (SELECT app_can_review()))
  );

CREATE POLICY review_read ON review
  FOR SELECT TO app_public
  USING (
    (SELECT app_role_at_least('organizer'))
    OR (reviewer_id = (SELECT app_current_user_id()) AND (SELECT app_can_review()))
  );

CREATE POLICY review_recusal_read ON review_recusal
  FOR SELECT TO app_public
  USING (
    (SELECT app_role_at_least('organizer'))
    OR (reviewer_id = (SELECT app_current_user_id()) AND (SELECT app_can_review()))
  );

CREATE POLICY review_edit_read ON review_edit
  FOR SELECT TO app_public
  USING ((SELECT app_role_at_least('organizer')));

CREATE POLICY concern_resolution_read ON concern_resolution
  FOR SELECT TO app_public
  USING ((SELECT app_role_at_least('organizer')));

CREATE POLICY concern_resolution_insert ON concern_resolution
  FOR INSERT TO app_public
  WITH CHECK (
    (SELECT app_role_at_least('organizer'))
    AND resolved_by = (SELECT app_current_user_id())
  );

CREATE POLICY concern_resolution_update ON concern_resolution
  FOR UPDATE TO app_public
  USING ((SELECT app_role_at_least('organizer')))
  WITH CHECK (
    (SELECT app_role_at_least('organizer'))
    AND resolved_by = (SELECT app_current_user_id())
  );

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
