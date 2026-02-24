import { useState, useCallback } from 'react';
import { workflowApi } from '@/services/workflowApi';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export interface WorkflowStep {
  id: string;
  workflow_id: string;
  name: string;
  description?: string;
  step_type: 'decision' | 'department' | 'end';
  step_order: number;
  department_id?: string;
  sla_duration: number;
  sla_time_unit: 'hours' | 'days' | 'months';
  is_start_step: boolean;
}

export interface StepRule {
  id: string;
  step_id: string;
  rule_order: number;
  condition_xpath: string;
  condition_value: string;
  condition_operator: string;
  target_step_id?: string;
}

export interface WorkflowInstance {
  id: string;
  workflow_id: string;
  document_data: any;
  current_step_id?: string;
  status: 'active' | 'completed' | 'failed' | 'cancelled';
  started_by: string;
}

export interface WorkflowTask {
  id: string;
  workflow_instance_id: string;
  step_id: string;
  assigned_user_id: string;
  assigned_department_id: string;
  status: 'pending' | 'completed' | 'expired';
  action_taken?: 'approve' | 'decline' | 'request_advice';
  comments?: string;
  expires_at: string;
}

export const useWorkflowEngine = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // XML data evaluation utility
  const evaluateXPath = useCallback((documentData: any, xpath: string): string => {
    try {
      // Simple xpath evaluation for JSON data
      // Convert xpath like '/Fields/Field[@Name="WF_Functie"]' to JSON path
      if (xpath.includes('@Name=')) {
        const nameMatch = xpath.match(/@Name="([^"]+)"/);
        if (nameMatch && documentData.fields) {
          const fieldName = nameMatch[1];
          const field = documentData.fields.find((f: any) => f.name === fieldName);
          return field?.value || '';
        }
      }
      
      // Simple path evaluation for nested objects
      const pathParts = xpath.split('/').filter(p => p && !p.includes('@'));
      let current = documentData;
      
      for (const part of pathParts) {
        if (current && typeof current === 'object') {
          current = current[part.toLowerCase()];
        } else {
          return '';
        }
      }
      
      return current?.toString() || '';
    } catch (error) {
      console.error('XPath evaluation error:', error);
      return '';
    }
  }, []);

  // Start a new workflow instance
  const startWorkflow = useCallback(async (workflowId: string, documentData: any): Promise<string | null> => {
    if (!user) {
      toast({
        title: "Authentication Error",
        description: "Please log in to start a workflow",
        variant: "destructive",
      });
      return null;
    }

    setLoading(true);
    try {
      // Start workflow via Supabase API
      const result = await workflowApi.startWorkflow(workflowId, documentData);
      
      toast({
        title: "Workflow Started",
        description: "The workflow has been successfully initiated.",
      });

      return result.workflowInstanceId;
    } catch (error) {
      console.error('Error starting workflow:', error);
      toast({
        title: "Error",
        description: "Failed to start workflow: " + (error instanceof Error ? error.message : "Unknown error"),
        variant: "destructive",
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  // Complete a user task
  const completeTask = useCallback(async (
    taskId: string, 
    action: 'approve' | 'decline' | 'request_advice',
    comments?: string
  ) => {
    if (!user) {
      toast({
        title: "Authentication Error",
        description: "Please log in to complete tasks",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      console.log('🔄 useWorkflowEngine: calling workflowApi.completeTask', { taskId, action, comments, userId: user.id });
      
      // Call the workflow progression edge function with user ID
      const { data, error } = await workflowApi.completeTask(taskId, action, comments, user.id);
      
      console.log('📤 workflowApi.completeTask response:', { data, error });
      
      if (error) {
        throw new Error(error);
      }
      
      toast({
        title: "Task Completed",
        description: `Task ${action}d successfully. ${data?.nextStep ? `Moving to: ${data.nextStep}` : ''}`,
      });
      
      return data;
    } catch (error) {
      console.error('❌ useWorkflowEngine: Error completing task:', error);
      toast({
        title: "Error",
        description: "Failed to complete task: " + (error instanceof Error ? error.message : "Unknown error"),
        variant: "destructive",
      });
      // Re-throw so callers know the task failed
      throw error;
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  return {
    loading,
    startWorkflow,
    completeTask,
    evaluateXPath,
  };
};