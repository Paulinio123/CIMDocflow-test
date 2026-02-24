
-- Reset export status for document 10083818
UPDATE workflow_instances 
SET 
  exported_to_docflowuit = false,
  exported_at = NULL
WHERE id = 'cabe7717-c689-40ec-9857-0ea83d0a9961';
