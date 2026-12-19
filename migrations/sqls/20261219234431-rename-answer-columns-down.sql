/* Restores the original answer column names. Owned by app_admin; see the up migration. */
SET ROLE app_admin;

ALTER TABLE application RENAME COLUMN answer_cxc_name TO answer_fun_fact;
ALTER TABLE application RENAME COLUMN answer_prompt TO answer_goals;
ALTER TABLE application RENAME COLUMN answer_ai_hallucination TO answer_challenge;

RESET ROLE;
