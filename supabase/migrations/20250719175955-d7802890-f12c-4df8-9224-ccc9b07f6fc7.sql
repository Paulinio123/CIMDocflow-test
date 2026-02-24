-- Add export tracking to workflow instances
ALTER TABLE public.workflow_instances 
ADD COLUMN exported_to_docflowuit BOOLEAN DEFAULT FALSE,
ADD COLUMN exported_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Create index for better performance when querying non-exported documents
CREATE INDEX idx_workflow_instances_not_exported 
ON public.workflow_instances (exported_to_docflowuit, status) 
WHERE exported_to_docflowuit = FALSE AND status = 'completed';

-- Enable pg_cron extension for scheduling (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Enable pg_net extension for HTTP requests (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_net;