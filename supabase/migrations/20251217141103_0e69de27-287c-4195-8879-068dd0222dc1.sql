-- Add exported_at timestamp column
ALTER TABLE public.workflow_instances 
ADD COLUMN IF NOT EXISTS exported_at timestamp with time zone;