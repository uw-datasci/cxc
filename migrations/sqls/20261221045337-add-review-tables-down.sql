SET ROLE app_admin;

DROP TABLE IF EXISTS concern_resolution;
DROP TABLE IF EXISTS review_recusal;
DROP TABLE IF EXISTS review_edit;
DROP TABLE IF EXISTS review;
DROP TABLE IF EXISTS review_assignment;
DROP FUNCTION IF EXISTS app_can_review();

RESET ROLE;
