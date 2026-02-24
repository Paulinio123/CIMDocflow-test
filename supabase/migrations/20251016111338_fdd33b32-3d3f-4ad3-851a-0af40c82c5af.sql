-- Create table for SQL Server configuration
CREATE TABLE IF NOT EXISTS public.sql_server_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  server text NOT NULL,
  database_name text NOT NULL,
  username text NOT NULL,
  password text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- Create table for workflow to ProcessID mappings
CREATE TABLE IF NOT EXISTS public.workflow_process_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  process_id integer NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(workflow_id)
);

-- Enable RLS
ALTER TABLE public.sql_server_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_process_mappings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for sql_server_config (admin only)
CREATE POLICY "Admins can view SQL Server config"
  ON public.sql_server_config
  FOR SELECT
  USING (is_admin());

CREATE POLICY "Admins can insert SQL Server config"
  ON public.sql_server_config
  FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update SQL Server config"
  ON public.sql_server_config
  FOR UPDATE
  USING (is_admin());

CREATE POLICY "Admins can delete SQL Server config"
  ON public.sql_server_config
  FOR DELETE
  USING (is_admin());

-- RLS Policies for workflow_process_mappings (admin only)
CREATE POLICY "Admins can view workflow process mappings"
  ON public.workflow_process_mappings
  FOR SELECT
  USING (is_admin());

CREATE POLICY "Admins can insert workflow process mappings"
  ON public.workflow_process_mappings
  FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update workflow process mappings"
  ON public.workflow_process_mappings
  FOR UPDATE
  USING (is_admin());

CREATE POLICY "Admins can delete workflow process mappings"
  ON public.workflow_process_mappings
  FOR DELETE
  USING (is_admin());

-- Trigger for updated_at
CREATE TRIGGER update_sql_server_config_updated_at
  BEFORE UPDATE ON public.sql_server_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_workflow_process_mappings_updated_at
  BEFORE UPDATE ON public.workflow_process_mappings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();