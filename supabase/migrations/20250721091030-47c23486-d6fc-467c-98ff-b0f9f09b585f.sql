-- Fix the Administratie step to be a department step so tasks are created
UPDATE workflow_steps 
SET step_type = 'department'
WHERE name = 'Administratie' AND step_type = 'fallback';