
-- Force reset for ALL matching documents (including 10082290 and 10082291)
UPDATE workflow_instances 
SET 
  exported_to_docflowuit = false,
  exported_at = NULL
WHERE 
  document_data->>'fileName' IN (
    '10082290.pdf', '10082291.pdf'
  );
