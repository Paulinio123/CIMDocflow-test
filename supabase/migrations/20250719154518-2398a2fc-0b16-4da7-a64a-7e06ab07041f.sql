-- Fix foreign key constraint to handle workflow step deletion
-- First, drop the existing constraint
ALTER TABLE public.workflow_instances 
DROP CONSTRAINT IF EXISTS workflow_instances_current_step_id_fkey;

-- Recreate the constraint with SET NULL on delete
-- This way when a step is deleted, the current_step_id will be set to null instead of preventing deletion
ALTER TABLE public.workflow_instances 
ADD CONSTRAINT workflow_instances_current_step_id_fkey 
FOREIGN KEY (current_step_id) 
REFERENCES public.workflow_steps(id) 
ON DELETE SET NULL;