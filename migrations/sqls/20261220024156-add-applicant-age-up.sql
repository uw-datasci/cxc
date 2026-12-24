/*
 * Adds the applicant's age (Step 1, Education). It is required to submit, like the other
 * required fields in application_submitted_complete; keep both in sync with
 * missingRequiredFields() and AGE_MIN / AGE_MAX in types/application.ts.
 *
 * The submit rule is a separate NOT VALID constraint: applications submitted before this
 * column existed have no age and stay as they are, while every new submission needs one.
 *
 * The table is owned by app_admin; neondb_owner's membership is INHERIT FALSE, so assume
 * the role explicitly, as the other migrations do.
 */
SET ROLE app_admin;

ALTER TABLE application
  ADD COLUMN age smallint
    CONSTRAINT application_age_range CHECK (age IS NULL OR age BETWEEN 1 AND 120);

ALTER TABLE application
  ADD CONSTRAINT application_submitted_has_age
    CHECK (status = 'draft' OR age IS NOT NULL) NOT VALID;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
