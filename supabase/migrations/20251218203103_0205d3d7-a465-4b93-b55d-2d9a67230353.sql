-- Add workflow state rules to the decision step "goedkeuren of afkeuren"
-- Decision step ID: 7fb1abed-49ad-4d96-a245-e967084e9b2b
-- Directie step ID: 96e2bb14-5815-443c-a4b2-2805abe0f9be
-- Administratie step ID: 1072fa06-9b86-453f-a335-7b8e6e6e9ee8

INSERT INTO step_rules (step_id, rule_type, rule_order, condition_xpath, condition_operator, condition_value, workflow_condition, target_step_id)
VALUES 
  -- Rule 1: If approved, go to Directie
  ('7fb1abed-49ad-4d96-a245-e967084e9b2b', 'workflow_state', 1, '', '=', '', 'approved', '96e2bb14-5815-443c-a4b2-2805abe0f9be'),
  -- Rule 2: If declined, go to Administratie
  ('7fb1abed-49ad-4d96-a245-e967084e9b2b', 'workflow_state', 2, '', '=', '', 'declined', '1072fa06-9b86-453f-a335-7b8e6e6e9ee8');