SET ROLE app_admin;

DROP FUNCTION decision_round_list(uuid, int, numeric, int);
DROP FUNCTION application_ranking(text, int, numeric, int);
DROP TABLE decision_round_override;
DROP TABLE decision_round;

RESET ROLE;
