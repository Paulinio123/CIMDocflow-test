-- Drop the existing check constraint
ALTER TABLE public.workflows DROP CONSTRAINT IF EXISTS workflows_xml_format_check;

-- Add updated check constraint to include ketenstandaard
ALTER TABLE public.workflows 
ADD CONSTRAINT workflows_xml_format_check 
CHECK (xml_format IN ('peppol', 'legacy', 'ketenstandaard'));