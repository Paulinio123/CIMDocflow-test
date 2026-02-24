-- =============================================
-- FASE 1: COMPANIES TABEL EN HELPER FUNCTIES
-- =============================================

-- 1.1 Companies tabel aanmaken
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo_url text,
  is_active boolean DEFAULT true,
  settings jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on companies
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

-- 1.2 Company admins tabel (apart van user_roles voor company-specifieke admins)
CREATE TABLE public.company_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, company_id)
);

ALTER TABLE public.company_admins ENABLE ROW LEVEL SECURITY;

-- 1.3 Trigger voor updated_at op companies
CREATE TRIGGER update_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- =============================================
-- FASE 2: COMPANY_ID TOEVOEGEN AAN BESTAANDE TABELLEN
-- =============================================

-- 2.1 Profiles tabel
ALTER TABLE public.profiles 
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL;

-- 2.2 Departments tabel
ALTER TABLE public.departments 
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE;

-- 2.3 Workflows tabel
ALTER TABLE public.workflows 
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE;

-- 2.4 User departments tabel
ALTER TABLE public.user_departments 
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE;

-- 2.5 Email credentials tabel
ALTER TABLE public.email_credentials 
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE;

-- 2.6 SQL Server config tabel
ALTER TABLE public.sql_server_config 
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE;

-- 2.7 Workflow instances tabel
ALTER TABLE public.workflow_instances 
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE;

-- 2.8 Workflow tasks tabel  
ALTER TABLE public.workflow_tasks
ADD COLUMN company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE;

-- =============================================
-- FASE 3: SECURITY DEFINER FUNCTIES
-- =============================================

-- 3.1 Functie om company_id van huidige gebruiker op te halen
CREATE OR REPLACE FUNCTION public.get_user_company_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
$$;

-- 3.2 Functie om te checken of user company admin is
CREATE OR REPLACE FUNCTION public.is_company_admin(_company_id uuid DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.company_admins
    WHERE user_id = auth.uid() 
      AND (company_id = _company_id OR _company_id IS NULL)
  )
$$;

-- 3.3 Functie om te checken of user super admin is (platform-breed)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin'::app_role)
$$;

-- =============================================
-- FASE 4: RLS POLICIES VOOR COMPANIES
-- =============================================

