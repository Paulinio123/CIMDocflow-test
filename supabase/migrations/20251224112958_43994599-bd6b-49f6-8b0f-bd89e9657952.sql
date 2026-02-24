-- Add compound_workflow_conditions column to step_rules table
ALTER TABLE public.step_rules
ADD COLUMN compound_workflow_conditions JSONB;