/*
 * The "Your story" questions changed. Renames the answer columns to the new questions;
 * the submitted-application CHECK follows the renames on its own.
 *
 *   answer_project    stays            Q1: favourite project
 *   answer_challenge  -> answer_ai_hallucination   Q2: an AI tool hallucinating
 *   answer_goals      -> answer_prompt             Q3: the prompt you would use
 *   answer_fun_fact   -> answer_cxc_name           Q4: what CxC stands for
 *
 * Existing answers are kept as they are, under the renamed column.
 *
 * The table is owned by app_admin; neondb_owner's membership is INHERIT FALSE, so assume
 * the role explicitly, as the other migrations do.
 */
SET ROLE app_admin;

ALTER TABLE application RENAME COLUMN answer_challenge TO answer_ai_hallucination;
ALTER TABLE application RENAME COLUMN answer_goals TO answer_prompt;
ALTER TABLE application RENAME COLUMN answer_fun_fact TO answer_cxc_name;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
