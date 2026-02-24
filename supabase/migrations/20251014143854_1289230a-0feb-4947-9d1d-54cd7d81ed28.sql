-- Enable realtime for departments and workflow_steps tables
-- This ensures the workflow builder UI updates automatically when departments are deleted

-- Add tables to realtime publication if not already included
DO $$ 
BEGIN
  -- Check and add departments table to realtime
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'departments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.departments;
  END IF;

  -- Check and add workflow_steps table to realtime
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'workflow_steps'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.workflow_steps;
  END IF;
END $$;