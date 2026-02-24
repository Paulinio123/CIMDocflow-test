-- Fix RLS policies to enforce company isolation for ALL users (including super admins)
-- Super admins should only see data from the company they're currently "in"

-- WORKFLOWS table
DROP POLICY IF EXISTS "Company users can create workflows" ON public.workflows;
DROP POLICY IF EXISTS "Company users can delete workflows" ON public.workflows;
DROP POLICY IF EXISTS "Company users can update workflows" ON public.workflows;
DROP POLICY IF EXISTS "Users can view workflows in their company" ON public.workflows;

CREATE POLICY "Users can view workflows in their company" 
ON public.workflows FOR SELECT 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can create workflows in their company" 
ON public.workflows FOR INSERT 
WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Users can update workflows in their company" 
ON public.workflows FOR UPDATE 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can delete workflows in their company" 
ON public.workflows FOR DELETE 
USING (company_id = get_user_company_id());

-- WORKFLOW_INSTANCES table
DROP POLICY IF EXISTS "Company users can manage workflow instances" ON public.workflow_instances;
DROP POLICY IF EXISTS "Users can view workflow instances in their company" ON public.workflow_instances;

CREATE POLICY "Users can view workflow instances in their company" 
ON public.workflow_instances FOR SELECT 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can manage workflow instances in their company" 
ON public.workflow_instances FOR ALL 
USING (company_id = get_user_company_id())
WITH CHECK (company_id = get_user_company_id());

-- WORKFLOW_TASKS table
DROP POLICY IF EXISTS "Company users can manage workflow tasks" ON public.workflow_tasks;
DROP POLICY IF EXISTS "Users can view workflow tasks in their company" ON public.workflow_tasks;

CREATE POLICY "Users can view workflow tasks in their company" 
ON public.workflow_tasks FOR SELECT 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can manage workflow tasks in their company" 
ON public.workflow_tasks FOR ALL 
USING (company_id = get_user_company_id())
WITH CHECK (company_id = get_user_company_id());

-- DEPARTMENTS table
DROP POLICY IF EXISTS "Company users can create departments" ON public.departments;
DROP POLICY IF EXISTS "Company users can delete departments" ON public.departments;
DROP POLICY IF EXISTS "Company users can update departments" ON public.departments;
DROP POLICY IF EXISTS "Users can view departments in their company" ON public.departments;

CREATE POLICY "Users can view departments in their company" 
ON public.departments FOR SELECT 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can create departments in their company" 
ON public.departments FOR INSERT 
WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Users can update departments in their company" 
ON public.departments FOR UPDATE 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can delete departments in their company" 
ON public.departments FOR DELETE 
USING (company_id = get_user_company_id());

-- USER_DEPARTMENTS table
DROP POLICY IF EXISTS "Company users can manage user departments" ON public.user_departments;
DROP POLICY IF EXISTS "Users can view user departments in their company" ON public.user_departments;

CREATE POLICY "Users can view user departments in their company" 
ON public.user_departments FOR SELECT 
USING (company_id = get_user_company_id());

CREATE POLICY "Users can manage user departments in their company" 
ON public.user_departments FOR ALL 
USING (company_id = get_user_company_id())
WITH CHECK (company_id = get_user_company_id());

-- PROFILES table - allow viewing profiles in same company
DROP POLICY IF EXISTS "Users can view profiles in their company" ON public.profiles;

CREATE POLICY "Users can view profiles in their company" 
ON public.profiles FOR SELECT 
USING (
  auth.uid() = user_id 
  OR company_id = get_user_company_id()
);