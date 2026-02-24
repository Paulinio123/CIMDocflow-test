import { supabase } from "@/integrations/supabase/client";

export interface Department {
  id: string;
  name: string;
  description?: string;
  workflow_id?: string;
  company_id?: string;
  created_at: string;
  updated_at: string;
}

export const departmentService = {
  // Get all departments (filtered by RLS to user's company)
  async getDepartments(): Promise<Department[]> {
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .order('name');

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  // Get department by ID
  async getDepartmentById(id: string): Promise<Department | null> {
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(error.message);
    }

    return data;
  },

  // Create department (company_id must be provided)
  async createDepartment(department: Omit<Department, 'id' | 'created_at' | 'updated_at'>): Promise<Department> {
    const { data, error } = await supabase
      .from('departments')
      .insert(department)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Update department
  async updateDepartment(id: string, updates: Partial<Omit<Department, 'id' | 'created_at' | 'updated_at'>>): Promise<Department> {
    const { data, error } = await supabase
      .from('departments')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Delete department
  async deleteDepartment(id: string): Promise<void> {
    const { error } = await supabase
      .from('departments')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(error.message);
    }
  },

  // Get user's departments
  async getUserDepartments(userId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('user_departments')
      .select(`
        *,
        departments (
          id,
          name,
          description
        )
      `)
      .eq('user_id', userId);

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }
};
