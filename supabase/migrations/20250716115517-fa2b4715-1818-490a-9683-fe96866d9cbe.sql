-- Restructure to make departments belong to workflows
-- First, add workflow_id to departments table
ALTER TABLE public.departments 
ADD COLUMN workflow_id UUID REFERENCES public.workflows(id) ON DELETE CASCADE;

-- Drop the workflow_departments junction table since departments now belong directly to workflows
DROP TABLE IF EXISTS public.workflow_departments;

-- Update RLS policies for the new structure
DROP POLICY IF EXISTS "All authenticated users can view workflow departments" ON public.workflow_departments;
DROP POLICY IF EXISTS "All authenticated users can manage workflow departments" ON public.workflow_departments;