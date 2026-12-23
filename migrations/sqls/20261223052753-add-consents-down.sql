SET ROLE app_admin;

ALTER TABLE application DROP CONSTRAINT application_submitted_has_agreements;
ALTER TABLE application
  DROP COLUMN resume_sponsor_consent,
  DROP COLUMN mlh_code_of_conduct,
  DROP COLUMN mlh_data_sharing,
  DROP COLUMN mlh_emails,
  DROP COLUMN cxc_terms;

RESET ROLE;
