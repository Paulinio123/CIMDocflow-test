import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useAuth } from "./useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Company, companyService } from "@/services/companies";

interface CompanyContextType {
  company: Company | null;
  companyId: string | null;
  loading: boolean;
  isCompanyAdmin: boolean;
  isSuperAdmin: boolean;
  refetchCompany: () => Promise<void>;
  switchCompany: (companyId: string) => Promise<void>;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (context === undefined) {
    throw new Error("useCompany must be used within a CompanyProvider");
  }
  return context;
};

export const CompanyProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const [company, setCompany] = useState<Company | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCompanyAdmin, setIsCompanyAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const fetchCompanyData = async () => {
    // Wait for auth to finish loading
    if (authLoading) {
      return;
    }

    if (!user) {
      setCompany(null);
      setCompanyId(null);
      setIsCompanyAdmin(false);
      setIsSuperAdmin(false);
      setLoading(false);
      return;
    }

    try {
      console.log('Fetching company data for user:', user.id);
      
      // Check if user is super admin FIRST
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin');

      console.log('User roles query result:', { roles, error: rolesError });
      
      const hasSuperAdmin = roles && roles.length > 0;
      setIsSuperAdmin(hasSuperAdmin);
      console.log('Is super admin:', hasSuperAdmin);

      // Get user's profile with company_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .maybeSingle();

      console.log('Profile query result:', { profile, error: profileError });

      if (profile?.company_id) {
        setCompanyId(profile.company_id);
        
        // Fetch company details
        const companyData = await companyService.getCompanyById(profile.company_id);
        setCompany(companyData);

        // Check if user is company admin
        const isAdmin = await companyService.isCompanyAdmin(profile.company_id);
        setIsCompanyAdmin(isAdmin);
      } else {
        setCompanyId(null);
        setCompany(null);
        setIsCompanyAdmin(false);
      }
    } catch (error) {
      console.error('Error fetching company data:', error);
    } finally {
      setLoading(false);
    }
  };

  const switchCompany = async (newCompanyId: string) => {
    if (!user || !isSuperAdmin) return;

    try {
      setLoading(true);
      
      // Update user's profile with new company_id
      await supabase
        .from('profiles')
        .update({ company_id: newCompanyId })
        .eq('user_id', user.id);

      // Refetch company data
      await fetchCompanyData();
    } catch (error) {
      console.error('Error switching company:', error);
      throw error;
    }
  };

  useEffect(() => {
    // Only fetch when auth is done loading
    if (!authLoading) {
      fetchCompanyData();
    }
  }, [user, authLoading]);

  // Keep loading true while auth is loading
  const isLoading = authLoading || loading;

  const value = {
    company,
    companyId,
    loading: isLoading,
    isCompanyAdmin,
    isSuperAdmin,
    refetchCompany: fetchCompanyData,
    switchCompany,
  };

  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
};
