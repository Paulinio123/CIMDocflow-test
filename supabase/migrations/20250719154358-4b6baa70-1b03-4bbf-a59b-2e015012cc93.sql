-- Fix RLS policies for workflow_steps table
-- Drop existing policies
DROP POLICY IF EXISTS "All authenticated users can manage workflow steps" ON public.workflow_steps;
DROP POLICY IF EXISTS "All authenticated users can view workflow steps" ON public.workflow_steps;

-- Create specific policies for each operation
CREATE POLICY "Users can view workflow steps" ON public.workflow_steps
FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can insert workflow steps" ON public.workflow_steps
FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update workflow steps" ON public.workflow_steps
FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete workflow steps" ON public.workflow_steps
FOR DELETE USING (auth.uid() IS NOT NULL);