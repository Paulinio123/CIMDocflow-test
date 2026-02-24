-- Add rule type enum to distinguish between XML field rules and workflow state rules
CREATE TYPE public.rule_type AS ENUM ('xml_field', 'workflow_state');

-- Add rule_type column to step_rules table
ALTER TABLE public.step_rules 
ADD COLUMN rule_type public.rule_type DEFAULT 'xml_field';

-- Add workflow state rule columns
ALTER TABLE public.step_rules 
ADD COLUMN target_department_id UUID REFERENCES public.departments(id),
ADD COLUMN workflow_condition TEXT; -- 'approved', 'declined', 'at_least_one_processed', 'all_processed', 'none_processed', 'task_expired'

-- Update existing rules to be xml_field type
UPDATE public.step_rules 
SET rule_type = 'xml_field' 
WHERE rule_type IS NULL;

-- Create function to check workflow state conditions
CREATE OR REPLACE FUNCTION public.check_workflow_condition(
  instance_id UUID,
  department_id UUID,
  condition_type TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  total_tasks INTEGER;
  approved_tasks INTEGER;
  declined_tasks INTEGER;
  processed_tasks INTEGER;
  expired_tasks INTEGER;
BEGIN
  -- Get task counts for this department in this workflow instance
  SELECT 
    COUNT(*),
    COUNT(CASE WHEN action_taken = 'approve' THEN 1 END),
    COUNT(CASE WHEN action_taken = 'decline' THEN 1 END),
    COUNT(CASE WHEN status = 'completed' THEN 1 END),
    COUNT(CASE WHEN expires_at < NOW() AND status = 'pending' THEN 1 END)
  INTO total_tasks, approved_tasks, declined_tasks, processed_tasks, expired_tasks
  FROM workflow_tasks
  WHERE workflow_instance_id = instance_id 
    AND assigned_department_id = department_id;

  -- Return result based on condition type
  CASE condition_type
    WHEN 'approved' THEN
      RETURN approved_tasks > 0;
    WHEN 'declined' THEN
      RETURN declined_tasks > 0;
    WHEN 'at_least_one_processed' THEN
      RETURN processed_tasks > 0;
    WHEN 'all_processed' THEN
      RETURN total_tasks > 0 AND processed_tasks = total_tasks;
    WHEN 'none_processed' THEN
      RETURN processed_tasks = 0;
    WHEN 'task_expired' THEN
      RETURN expired_tasks > 0;
    WHEN 'majority_approved' THEN
      RETURN total_tasks > 0 AND (approved_tasks::DECIMAL / total_tasks::DECIMAL) > 0.5;
    WHEN 'majority_declined' THEN
      RETURN total_tasks > 0 AND (declined_tasks::DECIMAL / total_tasks::DECIMAL) > 0.5;
    ELSE
      RETURN FALSE;
  END CASE;
END;
$$;