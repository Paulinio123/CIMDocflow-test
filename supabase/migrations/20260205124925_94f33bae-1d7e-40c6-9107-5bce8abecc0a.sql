-- Reset export flags for Groenhart documents completed in the last 7 days
-- so they will be picked up again by the export service

UPDATE workflow_instances 
SET 
  exported_to_docflowuit = false, 
  exported_at = NULL
WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
  AND status = 'completed'
  AND completed_at >= NOW() - INTERVAL '7 days';