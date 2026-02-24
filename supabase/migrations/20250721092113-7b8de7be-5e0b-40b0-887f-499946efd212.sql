-- Remove the user assignment from the newer duplicate HR department
DELETE FROM user_departments 
WHERE department_id = '01b08e2b-4a63-44b9-8697-dba3a09361b6';

-- Update any workflow steps that reference the duplicate HR
UPDATE workflow_steps 
SET department_id = 'ea65b858-c930-4aee-ac56-88b19e2a3dbb' 
WHERE department_id = '01b08e2b-4a63-44b9-8697-dba3a09361b6';

-- Update any workflow tasks that reference the duplicate HR
UPDATE workflow_tasks 
SET assigned_department_id = 'ea65b858-c930-4aee-ac56-88b19e2a3dbb' 
WHERE assigned_department_id = '01b08e2b-4a63-44b9-8697-dba3a09361b6';

-- Now delete the duplicate HR department
DELETE FROM departments 
WHERE id = '01b08e2b-4a63-44b9-8697-dba3a09361b6';