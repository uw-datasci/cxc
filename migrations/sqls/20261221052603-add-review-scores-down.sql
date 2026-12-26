SET ROLE app_admin;

DROP FUNCTION IF EXISTS application_scores(int, numeric, int);
DROP FUNCTION IF EXISTS concern_is_open(timestamptz, text, timestamptz);

RESET ROLE;
