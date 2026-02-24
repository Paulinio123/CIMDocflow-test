import { supabase } from "@/integrations/supabase/client";
import { Database } from "@/integrations/supabase/types";

export interface WorkflowTask {
  id: string;
  workflow_instance_id: string;
  step_id: string;
  assigned_user_id: string;
  assigned_department_id: string;
  status?: Database['public']['Enums']['task_status_enum'];
  action_taken?: Database['public']['Enums']['task_action_enum'];
  comments?: string;
  assigned_at: string;
  completed_at?: string;
  expires_at: string;
  created_at: string;
}

export interface TaskWithDetails extends WorkflowTask {
  workflow_instance: {
    id: string;
    workflow_id: string;
    document_data: any;
    status: Database['public']['Enums']['instance_status_enum'];
    created_at: string;
    workflow: {
      name: string;
    };
  };
  assigned_department: {
    name: string;
  };
}

export const taskService = {
  // Get tasks for a user
  async getTasksForUser(userId: string): Promise<TaskWithDetails[]> {
    // First get user's departments
    const { data: userDepartments, error: deptError } = await supabase
      .from('user_departments')
      .select('department_id')
      .eq('user_id', userId);

    if (deptError) {
      throw new Error(deptError.message);
    }

    if (!userDepartments || userDepartments.length === 0) {
      return [];
    }

    const departmentIds = userDepartments.map(ud => ud.department_id);

    // Get tasks for user's departments (department-level tasks)
    const { data, error } = await supabase
      .from('workflow_tasks')
      .select(`
        *,
        workflow_instances!inner(
          id,
          workflow_id,
          document_data,
          status,
          created_at,
          workflows!inner(
            name
          )
        ),
        departments!inner(
          name
        )
      `)
      .in('assigned_department_id', departmentIds)
      .is('assigned_user_id', null) // Only department-level tasks
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return data?.map(task => ({
      ...task,
      workflow_instance: {
        ...task.workflow_instances,
        workflow: task.workflow_instances.workflows
      },
      assigned_department: task.departments
    })) || [];
  },

  // Get task by ID
  async getTaskById(id: string): Promise<TaskWithDetails | null> {
    const { data, error } = await supabase
      .from('workflow_tasks')
      .select(`
        *,
        workflow_instances!inner(
          id,
          workflow_id,
          document_data,
          status,
          created_at,
          workflows!inner(
            name
          )
        ),
        departments!inner(
          name
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    return {
      ...data,
      workflow_instance: {
        ...data.workflow_instances,
        workflow: data.workflow_instances.workflows
      },
      assigned_department: data.departments
    };
  },

  // Update task action
  async updateTaskAction(id: string, action: 'approve' | 'decline' | 'request_advice', comments?: string): Promise<WorkflowTask> {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    
    const { data, error } = await supabase
      .from('workflow_tasks')
      .update({
        action_taken: action,
        comments,
        status: 'completed',
        completed_at: new Date().toISOString(),
        assigned_user_id: user?.id || null
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Create task
  async createTask(task: Omit<WorkflowTask, 'id' | 'created_at' | 'assigned_at'>): Promise<WorkflowTask> {
    const { data, error } = await supabase
      .from('workflow_tasks')
      .insert([task])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  // Get tasks by workflow
  async getTasksByWorkflow(workflowId: string): Promise<TaskWithDetails[]> {
    const { data, error } = await supabase
      .from('workflow_tasks')
      .select(`
        *,
        workflow_instances!inner(
          id,
          workflow_id,
          document_data,
          status,
          created_at,
          workflows!inner(
            name
          )
        ),
        departments!inner(
          name
        )
      `)
      .eq('workflow_instances.workflow_id', workflowId)
      .is('assigned_user_id', null) // Only department-level tasks
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return data?.map(task => ({
      ...task,
      workflow_instance: {
        ...task.workflow_instances,
        workflow: task.workflow_instances.workflows
      },
      assigned_department: task.departments
    })) || [];
  },

  // Delete workflow instance and all related records
  async deleteWorkflowInstance(instanceId: string): Promise<void> {
    // Delete related records first (order matters due to foreign key constraints)
    
    // 1. Delete sent_emails that reference this workflow instance
    const { error: emailsError } = await supabase
      .from('sent_emails')
      .delete()
      .eq('workflow_instance_id', instanceId);
    
    if (emailsError) {
      console.error('Error deleting sent_emails:', emailsError);
      throw new Error(emailsError.message);
    }

    // 2. Delete document_activities that reference this workflow instance
    const { error: activitiesError } = await supabase
      .from('document_activities')
      .delete()
      .eq('workflow_instance_id', instanceId);
    
    if (activitiesError) {
      console.error('Error deleting document_activities:', activitiesError);
      throw new Error(activitiesError.message);
    }

    // 3. Delete task_notifications that reference this workflow instance
    const { error: notificationsError } = await supabase
      .from('task_notifications')
      .delete()
      .eq('workflow_instance_id', instanceId);
    
    if (notificationsError) {
      console.error('Error deleting task_notifications:', notificationsError);
      throw new Error(notificationsError.message);
    }

    // 4. Get task IDs for this workflow instance to delete advice-related records
    const { data: tasks } = await supabase
      .from('workflow_tasks')
      .select('id')
      .eq('workflow_instance_id', instanceId);
    
    if (tasks && tasks.length > 0) {
      const taskIds = tasks.map(t => t.id);
      
      // 4a. Delete advice_notifications for advice_requests related to these tasks
      const { data: adviceRequests } = await supabase
        .from('advice_requests')
        .select('id')
        .in('task_id', taskIds);
      
      if (adviceRequests && adviceRequests.length > 0) {
        const adviceRequestIds = adviceRequests.map(ar => ar.id);
        
        await supabase
          .from('advice_notifications')
          .delete()
          .in('advice_request_id', adviceRequestIds);
      }
      
      // 4b. Delete advice_requests for these tasks
      await supabase
        .from('advice_requests')
        .delete()
        .in('task_id', taskIds);
      
      // 4c. Delete sent_emails that reference these tasks
      await supabase
        .from('sent_emails')
        .delete()
        .in('task_id', taskIds);
      
      // 4d. Delete task_notifications that reference these tasks
      await supabase
        .from('task_notifications')
        .delete()
        .in('task_id', taskIds);
    }

    // 5. Delete workflow_tasks (will be cascaded but explicit is safer)
    const { error: tasksError } = await supabase
      .from('workflow_tasks')
      .delete()
      .eq('workflow_instance_id', instanceId);
    
    if (tasksError) {
      console.error('Error deleting workflow_tasks:', tasksError);
      throw new Error(tasksError.message);
    }

    // 6. Finally delete the workflow instance itself
    const { error } = await supabase
      .from('workflow_instances')
      .delete()
      .eq('id', instanceId);

    if (error) {
      console.error('Error deleting workflow_instance:', error);
      throw new Error(error.message);
    }
  },

  // Get recent completed tasks for a user's departments
  async getRecentCompletedTasksForUser(userId: string, limit: number = 10): Promise<(TaskWithDetails & { completed_by_profile?: { first_name: string | null; last_name: string | null; email: string } | null })[]> {
    // First get user's departments
    const { data: userDepartments, error: deptError } = await supabase
      .from('user_departments')
      .select('department_id')
      .eq('user_id', userId);

    if (deptError) {
      throw new Error(deptError.message);
    }

    if (!userDepartments || userDepartments.length === 0) {
      return [];
    }

    const departmentIds = userDepartments.map(ud => ud.department_id);

    const { data, error } = await supabase
      .from('workflow_tasks')
      .select(`
        *,
        workflow_instances!inner(
          id,
          workflow_id,
          document_data,
          status,
          created_at,
          workflows!inner(
            name
          )
        ),
        departments!inner(
          name
        )
      `)
      .in('assigned_department_id', departmentIds)
      .eq('status', 'completed')
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(error.message);
    }

    // Fetch profiles for users who completed tasks
    const userIds = [...new Set(data?.filter(t => t.assigned_user_id).map(t => t.assigned_user_id) || [])];
    let profilesMap: Record<string, { first_name: string | null; last_name: string | null; email: string }> = {};
    
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, email')
        .in('user_id', userIds);
      
      if (profiles) {
        profilesMap = Object.fromEntries(profiles.map(p => [p.user_id, p]));
      }
    }

    return data?.map(task => ({
      ...task,
      workflow_instance: {
        ...task.workflow_instances,
        workflow: task.workflow_instances.workflows
      },
      assigned_department: task.departments,
      completed_by_profile: task.assigned_user_id ? profilesMap[task.assigned_user_id] || null : null
    })) || [];
  },

  // Get recent completed tasks (legacy - used for analytics)
  async getRecentCompletedTasks(limit: number = 5): Promise<TaskWithDetails[]> {
    const { data, error } = await supabase
      .from('workflow_tasks')
      .select(`
        *,
        workflow_instances!inner(
          id,
          workflow_id,
          document_data,
          status,
          created_at,
          workflows!inner(
            name
          )
        ),
        departments!inner(
          name
        )
      `)
      .eq('status', 'completed')
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(error.message);
    }

    return data?.map(task => ({
      ...task,
      workflow_instance: {
        ...task.workflow_instances,
        workflow: task.workflow_instances.workflows
      },
      assigned_department: task.departments
    })) || [];
  },

  // Get pending tasks count per workflow for user (from their departments)
  async getPendingTasksCountByWorkflow(userId: string): Promise<{ workflowId: string; workflowName: string; count: number }[]> {
    const { data: userDepartments, error: deptError } = await supabase
      .from('user_departments')
      .select('department_id')
      .eq('user_id', userId);

    if (deptError || !userDepartments || userDepartments.length === 0) return [];

    const departmentIds = userDepartments.map(ud => ud.department_id);

    // Get all workflows the user is assigned to via their departments
    const { data: departments, error: deptWorkflowError } = await supabase
      .from('departments')
      .select('id, workflow_id, workflows:workflow_id ( id, name )')
      .in('id', departmentIds)
      .not('workflow_id', 'is', null);

    if (deptWorkflowError || !departments) return [];

    // Build a map of all workflows the user belongs to (initialize with 0)
    const countMap = new Map<string, { name: string; count: number }>();
    for (const dept of departments) {
      const workflow = (dept as any).workflows;
      if (!workflow?.id) continue;
      if (!countMap.has(workflow.id)) {
        countMap.set(workflow.id, { name: workflow.name, count: 0 });
      }
    }

    // Get all pending tasks for user's departments
    const { data: tasks, error } = await supabase
      .from('workflow_tasks')
      .select(`
        id,
        workflow_instances:workflow_instance_id (
          workflow_id
        )
      `)
      .in('assigned_department_id', departmentIds)
      .is('assigned_user_id', null)
      .eq('status', 'pending');

    if (!error && tasks) {
      for (const task of tasks) {
        const instance = task.workflow_instances as any;
        const wfId = instance?.workflow_id;
        if (!wfId) continue;
        const existing = countMap.get(wfId);
        if (existing) {
          existing.count++;
        }
      }
    }

    return Array.from(countMap.entries()).map(([workflowId, { name, count }]) => ({
      workflowId,
      workflowName: name,
      count,
    }));
  },

  // Get pending tasks count for user (from their departments)
  async getPendingTasksCountByUser(userId: string): Promise<number> {
    console.log('Getting pending tasks count for user:', userId);
    
    // First get user's departments
    const { data: userDepartments, error: deptError } = await supabase
      .from('user_departments')
      .select('department_id')
      .eq('user_id', userId);

    console.log('User departments:', userDepartments);

    if (deptError) {
      console.error('Error fetching user departments:', deptError);
      throw new Error(deptError.message);
    }

    if (!userDepartments || userDepartments.length === 0) {
      console.log('No departments found for user');
      return 0;
    }

    const departmentIds = userDepartments.map(ud => ud.department_id);
    console.log('Department IDs:', departmentIds);

    const { count, error } = await supabase
      .from('workflow_tasks')
      .select('*', { count: 'exact', head: true })
      .in('assigned_department_id', departmentIds)
      .is('assigned_user_id', null) // Only department-level tasks
      .eq('status', 'pending');

    console.log('Pending tasks count query result:', { count, error });

    if (error) {
      console.error('Error fetching pending tasks count:', error);
      throw new Error(error.message);
    }

    return count || 0;
  },

  // Get completed tasks count for today (from user's departments)
  async getCompletedTodayCount(userId: string): Promise<number> {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    // First get user's departments
    const { data: userDepartments, error: deptError } = await supabase
      .from('user_departments')
      .select('department_id')
      .eq('user_id', userId);

    if (deptError) {
      throw new Error(deptError.message);
    }

    if (!userDepartments || userDepartments.length === 0) {
      return 0;
    }

    const departmentIds = userDepartments.map(ud => ud.department_id);
    
    const { count, error } = await supabase
      .from('workflow_tasks')
      .select('*', { count: 'exact', head: true })
      .in('assigned_department_id', departmentIds)
      .is('assigned_user_id', null) // Only department-level tasks
      .eq('status', 'completed')
      .gte('completed_at', startOfDay.toISOString());

    if (error) {
      throw new Error(error.message);
    }

    return count || 0;
  }
};