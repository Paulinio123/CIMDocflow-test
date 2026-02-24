
-- Create departments for Kostenfacturen SF (workflow_id: ce97309f-67e2-4aaf-98db-b8c728c13479)
-- Same as SL but Hans -> Arjen

INSERT INTO departments (id, name, description, workflow_id, company_id)
VALUES 
  ('c3d4e5f6-0001-4000-8000-000000000001', 'Arjen', 'Arjen', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806'),
  ('c3d4e5f6-0002-4000-8000-000000000002', 'Kas', 'Kas', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806'),
  ('c3d4e5f6-0003-4000-8000-000000000003', 'Kas onder 5000', 'Kas onder 5000', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806'),
  ('c3d4e5f6-0004-4000-8000-000000000004', 'Marina', 'Marina', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'b3a1569a-5f32-4605-9bf1-4cf4edc48806');

-- Create workflow steps for Kostenfacturen SF
-- Step 1: Start (decision)
INSERT INTO workflow_steps (id, workflow_id, step_name, name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('d4e5f6a7-0001-4000-8000-000000000001', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'New decision step', 'Start', 'Start', 'decision', 1, true, 'c3d4e5f6-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Step 2: Marina (department)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('d4e5f6a7-0002-4000-8000-000000000002', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'Marina', 'Marina', 'department', 2, false, 'c3d4e5f6-0004-4000-8000-000000000004', true, false, 'hours');

-- Step 3: Kas (department)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('d4e5f6a7-0003-4000-8000-000000000003', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'Kas', 'Kas', 'department', 3, false, 'c3d4e5f6-0002-4000-8000-000000000002', true, false, 'hours');

-- Step 4: Akkoord of niet (decision after Marina/Kas)
INSERT INTO workflow_steps (id, workflow_id, step_name, name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('d4e5f6a7-0004-4000-8000-000000000004', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'New decision step', 'Akkoord of niet', 'Akkoord of niet', 'decision', 4, false, 'c3d4e5f6-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Step 5: Kas onder 5000 (department)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('d4e5f6a7-0005-4000-8000-000000000005', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'Kas onder 5000', 'Kas onder 5000', 'department', 5, false, 'c3d4e5f6-0003-4000-8000-000000000003', true, false, 'hours');

-- Step 6: Arjen (department) - was Hans in SL
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_time_unit)
VALUES ('d4e5f6a7-0006-4000-8000-000000000006', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'Arjen', 'Arjen', 'department', 6, false, 'c3d4e5f6-0001-4000-8000-000000000001', true, false, 'hours');

-- Step 7: Akkoord of niet (decision after Arjen/Kas onder 5000)
INSERT INTO workflow_steps (id, workflow_id, step_name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('d4e5f6a7-0007-4000-8000-000000000007', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'New decision step', 'Akkoord of niet', 'decision', 7, false, 'c3d4e5f6-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Step 8: Eind (end)
INSERT INTO workflow_steps (id, workflow_id, step_name, name, description, step_type, step_order, is_start_step, department_id, requires_approval, auto_advance, sla_duration, sla_time_unit)
VALUES ('d4e5f6a7-0008-4000-8000-000000000008', 'ce97309f-67e2-4aaf-98db-b8c728c13479', 'New end step', 'Eind', 'Eind', 'end', 8, false, 'c3d4e5f6-0001-4000-8000-000000000001', false, false, 24, 'hours');

-- Create step rules for decision steps

-- Rule 1 for Start decision: total_amount > 4999 -> Kas
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, compound_conditions, compound_workflow_conditions)
VALUES ('d4e5f6a7-0001-4000-8000-000000000001', 1, '', '=', '', 'xml_field', 'd4e5f6a7-0003-4000-8000-000000000003', 
  '{"conditions":[{"operator":">","value":"4999","xpath":"total_amount"}]}', NULL);

-- Rule 2 for Start decision: total_amount < 4999 -> Marina
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, compound_conditions, compound_workflow_conditions)
VALUES ('d4e5f6a7-0001-4000-8000-000000000001', 2, '', '=', '', 'xml_field', 'd4e5f6a7-0002-4000-8000-000000000002', 
  '{"conditions":[{"operator":"<","value":"4999","xpath":"total_amount"}]}', NULL);

-- Rule 1 for Akkoord of niet (step 4): Marina approved -> Kas onder 5000
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, target_department_id, workflow_condition, compound_conditions, compound_workflow_conditions)
VALUES ('d4e5f6a7-0004-4000-8000-000000000004', 1, '', '=', '', 'workflow_state', 'd4e5f6a7-0005-4000-8000-000000000005', 'c3d4e5f6-0001-4000-8000-000000000001', 'approved',
  '{"conditions":[]}', '{"conditions":[{"condition":"approved","department_id":"c3d4e5f6-0004-4000-8000-000000000004"}]}');

-- Rule 2 for Akkoord of niet (step 4): Kas approved -> Arjen
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, target_department_id, workflow_condition, compound_conditions, compound_workflow_conditions)
VALUES ('d4e5f6a7-0004-4000-8000-000000000004', 2, '', '=', '', 'workflow_state', 'd4e5f6a7-0006-4000-8000-000000000006', 'c3d4e5f6-0001-4000-8000-000000000001', 'approved',
  '{"conditions":[]}', '{"conditions":[{"condition":"approved","department_id":"c3d4e5f6-0002-4000-8000-000000000002"}]}');

-- Rule 1 for Akkoord of niet (step 7): Arjen OR Kas onder 5000 approved -> Eind
INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, rule_type, target_step_id, target_department_id, workflow_condition, compound_conditions, compound_workflow_conditions)
VALUES ('d4e5f6a7-0007-4000-8000-000000000007', 1, '', '=', '', 'workflow_state', 'd4e5f6a7-0008-4000-8000-000000000008', 'c3d4e5f6-0001-4000-8000-000000000001', 'approved',
  '{"conditions":[]}', '{"conditions":[{"condition":"approved","department_id":"c3d4e5f6-0001-4000-8000-000000000001","logic_operator":"OR"},{"condition":"approved","department_id":"c3d4e5f6-0003-4000-8000-000000000003"}]}');
