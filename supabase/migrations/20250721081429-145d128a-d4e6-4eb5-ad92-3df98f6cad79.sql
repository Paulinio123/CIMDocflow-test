-- Disable SLA functionality by:
-- 1. Update all existing pending tasks to have no expiration
-- 2. Modify the default expires_at behavior to be far in the future
-- 3. Set all workflow steps SLA to NULL (optional, but cleaner)

-- First, update all pending tasks to not expire (set to far future)
UPDATE workflow_tasks 
SET expires_at = '2099-12-31 23:59:59+00'::timestamp with time zone
WHERE status = 'pending';

-- Update all workflow steps to have no SLA (set to very long duration)
UPDATE workflow_steps 
SET sla_duration = NULL,
    sla_time_unit = NULL;

-- Create a new function that always returns a far future date for SLA expiration
CREATE OR REPLACE FUNCTION public.calculate_sla_expiration_disabled(
  start_time timestamp with time zone, 
  duration integer, 
  time_unit text
)
RETURNS timestamp with time zone
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  -- Always return a date far in the future (year 2099) to effectively disable SLA
  RETURN '2099-12-31 23:59:59+00'::timestamp with time zone;
END;
$$;

-- Update the original function to also disable SLA
CREATE OR REPLACE FUNCTION public.calculate_sla_expiration(
  start_time timestamp with time zone, 
  duration integer, 
  time_unit text
)
RETURNS timestamp with time zone
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  -- Return a date far in the future to effectively disable SLA
  RETURN '2099-12-31 23:59:59+00'::timestamp with time zone;
END;
$$;