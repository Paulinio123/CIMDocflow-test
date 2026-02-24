
-- Reset export status for 10083821
UPDATE workflow_instances 
SET 
  exported_to_docflowuit = false,
  exported_at = NULL
WHERE id = 'a6fab08d-ba39-4d4a-80a0-76dc875041ab';
