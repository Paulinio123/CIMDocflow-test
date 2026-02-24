-- Add fallback step type to the existing enum
ALTER TYPE public.step_type ADD VALUE 'fallback';

-- Add a fallback_step_id column to workflows table to reference the fallback step
ALTER TABLE public.workflows 
ADD COLUMN fallback_step_id uuid REFERENCES public.workflow_steps(id);

-- Add index for performance on fallback_step_id
CREATE INDEX idx_workflows_fallback_step_id ON public.workflows(fallback_step_id);

-- Create function to check if a department has any users assigned
CREATE OR REPLACE FUNCTION public.check_department_has_users(dept_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_departments 
    WHERE department_id = dept_id
  );
$$;

-- Create function to get the fallback step for a workflow
CREATE OR REPLACE FUNCTION public.get_workflow_fallback_step(workflow_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT fallback_step_id 
  FROM public.workflows 
  WHERE id = workflow_id;
$$;