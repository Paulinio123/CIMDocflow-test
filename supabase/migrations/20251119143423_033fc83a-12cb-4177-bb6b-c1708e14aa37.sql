-- Create enums for proper type safety
CREATE TYPE public.task_action_enum AS ENUM ('approve', 'decline', 'request_advice');
CREATE TYPE public.task_status_enum AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
CREATE TYPE public.instance_status_enum AS ENUM ('active', 'completed', 'cancelled', 'failed');
CREATE TYPE public.rule_type_enum AS ENUM ('xml_field', 'workflow_state');

-- Convert workflow_tasks.action_taken to enum
ALTER TABLE public.workflow_tasks 
ALTER COLUMN action_taken TYPE task_action_enum USING action_taken::task_action_enum;

-- Convert workflow_tasks.status to enum
ALTER TABLE public.workflow_tasks 
ALTER COLUMN status DROP DEFAULT,
ALTER COLUMN status TYPE task_status_enum USING status::task_status_enum,
ALTER COLUMN status SET DEFAULT 'pending'::task_status_enum;

-- Convert workflow_instances.status to enum
ALTER TABLE public.workflow_instances 
ALTER COLUMN status DROP DEFAULT,
ALTER COLUMN status TYPE instance_status_enum USING status::instance_status_enum,
ALTER COLUMN status SET DEFAULT 'active'::instance_status_enum;

-- Convert step_rules.rule_type to enum
ALTER TABLE public.step_rules 
ALTER COLUMN rule_type DROP DEFAULT,
ALTER COLUMN rule_type TYPE rule_type_enum USING rule_type::rule_type_enum,
ALTER COLUMN rule_type SET DEFAULT 'xml_field'::rule_type_enum;