-- Update compound_conditions structure to support individual operators per condition
-- New structure: each condition has its own logic_operator to connect to the next condition

COMMENT ON COLUMN public.step_rules.compound_conditions IS 
'Stores compound conditions with individual AND/OR operators per condition. Structure: 
{
  "conditions": [
    {"xpath": "...", "operator": "=", "value": "...", "logic_operator": "AND"},
    {"xpath": "...", "operator": ">", "value": "...", "logic_operator": "OR"},
    {"xpath": "...", "operator": "=", "value": "..."}
  ]
}
Each condition has a logic_operator that connects it to the NEXT condition.
The last condition has no logic_operator.
If NULL, use legacy fields for backward compatibility.';