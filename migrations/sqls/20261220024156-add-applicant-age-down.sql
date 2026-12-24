SET ROLE app_admin;

ALTER TABLE application DROP CONSTRAINT application_submitted_has_age;
ALTER TABLE application DROP COLUMN age;

RESET ROLE;
