-- Create company_api_keys table
CREATE TABLE public.company_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  api_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_by UUID
);

-- Create index for API key lookup
CREATE INDEX idx_company_api_keys_api_key ON public.company_api_keys(api_key);
CREATE INDEX idx_company_api_keys_company_id ON public.company_api_keys(company_id);

-- Enable RLS
ALTER TABLE public.company_api_keys ENABLE ROW LEVEL SECURITY;

-- RLS policies - only company admins and super admins can manage API keys
CREATE POLICY "Company admins can view their company API keys"
ON public.company_api_keys
FOR SELECT
USING (
  public.is_company_admin(company_id) OR public.is_super_admin()
);

CREATE POLICY "Company admins can create API keys for their company"
ON public.company_api_keys
FOR INSERT
WITH CHECK (
  public.is_company_admin(company_id) OR public.is_super_admin()
);

CREATE POLICY "Company admins can update their company API keys"
ON public.company_api_keys
FOR UPDATE
USING (
  public.is_company_admin(company_id) OR public.is_super_admin()
);

CREATE POLICY "Company admins can delete their company API keys"
ON public.company_api_keys
FOR DELETE
USING (
  public.is_company_admin(company_id) OR public.is_super_admin()
);

-- Trigger for updated_at
CREATE TRIGGER update_company_api_keys_updated_at
BEFORE UPDATE ON public.company_api_keys
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Function to generate a secure API key
CREATE OR REPLACE FUNCTION public.generate_api_key()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  key TEXT;
BEGIN
  key := 'dk_' || encode(gen_random_bytes(32), 'hex');
  RETURN key;
END;
$$;