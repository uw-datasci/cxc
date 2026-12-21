/*
 * Scores for the stats page and the ranking. The rubric's numbers come from
 * config/review-rubric.ts, passed in by the service.
 */
SET ROLE app_admin;

/* Whether a Concern still blocks an application. Disqualified is final until changed; a
 * cleared application reopens when a newer Concern comes in. */
CREATE FUNCTION concern_is_open(latest_concern timestamptz, outcome text, resolved_at timestamptz)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
AS $$
  SELECT latest_concern IS NOT NULL
    AND (outcome IS NULL OR (outcome = 'cleared' AND latest_concern > resolved_at))
$$;

/* One row per submitted application.
 *
 * `raw` is the average weighted score. For `adjusted`, each review is first rescaled from its
 * reviewer's mean and standard deviation to the team's, and kept between 1 and 5. Reviewers
 * with fewer than `min_reviews` reviews, or whose scores never vary, are left as they are.
 *
 * `reviews_needed` is NULL for applications outside the review queue (see review_queue). */
CREATE FUNCTION application_scores(target int, gap numeric, min_reviews int)
  RETURNS TABLE (
    application_id uuid, review_count int, reviews_needed int, raw numeric, adjusted numeric,
    score_gap numeric, needs_third boolean, champions int, concern_open boolean,
    disqualified boolean
  )
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
#variable_conflict use_column
BEGIN
  IF NOT app_role_at_least('organizer') THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;

  RETURN QUERY
    WITH team AS (
      SELECT avg(weighted) AS mean, stddev_pop(weighted) AS spread FROM review
    ),
    reviewer AS (
      SELECT reviewer_id, count(*) AS total, avg(weighted) AS mean,
        stddev_pop(weighted) AS spread
      FROM review
      GROUP BY reviewer_id
    ),
    scored AS (
      SELECT
        r.application_id,
        count(*)::int                       AS total,
        avg(r.weighted)                     AS raw,
        avg(
          CASE WHEN reviewer.total >= min_reviews AND reviewer.spread > 0
            THEN least(5, greatest(1,
              team.mean + team.spread * (r.weighted - reviewer.mean) / reviewer.spread))
            ELSE r.weighted
          END
        )                                   AS adjusted,
        max(r.weighted) - min(r.weighted)   AS score_gap,
        count(r.champion_note)::int         AS champions,
        max(r.concern_raised_at)            AS latest_concern
      FROM review r
      JOIN reviewer ON reviewer.reviewer_id = r.reviewer_id
      CROSS JOIN team
      GROUP BY r.application_id
    )
    SELECT
      a.id,
      coalesce(s.total, 0),
      q.slots,
      round(s.raw, 3),
      round(s.adjusted, 3),
      s.score_gap,
      coalesce(q.review_count >= target AND q.review_count < q.slots, false),
      coalesce(s.champions, 0),
      concern_is_open(s.latest_concern, c.outcome, c.resolved_at),
      coalesce(c.outcome = 'disqualified', false)
    FROM application a
    LEFT JOIN scored s ON s.application_id = a.id
    LEFT JOIN review_queue(target, gap) q ON q.application_id = a.id
    LEFT JOIN concern_resolution c ON c.application_id = a.id
    WHERE a.status = 'submitted';
END
$$;

REVOKE ALL ON FUNCTION concern_is_open(timestamptz, text, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION application_scores(int, numeric, int)            FROM PUBLIC;
GRANT EXECUTE ON FUNCTION concern_is_open(timestamptz, text, timestamptz) TO app_public;
GRANT EXECUTE ON FUNCTION application_scores(int, numeric, int)            TO app_public;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
