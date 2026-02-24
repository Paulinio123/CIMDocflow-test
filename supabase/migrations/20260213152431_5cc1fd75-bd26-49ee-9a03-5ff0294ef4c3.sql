
-- Reset documents that were falsely marked as exported but never received by the local service
-- These will be picked up again by the next export poll cycle
UPDATE workflow_instances
SET exported_to_docflowuit = false,
    exported_at = NULL
WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
AND status = 'completed'
AND exported_to_docflowuit = true
AND document_data->>'fileName' IN (
  '10083932.pdf','10083933.pdf','10083934.pdf','10083935.pdf','10083936.pdf',
  '10083937.pdf','10083938.pdf','10083939.pdf','10083940.pdf','10083941.pdf',
  '10083912.pdf'
);
