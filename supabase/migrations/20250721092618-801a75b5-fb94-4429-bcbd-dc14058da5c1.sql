-- Add fallback_department_id to workflows table
ALTER TABLE public.workflows 
ADD COLUMN fallback_department_id uuid;