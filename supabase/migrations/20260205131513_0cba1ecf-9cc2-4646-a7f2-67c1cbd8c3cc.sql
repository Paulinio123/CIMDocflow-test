
-- Reset documents that were in the original list but not in the last export batch
UPDATE workflow_instances 
SET 
  exported_to_docflowuit = false,
  exported_at = NULL
WHERE 
  company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
  AND status = 'completed'
  AND document_data->>'fileName' IN (
    '10083069.pdf', '10083814.pdf', '10083815.pdf', '10083816.pdf', '10083818.pdf', 
    '10083820.pdf', '10083821.pdf', '10083895.pdf', '10083896.pdf', '10083897.pdf', 
    '10083899.pdf', '10083901.pdf', '10083902.pdf', '10083904.pdf', '10083907.pdf', 
    '10083908.pdf'
  );
