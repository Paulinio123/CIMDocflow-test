
-- Delete K8 Facturen workflow for Kombi Bouwmaterialen BV
-- Workflow ID: 69574eb1-9e1e-467d-8808-0429ecb492d9

-- First delete advice notifications related to tasks in this workflow
DELETE FROM advice_notifications 
WHERE advice_request_id IN (
  SELECT ar.id FROM advice_requests ar
  JOIN workflow_tasks wt ON ar.task_id = wt.id
  JOIN workflow_instances wi ON wt.workflow_instance_id = wi.id
  WHERE wi.workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete advice requests related to tasks in this workflow
DELETE FROM advice_requests 
WHERE task_id IN (
  SELECT wt.id FROM workflow_tasks wt
  JOIN workflow_instances wi ON wt.workflow_instance_id = wi.id
  WHERE wi.workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete task notifications for this workflow
DELETE FROM task_notifications 
WHERE workflow_instance_id IN (
  SELECT id FROM workflow_instances WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete document activities for this workflow
DELETE FROM document_activities 
WHERE workflow_instance_id IN (
  SELECT id FROM workflow_instances WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete sent emails for this workflow
DELETE FROM sent_emails 
WHERE workflow_instance_id IN (
  SELECT id FROM workflow_instances WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete workflow tasks
DELETE FROM workflow_tasks 
WHERE workflow_instance_id IN (
  SELECT id FROM workflow_instances WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete workflow instances
DELETE FROM workflow_instances WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9';

-- Delete workflow transitions
DELETE FROM workflow_transitions 
WHERE from_step_id IN (
  SELECT id FROM workflow_steps WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete step rules
DELETE FROM step_rules 
WHERE step_id IN (
  SELECT id FROM workflow_steps WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete user_departments for departments in this workflow
DELETE FROM user_departments 
WHERE department_id IN (
  SELECT id FROM departments WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9'
);

-- Delete workflow steps
DELETE FROM workflow_steps WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9';

-- Delete departments belonging to this workflow
DELETE FROM departments WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9';

-- Delete workflow process mappings
DELETE FROM workflow_process_mappings WHERE workflow_id = '69574eb1-9e1e-467d-8808-0429ecb492d9';

-- Finally delete the workflow itself
DELETE FROM workflows WHERE id = '69574eb1-9e1e-467d-8808-0429ecb492d9';
