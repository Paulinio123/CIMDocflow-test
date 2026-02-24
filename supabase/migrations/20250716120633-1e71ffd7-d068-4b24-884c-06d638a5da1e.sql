-- Create enum for step types
CREATE TYPE public.step_type AS ENUM ('decision', 'department', 'end');

-- Create enum for task actions
CREATE TYPE public.task_action AS ENUM ('approve', 'decline', 'request_advice');

-- Create enum for workflow instance status
CREATE TYPE public.workflow_instance_status AS ENUM ('active', 'completed', 'failed', 'cancelled');

-- Create workflow_steps table to define the steps in each workflow
CREATE TABLE public.workflow_steps (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    step_type step_type NOT NULL,
    step_order INTEGER NOT NULL,
    department_id UUID REFERENCES public.departments(id),
    sla_hours INTEGER DEFAULT 24,
    is_start_step BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create step_rules table for decision step conditions (ordered by priority)
CREATE TABLE public.step_rules (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    step_id UUID NOT NULL REFERENCES public.workflow_steps(id) ON DELETE CASCADE,
    rule_order INTEGER NOT NULL,
    condition_xpath TEXT NOT NULL,
    condition_value TEXT NOT NULL,
    condition_operator TEXT DEFAULT '=' CHECK (condition_operator IN ('=', '!=', '>', '<', '>=', '<=', 'contains')),
    target_step_id UUID REFERENCES public.workflow_steps(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workflow_transitions table to define step connections
CREATE TABLE public.workflow_transitions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    from_step_id UUID NOT NULL REFERENCES public.workflow_steps(id) ON DELETE CASCADE,
    to_step_id UUID REFERENCES public.workflow_steps(id) ON DELETE CASCADE,
    condition_type TEXT NOT NULL CHECK (condition_type IN ('approved', 'declined', 'default', 'rule_match')),
    label TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workflow_instances table to track active workflows
CREATE TABLE public.workflow_instances (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    workflow_id UUID NOT NULL REFERENCES public.workflows(id),
    document_data JSONB NOT NULL,
    current_step_id UUID REFERENCES public.workflow_steps(id),
    status workflow_instance_status DEFAULT 'active',
    started_by UUID NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workflow_tasks table for user assignments
CREATE TABLE public.workflow_tasks (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    workflow_instance_id UUID NOT NULL REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
    step_id UUID NOT NULL REFERENCES public.workflow_steps(id),
    assigned_user_id UUID NOT NULL,
    assigned_department_id UUID NOT NULL REFERENCES public.departments(id),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'expired')),
    action_taken task_action,
    comments TEXT,
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.step_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_tasks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for workflow_steps
CREATE POLICY "All authenticated users can view workflow steps"
ON public.workflow_steps FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "All authenticated users can manage workflow steps"
ON public.workflow_steps FOR ALL
USING (auth.uid() IS NOT NULL);

-- Create RLS policies for step_rules
CREATE POLICY "All authenticated users can view step rules"
ON public.step_rules FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "All authenticated users can manage step rules"
ON public.step_rules FOR ALL
USING (auth.uid() IS NOT NULL);

-- Create RLS policies for workflow_transitions
CREATE POLICY "All authenticated users can view workflow transitions"
ON public.workflow_transitions FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "All authenticated users can manage workflow transitions"
ON public.workflow_transitions FOR ALL
USING (auth.uid() IS NOT NULL);

-- Create RLS policies for workflow_instances
CREATE POLICY "All authenticated users can view workflow instances"
ON public.workflow_instances FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "All authenticated users can manage workflow instances"
ON public.workflow_instances FOR ALL
USING (auth.uid() IS NOT NULL);

-- Create RLS policies for workflow_tasks
CREATE POLICY "All authenticated users can view workflow tasks"
ON public.workflow_tasks FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "All authenticated users can manage workflow tasks"
ON public.workflow_tasks FOR ALL
USING (auth.uid() IS NOT NULL);

-- Create indexes for better performance
CREATE INDEX idx_workflow_steps_workflow_id ON public.workflow_steps(workflow_id);
CREATE INDEX idx_workflow_steps_step_order ON public.workflow_steps(workflow_id, step_order);
CREATE INDEX idx_step_rules_step_id ON public.step_rules(step_id);
CREATE INDEX idx_step_rules_order ON public.step_rules(step_id, rule_order);
CREATE INDEX idx_workflow_transitions_from_step ON public.workflow_transitions(from_step_id);
CREATE INDEX idx_workflow_instances_workflow_id ON public.workflow_instances(workflow_id);
CREATE INDEX idx_workflow_instances_status ON public.workflow_instances(status);
CREATE INDEX idx_workflow_tasks_instance_id ON public.workflow_tasks(workflow_instance_id);
CREATE INDEX idx_workflow_tasks_assigned_user ON public.workflow_tasks(assigned_user_id);
CREATE INDEX idx_workflow_tasks_status ON public.workflow_tasks(status);

-- Add triggers for updated_at columns
CREATE TRIGGER update_workflow_steps_updated_at
BEFORE UPDATE ON public.workflow_steps
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_workflow_instances_updated_at
BEFORE UPDATE ON public.workflow_instances
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();