import { supabase } from "@/integrations/supabase/client";

export interface WorkflowProcessingResult {
  success: boolean;
  message: string;
  workflowInstanceId?: string;
}

// Workflow API functions
export const workflowApi = {
  // Get all workflows
  getWorkflows: async (): Promise<any[]> => {
    const { data, error } = await supabase
      .from('workflows')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  // Start a workflow instance
  startWorkflow: async (workflowId: string, documentData: any): Promise<WorkflowProcessingResult> => {
    try {
      const { data, error } = await supabase.functions.invoke('start-workflow', {
        body: {
          workflowId,
          documentData
        }
      })

      if (error) {
        throw new Error(error.message)
      }

      if (data?.success) {
        return {
          success: true,
          message: data.message,
          workflowInstanceId: data.workflowInstanceId
        }
      } else {
        throw new Error(data?.message || 'Failed to start workflow')
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to start workflow'
      }
    }
  },

  // Get workflow instance by ID
  getWorkflowInstance: async (instanceId: string) => {
    const { data, error } = await supabase
      .from('workflow_instances')
      .select(`
        *,
        workflows (
          name,
          description
        )
      `)
      .eq('id', instanceId)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Complete a task and progress workflow
  completeTask: async (taskId: string, action: 'approve' | 'decline' | 'request_advice', comments?: string, userId?: string): Promise<{ data?: any, error?: string }> => {
    try {
      const { data, error } = await supabase.functions.invoke('complete-task', {
        body: {
          taskId,
          action,
          comments,
          userId
        }
      });

      if (error) {
        return { error: error.message };
      }

      return { data };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Failed to complete task' };
    }
  }
};