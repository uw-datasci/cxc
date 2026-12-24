/*
 * Adds the applicant's phone number and country of residence (Step 1, Your details). MLH
 * requires both of member events. They are required to submit, like the other required
 * fields; keep this in sync with missingRequiredFields() in
 * server/applications/applications.validation.ts.
 *
 * The submit rule is NOT VALID: applications submitted before these columns existed stay as
 * they are, while every new submission needs both.
 *
 * The table is owned by app_admin; neondb_owner's membership is INHERIT FALSE, so assume
 * the role explicitly, as the other migrations do.
 */
SET ROLE app_admin;

ALTER TABLE application
  ADD COLUMN phone   text,
  ADD COLUMN country text;

ALTER TABLE application
  ADD CONSTRAINT application_submitted_has_contact
    CHECK (status = 'draft' OR (phone IS NOT NULL AND country IS NOT NULL)) NOT VALID;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
