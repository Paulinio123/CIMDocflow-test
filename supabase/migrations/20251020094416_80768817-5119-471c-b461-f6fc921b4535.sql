-- Add compound_conditions column to support multiple conditions with AND/OR logic
-- This maintains backward compatibility with existing single-condition rules

ALTER TABLE public.step_rules
ADD COLUMN compound_conditions JSONB DEFAULT NULL;

COMMENT ON COLUMN public.step_rules.compound_conditions IS 
'Stores compound conditions with AND/OR logic. Structure: 
{
  "logic_operator": "AND" | "OR",
  "conditions": [
    {"xpath": "...", "operator": "=", "value": "..."},
    ...
  ]
}
If NULL, use legacy fields (condition_xpath, condition_operator, condition_value) for backward compatibility.';

-- Create index for better query performance on compound conditions
CREATE INDEX IF NOT EXISTS idx_step_rules_compound_conditions 
ON public.step_rules USING GIN (compound_conditions);