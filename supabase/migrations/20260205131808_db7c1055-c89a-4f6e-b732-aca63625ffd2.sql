
-- Reset the remaining 6 documents that weren't processed in the last batch
UPDATE workflow_instances 
SET 
  exported_to_docflowuit = false,
  exported_at = NULL
WHERE 
  company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
  AND status = 'completed'
  AND document_data->>'fileName' IN (
    '10083814.pdf', '10083815.pdf', '10083816.pdf', '10083818.pdf', 
    '10083820.pdf', '10083821.pdf'
  );
