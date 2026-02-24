-- Fix: Voeg expliciete INSERT policy toe voor companies
DROP POLICY IF EXISTS "Super admins can manage all companies" ON public.companies;

-- Separate policies for clarity
CREATE POLICY "Super admins can view all companies"
ON public.companies FOR SELECT
USING (public.is_super_admin() OR id = public.get_user_company_id());

CREATE POLICY "Super admins can create companies"
ON public.companies FOR INSERT
WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins can update companies"
ON public.companies FOR UPDATE
USING (public.is_super_admin() OR public.is_company_admin(id));

CREATE POLICY "Super admins can delete companies"
ON public.companies FOR DELETE
USING (public.is_super_admin());

-- Drop overlapping policy
DROP POLICY IF EXISTS "Company admins can update their company" ON public.companies;
DROP POLICY IF EXISTS "Users can view their own company" ON public.companies;