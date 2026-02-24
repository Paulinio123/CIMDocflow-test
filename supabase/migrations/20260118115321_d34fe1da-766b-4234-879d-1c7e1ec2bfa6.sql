
-- Create departments for Kostenfacturen LT (workflow_id: 1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e)
-- Same as Kostenfacturen SL departments

INSERT INTO departments (id, name, description, workflow_id, company_id)
VALUES 
  ('a1b2c3d4-0001-4000-8000-000000000001', 'Hans', 'Hans', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806'),
  ('a1b2c3d4-0002-4000-8000-000000000002', 'Kas', 'Kas', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806'),
  ('a1b2c3d4-0003-4000-8000-000000000003', 'Kas onder 5000', 'Kas onder 5000', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806'),
  ('a1b2c3d4-0004-4000-8000-000000000004', 'Marina', 'Marina', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806');

-- Create workflow steps for Kostenfacturen LT
-- Step 1: Start (decision)
INSERT INTO workflow_steps (id, workflow_id, step_name, name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('b2c3d4e5-0001-4000-8000-000000000001', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'New decision step', 'Start', 'Start', 'decision', 1, true, 'a1b2c3d4-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Step 2: Marina (department)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('b2c3d4e5-0002-4000-8000-000000000002', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'Marina', 'Marina', 'department', 2, false, 'a1b2c3d4-0004-4000-8000-000000000004', true, false, 'hours');

-- Step 3: Kas (department)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('b2c3d4e5-0003-4000-8000-000000000003', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'Kas', 'Kas', 'department', 3, false, 'a1b2c3d4-0002-4000-8000-000000000002', true, false, 'hours');

-- Step 4: Akkoord of niet (decision after Marina/Kas)
INSERT INTO workflow_steps (id, workflow_id, step_name, name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('b2c3d4e5-0004-4000-8000-000000000004', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'New decision step', 'Akkoord of niet', 'Akkoord of niet', 'decision', 4, false, 'a1b2c3d4-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Step 5: Kas onder 5000 (department)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('b2c3d4e5-0005-4000-8000-000000000005', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'Kas onder 5000', 'Kas onder 5000', 'department', 5, false, 'a1b2c3d4-0003-4000-8000-000000000003', true, false, 'hours');

-- Step 6: Hans (department)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('b2c3d4e5-0006-4000-8000-000000000006', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'Hans', 'Hans', 'department', 6, false, 'a1b2c3d4-0001-4000-8000-000000000001', true, false, 'hours');

-- Step 7: Akkoord of niet (decision after Hans/Kas onder 5000)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('b2c3d4e5-0007-4000-8000-000000000007', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'New decision step', 'Akkoord of niet', 'decision', 7, false, 'a1b2c3d4-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Step 8: Eind (end)
INSERT INTO workflow_steps (id, workflow_id, step_name, name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('b2c3d4e5-0008-4000-8000-000000000008', '1acd90cb-b5ce-4cb1-93c4-5a7b36ddf50e', 'New end step', 'Eind', 'Eind', 'end', 8, false, 'a1b2c3d4-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Create step rules for decision steps

-- Rule 1 for Start decision: total_amount > 4999 -> Kas
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, compound_conditions, compound_workflow_conditions)
VALUES ('b2c3d4e5-0001-4000-8000-000000000001', 1, '', '=', '', 'xml_field', 'b2c3d4e5-0003-4000-8000-000000000003', 
  '{"conditions":[{"operator":">","value":"4999","xpath":"total_amount"}]}', NULL);

-- Rule 2 for Start decision: total_amount < 4999 -> Marina
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, compound_conditions, compound_workflow_conditions)
VALUES ('b2c3d4e5-0001-4000-8000-000000000001', 2, '', '=', '', 'xml_field', 'b2c3d4e5-0002-4000-8000-000000000002', 
  '{"conditions":[{"operator":"<","value":"4999","xpath":"total_amount"}]}', NULL);

-- Rule 1 for Akkoord of niet (step 4): Marina approved -> Kas onder 5000
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, target_department_id, workflow_condition, compound_conditions, compound_workflow_conditions)
VALUES ('b2c3d4e5-0004-4000-8000-000000000004', 1, '', '=', '', 'workflow_state', 'b2c3d4e5-0005-4000-8000-000000000005', 'a1b2c3d4-0001-4000-8000-000000000001', 'approved',
  '{"conditions":[]}', '{"conditions":[{"condition":"approved","department_id":"a1b2c3d4-0004-4000-8000-000000000004"}]}');

-- Rule 2 for Akkoord of niet (step 4): Kas approved -> Hans
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, target_department_id, workflow_condition, compound_conditions, compound_workflow_conditions)
VALUES ('b2c3d4e5-0004-4000-8000-000000000004', 2, '', '=', '', 'workflow_state', 'b2c3d4e5-0006-4000-8000-000000000006', 'a1b2c3d4-0001-4000-8000-000000000001', 'approved',
  '{"conditions":[]}', '{"conditions":[{"condition":"approved","department_id":"a1b2c3d4-0002-4000-8000-000000000002"}]}');

-- Rule 1 for Akkoord of niet (step 7): Hans OR Kas onder 5000 approved -> Eind
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, target_department_id, workflow_condition, compound_conditions, compound_workflow_conditions)
VALUES ('b2c3d4e5-0007-4000-8000-000000000007', 1, '', '=', '', 'workflow_state', 'b2c3d4e5-0008-4000-8000-000000000008', 'a1b2c3d4-0001-4000-8000-000000000001', 'approved',
  '{"conditions":[]}', '{"conditions":[{"condition":"approved","department_id":"a1b2c3d4-0001-4000-8000-000000000001","logic_operator":"OR"},{"condition":"approved","department_id":"a1b2c3d4-0003-4000-8000-000000000003"}]}');
