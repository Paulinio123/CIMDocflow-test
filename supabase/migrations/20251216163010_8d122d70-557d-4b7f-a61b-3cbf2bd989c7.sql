-- Create user_invitations table
CREATE TABLE public.user_invitations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT NOT NULL,
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    invited_by UUID NOT NULL,
    token UUID NOT NULL DEFAULT gen_random_uuid(),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '7 days'),
    accepted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(email, company_id, status)
);

-- Enable RLS
ALTER TABLE public.user_invitations ENABLE ROW LEVEL SECURITY;

-- Policy: Company admins and super admins can view invitations for their company
CREATE POLICY "Company admins can view invitations"
ON public.user_invitations
FOR SELECT
TO authenticated
USING (
    public.is_super_admin() OR 
    public.is_company_admin(company_id)
);

-- Policy: Company admins and super admins can create invitations
CREATE POLICY "Company admins can create invitations"
ON public.user_invitations
FOR INSERT
TO authenticated
WITH CHECK (
    public.is_super_admin() OR 
    public.is_company_admin(company_id)
);

-- Policy: Company admins and super admins can update invitations
CREATE POLICY "Company admins can update invitations"
ON public.user_invitations
FOR UPDATE
TO authenticated
USING (
    public.is_super_admin() OR 
    public.is_company_admin(company_id)
);

-- Policy: Anyone can read invitation by token (for accepting)
CREATE POLICY "Anyone can read invitation by token"
ON public.user_invitations
FOR SELECT
USING (true);

-- Create index for faster token lookups
CREATE INDEX idx_user_invitations_token ON public.user_invitations(token);
CREATE INDEX idx_user_invitations_email ON public.user_invitations(email);
CREATE INDEX idx_user_invitations_company ON public.user_invitations(company_id);