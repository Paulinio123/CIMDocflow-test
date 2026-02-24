import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCompany } from '@/hooks/useCompany';
import { Database } from '@/integrations/supabase/types';

interface User {
  id: string;
  email: string;
  profile?: {
    first_name: string | null;
    last_name: string | null;
  };
}

interface CreateDepartmentStepData {
  stepName: string;
  stepDescription: string;
  stepType: Database['public']['Enums']['step_type_enum'];
  slaDuration: string;
  departmentName: string;
  departmentDescription: string;
  selectedUserIds: string[];
  workflowId: string;
}

export const useDepartmentStepCreation = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { companyId } = useCompany();

  const createDepartmentAndStep = async (data: CreateDepartmentStepData) => {
    if (!companyId) {
      toast({
        title: "Error",
        description: "No company selected",
        variant: "destructive",
      });
      throw new Error("No company selected");
    }

    setLoading(true);
    try {
      // Step 1: Create the department
      const { data: newDepartment, error: deptError } = await supabase
        .from('departments')
        .insert({
          name: data.departmentName,
          description: data.departmentDescription || null,
          workflow_id: data.workflowId,
          company_id: companyId
        })
        .select()
        .single();

      if (deptError) throw new Error(`Failed to create department: ${deptError.message}`);

      // Step 2: Create the workflow step with the new department
      const nextOrder = await getNextStepOrder(data.workflowId);
      
      const { data: newStep, error: stepError } = await supabase
        .from('workflow_steps')
        .insert([{
          step_name: data.stepName,
          description: data.stepDescription || null,
          step_type: data.stepType,
          step_order: nextOrder,
          workflow_id: data.workflowId,
          sla_duration: data.slaDuration ? parseInt(data.slaDuration) : null,
          department_id: newDepartment.id,
          requires_approval: true
        }])
        .select()
        .single();

      if (stepError) {
        // If step creation fails, clean up the department
        await supabase.from('departments').delete().eq('id', newDepartment.id);
        throw new Error(`Failed to create step: ${stepError.message}`);
      }

      // Step 3: Assign selected users to the new department
      if (data.selectedUserIds.length > 0) {
        const userAssignments = data.selectedUserIds.map(userId => ({
          user_id: userId,
          department_id: newDepartment.id,
          role: 'member' as const,
          company_id: companyId
        }));

        const { error: assignError } = await supabase
          .from('user_departments')
          .insert(userAssignments);

        if (assignError) {
          console.error('Failed to assign users to department:', assignError);
          // Don't throw here - the department and step are created, just log the warning
          toast({
            title: "Warning",
            description: "Department and step created successfully, but some user assignments failed",
            variant: "destructive",
          });
        }
      }

      toast({
        title: "Success",
        description: `Department "${data.departmentName}" and step "${data.stepName}" created successfully`,
      });

      return { department: newDepartment, step: newStep };
    } catch (error) {
      console.error('Error creating department and step:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create department and step",
        variant: "destructive",
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getNextStepOrder = async (workflowId: string): Promise<number> => {
    const { data: steps, error } = await supabase
      .from('workflow_steps')
      .select('step_order')
      .eq('workflow_id', workflowId);

    if (error) throw error;

    const maxOrder = steps?.reduce((max, step) => Math.max(max, step.step_order), 0) || 0;
    return maxOrder + 1;
  };

  return {
    createDepartmentAndStep,
    loading,
  };
};