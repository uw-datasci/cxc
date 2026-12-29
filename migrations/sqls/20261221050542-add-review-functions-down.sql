SET ROLE app_admin;

DROP FUNCTION IF EXISTS staff_names(uuid[]);
DROP FUNCTION IF EXISTS review_recuse(uuid);
DROP FUNCTION IF EXISTS review_update(uuid, text, jsonb, numeric, text, text, text);
DROP FUNCTION IF EXISTS review_submit(uuid, text, jsonb, numeric, text, text, text, int, numeric);
DROP FUNCTION IF EXISTS review_save_draft(uuid, jsonb);
DROP FUNCTION IF EXISTS review_applications(uuid[]);
DROP FUNCTION IF EXISTS review_queue_status(int, numeric);
DROP FUNCTION IF EXISTS review_claim_next(int, numeric, int);
DROP FUNCTION IF EXISTS review_open_to(uuid, int, numeric);
DROP FUNCTION IF EXISTS review_queue(int, numeric);
DROP FUNCTION IF EXISTS review_require_reviewer();

RESET ROLE;
