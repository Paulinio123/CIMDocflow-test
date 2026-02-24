import { supabase } from "@/integrations/supabase/client";

export const workflowService = {
  // Get all workflows (filtered by RLS to user's company)
  async getWorkflows() {
    const { data, error } = await supabase
      .from('workflows')
      .select(`
        *,
        departments:departments!departments_workflow_id_fkey (*)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching workflows:", error);
      throw new Error(error.message);
    }

    return data || [];
  },

  // Get workflow by ID
  async getWorkflowById(id: string) {
    const { data, error } = await supabase
      .from('workflows')
      .select(`
        *,
        departments:departments!departments_workflow_id_fkey (*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      console.error("Error fetching workflow:", error);
      throw new Error(error.message);
    }

    return data;
  },

  // Create workflow (company_id must be provided)
  async createWorkflow(workflow: any) {
    const { data, error } = await supabase
      .from('workflows')
      .insert(workflow)
      .select()
      .single();

    if (error) {
      console.error("Error creating workflow:", error);
      throw new Error(error.message);
    }

    return data;
  },

  // Update workflow
  async updateWorkflow(id: string, updates: any) {
    const { data, error } = await supabase
      .from('workflows')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error("Error updating workflow:", error);
      throw new Error(error.message);
    }

    return data;
  },

  // Delete workflow
  async deleteWorkflow(id: string) {
    const { error } = await supabase
      .from('workflows')
      .delete()
      .eq('id', id);

    if (error) {
      console.error("Error deleting workflow:", error);
      throw new Error(error.message);
    }
  },

  // Get only active workflows (filtered by RLS to user's company)
  async getActiveWorkflows() {
    const { data, error } = await supabase
      .from('workflows')
      .select(`
        *,
        departments:departments!departments_workflow_id_fkey (*)
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching active workflows:", error);
      throw new Error(error.message);
    }

    return data || [];
  }
};
