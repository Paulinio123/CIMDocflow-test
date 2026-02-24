-- Add column to track export status for Docflowuit
ALTER TABLE public.workflow_instances 
ADD COLUMN IF NOT EXISTS exported_to_docflowuit boolean DEFAULT false;

-- Add index for efficient querying of non-exported completed instances
CREATE INDEX IF NOT EXISTS idx_workflow_instances_export_status 
ON public.workflow_instances (status, exported_to_docflowuit) 
WHERE status = 'completed' AND exported_to_docflowuit = false;