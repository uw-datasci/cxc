/*
 * Adds the applicant's consents:
 *   - resume_sponsor_consent (Step 1, optional): share the resume with event sponsors.
 *   - mlh_code_of_conduct, mlh_data_sharing (Review, required) and mlh_emails (Review,
 *     optional): the three checkboxes MLH requires of member events.
 *   - cxc_terms (Review, required): the CxC Terms and Privacy Policy.
 * The Review agreements are written with the submit; keep the submit rule in sync with
 * REQUIRED_AGREEMENTS in types/application.ts.
 *
 * The submit rule is NOT VALID: applications submitted before these columns existed stay as
 * they are, while every new submission needs the required agreements.
 *
 * The table is owned by app_admin; neondb_owner's membership is INHERIT FALSE, so assume
 * the role explicitly, as the other migrations do.
 */
SET ROLE app_admin;

ALTER TABLE application
  ADD COLUMN resume_sponsor_consent boolean NOT NULL DEFAULT false,
  ADD COLUMN mlh_code_of_conduct    boolean NOT NULL DEFAULT false,
  ADD COLUMN mlh_data_sharing       boolean NOT NULL DEFAULT false,
  ADD COLUMN mlh_emails             boolean NOT NULL DEFAULT false,
  ADD COLUMN cxc_terms              boolean NOT NULL DEFAULT false;

ALTER TABLE application
  ADD CONSTRAINT application_submitted_has_agreements
    CHECK (status = 'draft' OR (mlh_code_of_conduct AND mlh_data_sharing AND cxc_terms))
    NOT VALID;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
