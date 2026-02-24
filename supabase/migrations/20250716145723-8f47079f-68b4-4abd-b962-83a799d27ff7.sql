-- Create missing tasks for the HR document that was processed but had no users in the department
-- This will make the HR document visible in the tasks list

INSERT INTO workflow_tasks (
  workflow_instance_id,
  step_id,
  assigned_user_id,
  assigned_department_id,
  expires_at,
  status
) VALUES (
  '170fd3f0-1301-4948-bb4c-ae3a3520f878',
  '418c4e03-6859-4731-99dc-f6d44793648f', 
  'f3f311c3-3616-4c38-982e-da7e99888cf6',
  'ea65b858-c930-4aee-ac56-88b19e2a3dbb',
  (NOW() + INTERVAL '31 days'),
  'pending'
);