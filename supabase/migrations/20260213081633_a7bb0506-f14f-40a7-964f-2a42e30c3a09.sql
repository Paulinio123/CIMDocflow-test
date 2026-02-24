-- Reset exported flag for all 19 Groenhart documents from the past week (all from 2026-02-12)
UPDATE workflow_instances 
SET exported_to_docflowuit = false, exported_at = null 
WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
  AND status = 'completed' 
  AND completed_at >= '2026-02-06 00:00:00'
  AND exported_to_docflowuit = true;