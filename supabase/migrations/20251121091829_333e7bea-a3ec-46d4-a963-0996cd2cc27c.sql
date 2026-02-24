-- Fix RLS policies for workflow_steps to ensure authenticated users can insert
-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can create workflow steps" ON public.workflow_steps;
DROP POLICY IF EXISTS "Authenticated users can update workflow steps" ON public.workflow_steps;
DROP POLICY IF EXISTS "Authenticated users can delete workflow steps" ON public.workflow_steps;

-- Recreate with proper policies
CREATE POLICY "Authenticated users can create workflow steps"
  ON public.workflow_steps FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update workflow steps"
  ON public.workflow_steps FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete workflow steps"
  ON public.workflow_steps FOR DELETE
  TO authenticated
  USING (true);