-- Add xml_format column to workflows table
ALTER TABLE public.workflows 
ADD COLUMN xml_format text DEFAULT 'peppol' CHECK (xml_format IN ('peppol', 'legacy'));

COMMENT ON COLUMN public.workflows.xml_format IS 'The XML format type this workflow processes (peppol, legacy, etc.)';

-- Update existing workflows to have a default format
UPDATE public.workflows 
SET xml_format = 'peppol' 
WHERE xml_format IS NULL;