-- Remove duplicate workflow instances and tasks from recent auto-import
-- First, let's see what we have for the "300" document group
DELETE FROM workflow_tasks 
WHERE workflow_instance_id IN (
  SELECT id FROM workflow_instances 
  WHERE document_data->>'fileName' = '300'
  AND created_at > NOW() - INTERVAL '1 hour'
  AND started_by = '00000000-0000-0000-0000-000000000000'
);

DELETE FROM workflow_instances 
WHERE document_data->>'fileName' = '300'
AND created_at > NOW() - INTERVAL '1 hour' 
AND started_by = '00000000-0000-0000-0000-000000000000';