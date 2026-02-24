-- Create workflows table
CREATE TABLE public.workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  fallback_department_id UUID,
  notification_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create departments table
CREATE TABLE public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  workflow_id UUID REFERENCES public.workflows(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add foreign key to workflows for fallback department (after departments table exists)
ALTER TABLE public.workflows 
ADD CONSTRAINT workflows_fallback_department_id_fkey 
FOREIGN KEY (fallback_department_id) REFERENCES public.departments(id) ON DELETE SET NULL;

-- Create user_departments table (junction table)
CREATE TABLE public.user_departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, department_id)
);

-- Create workflow_steps table
CREATE TABLE public.workflow_steps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  step_name TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  requires_approval BOOLEAN NOT NULL DEFAULT true,
  decision_rules JSONB,
  auto_advance BOOLEAN NOT NULL DEFAULT false,
  timeout_hours INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workflow_instances table
CREATE TABLE public.workflow_instances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE RESTRICT,
  document_data JSONB,
  current_step_id UUID REFERENCES public.workflow_steps(id),
  status TEXT NOT NULL DEFAULT 'active',
  created_by UUID,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workflow_tasks table
CREATE TABLE public.workflow_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_instance_id UUID NOT NULL REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
  step_id UUID NOT NULL REFERENCES public.workflow_steps(id) ON DELETE RESTRICT,
  assigned_department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  assigned_user_id UUID,
  status TEXT NOT NULL DEFAULT 'pending',
  action_taken TEXT,
  comments TEXT,
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_tasks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for workflows
CREATE POLICY "Users can view all workflows"
  ON public.workflows FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create workflows"
  ON public.workflows FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update workflows they created"
  ON public.workflows FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete workflows they created"
  ON public.workflows FOR DELETE
  USING (auth.uid() = created_by);

-- RLS Policies for departments
CREATE POLICY "Users can view all departments"
  ON public.departments FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create departments"
  ON public.departments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update departments"
  ON public.departments FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete departments"
  ON public.departments FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- RLS Policies for user_departments
CREATE POLICY "Users can view all user departments"
  ON public.user_departments FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can assign users to departments"
  ON public.user_departments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update user departments"
  ON public.user_departments FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can remove users from departments"
  ON public.user_departments FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- RLS Policies for workflow_steps
CREATE POLICY "Users can view all workflow steps"
  ON public.workflow_steps FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create workflow steps"
  ON public.workflow_steps FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update workflow steps"
  ON public.workflow_steps FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete workflow steps"
  ON public.workflow_steps FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- RLS Policies for workflow_instances
CREATE POLICY "Users can view all workflow instances"
  ON public.workflow_instances FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create workflow instances"
  ON public.workflow_instances FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update workflow instances"
  ON public.workflow_instances FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete workflow instances"
  ON public.workflow_instances FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- RLS Policies for workflow_tasks
CREATE POLICY "Users can view all workflow tasks"
  ON public.workflow_tasks FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create workflow tasks"
  ON public.workflow_tasks FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update workflow tasks"
  ON public.workflow_tasks FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete workflow tasks"
  ON public.workflow_tasks FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- Create triggers for updated_at timestamps
CREATE TRIGGER update_workflows_updated_at
  BEFORE UPDATE ON public.workflows
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_workflow_steps_updated_at
  BEFORE UPDATE ON public.workflow_steps
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_workflow_instances_updated_at
  BEFORE UPDATE ON public.workflow_instances
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- Create indexes for better query performance
CREATE INDEX idx_departments_workflow_id ON public.departments(workflow_id);
CREATE INDEX idx_user_departments_user_id ON public.user_departments(user_id);
CREATE INDEX idx_user_departments_department_id ON public.user_departments(department_id);
CREATE INDEX idx_workflow_steps_workflow_id ON public.workflow_steps(workflow_id);
CREATE INDEX idx_workflow_instances_workflow_id ON public.workflow_instances(workflow_id);
CREATE INDEX idx_workflow_tasks_instance_id ON public.workflow_tasks(workflow_instance_id);
CREATE INDEX idx_workflow_tasks_assigned_dept ON public.workflow_tasks(assigned_department_id);
CREATE INDEX idx_workflow_tasks_status ON public.workflow_tasks(status);