SET ROLE app_admin;

ALTER TABLE application DROP CONSTRAINT application_submitted_has_contact;
ALTER TABLE application
  DROP COLUMN phone,
  DROP COLUMN country;

RESET ROLE;