-- Companies policies
CREATE POLICY "Users can view their own company"
ON public.companies FOR SELECT
USING (id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Super admins can manage all companies"
ON public.companies FOR ALL
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

CREATE POLICY "Company admins can update their company"
ON public.companies FOR UPDATE
USING (public.is_company_admin(id))
WITH CHECK (public.is_company_admin(id));

-- Company admins policies
CREATE POLICY "Users can view company admins in their company"
ON public.company_admins FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Super admins can manage company admins"
ON public.company_admins FOR ALL
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

CREATE POLICY "Company admins can manage admins in their company"
ON public.company_admins FOR ALL
USING (public.is_company_admin(company_id))
WITH CHECK (public.is_company_admin(company_id));

-- =============================================
-- FASE 5: UPDATE RLS POLICIES VOOR BESTAANDE TABELLEN
-- =============================================

-- 5.1 Profiles - update policies
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

CREATE POLICY "Users can view profiles in their company"
ON public.profiles FOR SELECT
USING (
  auth.uid() = user_id 
  OR company_id = public.get_user_company_id() 
  OR public.is_super_admin()
);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 5.2 Departments - update policies
DROP POLICY IF EXISTS "Users can view all departments" ON public.departments;
DROP POLICY IF EXISTS "Authenticated users can create departments" ON public.departments;
DROP POLICY IF EXISTS "Authenticated users can update departments" ON public.departments;
DROP POLICY IF EXISTS "Authenticated users can delete departments" ON public.departments;

CREATE POLICY "Users can view departments in their company"
ON public.departments FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can create departments"
ON public.departments FOR INSERT
WITH CHECK (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can update departments"
ON public.departments FOR UPDATE
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can delete departments"
ON public.departments FOR DELETE
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

-- 5.3 Workflows - update policies
DROP POLICY IF EXISTS "Users can view all workflows" ON public.workflows;
DROP POLICY IF EXISTS "Authenticated users can create workflows" ON public.workflows;
DROP POLICY IF EXISTS "Users can update workflows they created" ON public.workflows;
DROP POLICY IF EXISTS "Users can delete workflows they created" ON public.workflows;

CREATE POLICY "Users can view workflows in their company"
ON public.workflows FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can create workflows"
ON public.workflows FOR INSERT
WITH CHECK (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can update workflows"
ON public.workflows FOR UPDATE
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can delete workflows"
ON public.workflows FOR DELETE
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

-- 5.4 User departments - update policies
DROP POLICY IF EXISTS "Users can view all user departments" ON public.user_departments;
DROP POLICY IF EXISTS "Authenticated users can assign users to departments" ON public.user_departments;
DROP POLICY IF EXISTS "Authenticated users can update user departments" ON public.user_departments;
DROP POLICY IF EXISTS "Authenticated users can remove users from departments" ON public.user_departments;

CREATE POLICY "Users can view user departments in their company"
ON public.user_departments FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can manage user departments"
ON public.user_departments FOR ALL
USING (company_id = public.get_user_company_id() OR public.is_super_admin())
WITH CHECK (company_id = public.get_user_company_id() OR public.is_super_admin());

-- 5.5 Workflow instances - update policies
DROP POLICY IF EXISTS "Users can view all workflow instances" ON public.workflow_instances;
DROP POLICY IF EXISTS "Authenticated users can create workflow instances" ON public.workflow_instances;
DROP POLICY IF EXISTS "Authenticated users can update workflow instances" ON public.workflow_instances;
DROP POLICY IF EXISTS "Authenticated users can delete workflow instances" ON public.workflow_instances;

CREATE POLICY "Users can view workflow instances in their company"
ON public.workflow_instances FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can manage workflow instances"
ON public.workflow_instances FOR ALL
USING (company_id = public.get_user_company_id() OR public.is_super_admin())
WITH CHECK (company_id = public.get_user_company_id() OR public.is_super_admin());

-- 5.6 Workflow tasks - update policies
DROP POLICY IF EXISTS "Users can view all workflow tasks" ON public.workflow_tasks;
DROP POLICY IF EXISTS "Authenticated users can create workflow tasks" ON public.workflow_tasks;
DROP POLICY IF EXISTS "Authenticated users can update workflow tasks" ON public.workflow_tasks;
DROP POLICY IF EXISTS "Authenticated users can delete workflow tasks" ON public.workflow_tasks;

CREATE POLICY "Users can view workflow tasks in their company"
ON public.workflow_tasks FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Company users can manage workflow tasks"
ON public.workflow_tasks FOR ALL
USING (company_id = public.get_user_company_id() OR public.is_super_admin())
WITH CHECK (company_id = public.get_user_company_id() OR public.is_super_admin());

-- 5.7 Email credentials - update policies
DROP POLICY IF EXISTS "Admins can view email credentials" ON public.email_credentials;
DROP POLICY IF EXISTS "Admins can manage email credentials" ON public.email_credentials;

CREATE POLICY "Company admins can view email credentials"
ON public.email_credentials FOR SELECT
USING (
  (company_id = public.get_user_company_id() AND public.is_company_admin(company_id))
  OR public.is_super_admin()
);

CREATE POLICY "Company admins can manage email credentials"
ON public.email_credentials FOR ALL
USING (
  (company_id = public.get_user_company_id() AND public.is_company_admin(company_id))
  OR public.is_super_admin()
)
WITH CHECK (
  (company_id = public.get_user_company_id() AND public.is_company_admin(company_id))
  OR public.is_super_admin()
);

-- 5.8 SQL Server config - update policies
DROP POLICY IF EXISTS "Admins can view sql server config" ON public.sql_server_config;
DROP POLICY IF EXISTS "Admins can manage sql server config" ON public.sql_server_config;

CREATE POLICY "Company admins can view sql server config"
ON public.sql_server_config FOR SELECT
USING (
  (company_id = public.get_user_company_id() AND public.is_company_admin(company_id))
  OR public.is_super_admin()
);

CREATE POLICY "Company admins can manage sql server config"
ON public.sql_server_config FOR ALL
USING (
  (company_id = public.get_user_company_id() AND public.is_company_admin(company_id))
  OR public.is_super_admin()
)
WITH CHECK (
  (company_id = public.get_user_company_id() AND public.is_company_admin(company_id))
  OR public.is_super_admin()
);

-- =============================================
-- FASE 6: INDEXES VOOR PERFORMANCE
-- =============================================

CREATE INDEX idx_profiles_company_id ON public.profiles(company_id);
CREATE INDEX idx_departments_company_id ON public.departments(company_id);
CREATE INDEX idx_workflows_company_id ON public.workflows(company_id);
CREATE INDEX idx_user_departments_company_id ON public.user_departments(company_id);
CREATE INDEX idx_workflow_instances_company_id ON public.workflow_instances(company_id);
CREATE INDEX idx_workflow_tasks_company_id ON public.workflow_tasks(company_id);
CREATE INDEX idx_company_admins_user_id ON public.company_admins(user_id);
CREATE INDEX idx_company_admins_company_id ON public.company_admins(company_id);