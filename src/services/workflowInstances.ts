import { supabase } from "@/integrations/supabase/client";

export interface WorkflowInstance {
  id: string;
  workflow_id: string;
  document_data: any;
  status?: 'active' | 'completed' | 'failed' | 'cancelled';
  started_by: string;
  started_at: string;
  completed_at?: string;
  current_step_id?: string;
  created_at: string;
  updated_at: string;
}

export const workflowInstanceService = {
  // Get all workflow instances
  async getWorkflowInstances(): Promise<WorkflowInstance[]> {
    const { data, error } = await supabase
      .from('workflow_instances')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  // Get workflow instance by ID
  async getWorkflowInstanceById(id: string): Promise<WorkflowInstance | null> {
    const { data, error } = await supabase
      .from('workflow_instances')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    return data;
  },

  // Create workflow instance
  async createWorkflowInstance(instance: Omit<WorkflowInstance, 'id' | 'created_at' | 'updated_at'>): Promise<WorkflowInstance> {
    const { data, error } = await supabase
      .from('workflow_instances')
      .insert(instance)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Update workflow instance
  async updateWorkflowInstance(id: string, updates: Partial<Omit<WorkflowInstance, 'id' | 'created_at' | 'updated_at'>>): Promise<WorkflowInstance> {
    const { data, error } = await supabase
      .from('workflow_instances')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }
};