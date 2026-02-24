
-- Reset all exported documents from Groenhart (last 2 weeks) so they can be re-exported
UPDATE workflow_instances
SET exported_to_docflowuit = false, exported_at = NULL
WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
AND status = 'completed'
AND completed_at >= NOW() - INTERVAL '14 days';
