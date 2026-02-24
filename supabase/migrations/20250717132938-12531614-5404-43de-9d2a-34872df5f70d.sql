-- Remove ALL recent duplicate workflow instances to clean up the mess
DELETE FROM workflow_tasks 
WHERE workflow_instance_id IN (
  SELECT id FROM workflow_instances 
  WHERE created_at > NOW() - INTERVAL '3 hours'
  AND (
    document_data->>'fileName' LIKE '%300%'
    OR document_data->>'fileName' LIKE '%2000111%'
  )
);

DELETE FROM workflow_instances 
WHERE created_at > NOW() - INTERVAL '3 hours'
AND (
  document_data->>'fileName' LIKE '%300%'
  OR document_data->>'fileName' LIKE '%2000111%'
);