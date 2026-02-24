-- Add workflow_id to departments table to make departments belong to workflows
ALTER TABLE public.departments 
ADD COLUMN workflow_id UUID REFERENCES public.workflows(id) ON DELETE CASCADE;