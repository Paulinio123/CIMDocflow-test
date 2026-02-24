-- Add position columns to workflow_steps table to persist node positions
ALTER TABLE public.workflow_steps 
ADD COLUMN position_x integer DEFAULT 0,
ADD COLUMN position_y integer DEFAULT 0;