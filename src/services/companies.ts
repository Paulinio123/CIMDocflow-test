import { supabase } from "@/integrations/supabase/client";
import { Json } from "@/integrations/supabase/types";

export interface Company {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
  is_active: boolean;
  settings: Json;
  created_at: string;
  updated_at: string;
}

export interface CompanyAdmin {
  id: string;
  user_id: string;
  company_id: string;
  created_at: string;
}

export const companyService = {
  // Get all companies (super admin only)
  async getCompanies(): Promise<Company[]> {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .order('name');

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  // Get company by ID
  async getCompanyById(id: string): Promise<Company | null> {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    return data;
  },

  // Get company by slug
  async getCompanyBySlug(slug: string): Promise<Company | null> {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    return data;
  },

  // Get current user's company
  async getCurrentUserCompany(): Promise<Company | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile?.company_id) return null;

    return this.getCompanyById(profile.company_id);
  },

  // Create company
  async createCompany(company: { name: string; slug: string; logo_url?: string; is_active?: boolean; settings?: Json }): Promise<Company> {
    const { data, error } = await supabase
      .from('companies')
      .insert(company)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Update company
  async updateCompany(id: string, updates: Partial<{ name: string; slug: string; logo_url: string; is_active: boolean; settings: Json }>): Promise<Company> {
    const { data, error } = await supabase
      .from('companies')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Delete company
  async deleteCompany(id: string): Promise<void> {
    const { error } = await supabase
      .from('companies')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(error.message);
    }
  },

  // Get company admins
  async getCompanyAdmins(companyId: string): Promise<CompanyAdmin[]> {
    const { data, error } = await supabase
      .from('company_admins')
      .select('*')
      .eq('company_id', companyId);

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  // Add company admin
  async addCompanyAdmin(companyId: string, userId: string): Promise<CompanyAdmin> {
    const { data, error } = await supabase
      .from('company_admins')
      .insert({ company_id: companyId, user_id: userId })
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Remove company admin
  async removeCompanyAdmin(companyId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('company_admins')
      .delete()
      .eq('company_id', companyId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(error.message);
    }
  },

  // Check if user is company admin
  async isCompanyAdmin(companyId: string): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabase
      .from('company_admins')
      .select('id')
      .eq('company_id', companyId)
      .eq('user_id', user.id)
      .single();

    if (error) return false;
    return !!data;
  },

  // Assign user to company
  async assignUserToCompany(userId: string, companyId: string): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .update({ company_id: companyId })
      .eq('user_id', userId);

    if (error) {
      throw new Error(error.message);
    }
  }
};
