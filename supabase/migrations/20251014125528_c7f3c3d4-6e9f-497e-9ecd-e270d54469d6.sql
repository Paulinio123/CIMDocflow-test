-- Create table for storing email provider credentials
CREATE TABLE IF NOT EXISTS public.email_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL UNIQUE,
  client_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  client_secret TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.email_credentials ENABLE ROW LEVEL SECURITY;

-- Only admins can view credentials
CREATE POLICY "Admins can view email credentials"
  ON public.email_credentials
  FOR SELECT
  USING (public.is_admin());

-- Only admins can insert credentials
CREATE POLICY "Admins can insert email credentials"
  ON public.email_credentials
  FOR INSERT
  WITH CHECK (public.is_admin());

-- Only admins can update credentials
CREATE POLICY "Admins can update email credentials"
  ON public.email_credentials
  FOR UPDATE
  USING (public.is_admin());

-- Only admins can delete credentials
CREATE POLICY "Admins can delete email credentials"
  ON public.email_credentials
  FOR DELETE
  USING (public.is_admin());

-- Add trigger to update updated_at
CREATE TRIGGER update_email_credentials_updated_at
  BEFORE UPDATE ON public.email_credentials
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();