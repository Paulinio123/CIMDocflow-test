-- Add company_id to workflow_process_mappings
ALTER TABLE public.workflow_process_mappings 
ADD COLUMN company_id uuid REFERENCES public.companies(id);

-- Update existing mappings to get company_id from their workflow
UPDATE public.workflow_process_mappings wpm
SET company_id = w.company_id
FROM public.workflows w
WHERE wpm.workflow_id = w.id;

-- Make company_id NOT NULL after populating
ALTER TABLE public.workflow_process_mappings 
ALTER COLUMN company_id SET NOT NULL;

-- Drop old permissive policies
DROP POLICY IF EXISTS "Authenticated users can manage workflow process mappings" ON public.workflow_process_mappings;
DROP POLICY IF EXISTS "Users can view workflow process mappings" ON public.workflow_process_mappings;

-- Create company-scoped RLS policies
CREATE POLICY "Users can view workflow process mappings in their company" 
ON public.workflow_process_mappings 
FOR SELECT 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can create workflow process mappings in their company" 
ON public.workflow_process_mappings 
FOR INSERT 
WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Users can update workflow process mappings in their company" 
ON public.workflow_process_mappings 
FOR UPDATE 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can delete workflow process mappings in their company" 
ON public.workflow_process_mappings 
FOR DELETE 
USING (company_id = get_user_company_id());