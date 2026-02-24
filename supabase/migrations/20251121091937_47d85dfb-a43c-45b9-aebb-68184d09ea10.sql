-- Make department_id nullable for workflow_steps since not all step types require a department
-- Decision and end steps don't need a department assignment
ALTER TABLE public.workflow_steps 
ALTER COLUMN department_id DROP NOT NULL;