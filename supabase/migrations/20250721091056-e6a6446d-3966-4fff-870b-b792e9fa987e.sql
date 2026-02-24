-- Create a task for the newtest5 document in the Administratie department
INSERT INTO workflow_tasks (
  workflow_instance_id,
  step_id,
  assigned_user_id,
  assigned_department_id,
  expires_at,
  status
) VALUES (
  'dffef41c-ede4-4188-bc83-d691d10a5b25',
  '1c1c748f-ea0c-4b42-831f-694c7e64874d',
  NULL,
  '030b2b6b-8cad-4a1f-9fe9-079599fc6cf7',
  '2099-12-31 23:59:59+00',
  'pending'
);