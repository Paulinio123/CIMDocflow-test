-- Add SLA time unit to workflow_steps table
ALTER TABLE public.workflow_steps 
ADD COLUMN sla_time_unit TEXT DEFAULT 'hours' CHECK (sla_time_unit IN ('hours', 'days', 'months'));

-- Update the column name to be more generic
ALTER TABLE public.workflow_steps 
RENAME COLUMN sla_hours TO sla_duration;

-- Update existing records to use the new structure
UPDATE public.workflow_steps 
SET sla_time_unit = 'hours' 
WHERE sla_time_unit IS NULL;

-- Create a function to calculate expiration time based on SLA duration and unit
CREATE OR REPLACE FUNCTION public.calculate_sla_expiration(
  start_time TIMESTAMP WITH TIME ZONE,
  duration INTEGER,
  time_unit TEXT
) RETURNS TIMESTAMP WITH TIME ZONE
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  CASE time_unit
    WHEN 'hours' THEN
      RETURN start_time + (duration || ' hours')::INTERVAL;
    WHEN 'days' THEN
      RETURN start_time + (duration || ' days')::INTERVAL;
    WHEN 'months' THEN
      RETURN start_time + (duration || ' months')::INTERVAL;
    ELSE
      RETURN start_time + (duration || ' hours')::INTERVAL;
  END CASE;
END;
$$;