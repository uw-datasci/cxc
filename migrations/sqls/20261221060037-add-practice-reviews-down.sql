SET ROLE app_admin;

DROP FUNCTION review_claim_next(int, numeric, int, int, text[]);

/* The application the caller holds, or a new one leased to them. NULL when nothing is left
 * for them. Third reviews come first, then the least reviewed, ties at random. */
CREATE FUNCTION review_claim_next(target int, gap numeric, lease_minutes int) RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := review_require_reviewer();
  picked uuid;
BEGIN
  /* A double click must not lease two applications. */
  PERFORM pg_advisory_xact_lock(hashtextextended('review_claim:' || caller::text, 0));

  SELECT application_id INTO picked
  FROM review_assignment
  WHERE reviewer_id = caller AND expires_at > now()
  LIMIT 1;
  IF FOUND THEN
    RETURN picked;
  END IF;

  DELETE FROM review_assignment WHERE reviewer_id = caller;

  FOR attempt IN 1..100 LOOP
    SELECT a.id INTO picked
    FROM application a
    JOIN review_open_to(caller, target, gap) o ON o.application_id = a.id
    ORDER BY o.is_third DESC, o.load, random()
    LIMIT 1
    FOR UPDATE OF a SKIP LOCKED;

    IF NOT FOUND THEN
      IF NOT EXISTS (SELECT 1 FROM review_open_to(caller, target, gap)) THEN
        RETURN NULL;
      END IF;
      /* Everything left is being claimed by someone else right now. */
      PERFORM pg_sleep(0.02);
      CONTINUE;
    END IF;

    /* Another reviewer may have taken the last slot between the search above and the lock,
       so count again now that the row is locked. */
    IF EXISTS (
      SELECT 1 FROM review_open_to(caller, target, gap) o WHERE o.application_id = picked
    ) THEN
      INSERT INTO review_assignment (application_id, reviewer_id, expires_at)
      VALUES (picked, caller, now() + make_interval(mins => lease_minutes));
      RETURN picked;
    END IF;
  END LOOP;

  RETURN NULL;
END
$$;

REVOKE ALL ON FUNCTION review_claim_next(int, numeric, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION review_claim_next(int, numeric, int) TO app_public;

DROP FUNCTION practice_comparison(int, text[]);
DROP FUNCTION practice_is_done(uuid, int, text[]);
DROP TABLE practice_review;

RESET ROLE;
