-- Reset exported flag for all Groenhart documents completed between Feb 4 and now
UPDATE workflow_instances 
SET exported_to_docflowuit = false, exported_at = null 
WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
  AND status = 'completed' 
  AND completed_at >= '2026-02-04 00:00:00'
  AND exported_to_docflowuit = true;