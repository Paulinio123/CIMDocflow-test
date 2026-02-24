import { supabase } from "@/integrations/supabase/client";

export interface PendingTaskDetail {
  id: string;
  document_name: string;
  workflow_name: string;
  step_name: string;
  department: string;
  assigned_at: string;
  expires_at: string;
  days_pending: number;
  days_overdue: number;
  is_overdue: boolean;
}

export interface UserTaskAnalytics {
  user_id: string;
  user_name: string;
  email: string;
  departments: { name: string; role: string }[];
  pending_tasks: number;
  overdue_tasks: number;
  completed_this_week: number;
  completed_this_month: number;
  total_completed: number;
  average_completion_days: number;
  pending_task_details: PendingTaskDetail[];
}

export interface AnalyticsData {
  totalWorkflows: number;
  activeWorkflows: number;
  completedWorkflows: number;
  pendingTasks: number;
  completedTasks: number;
  approvedThisWeek: number;
  approvedThisMonth: number;
  completedThisWeek: number;
  completedThisMonth: number;
  tasksByDepartment: { department: string; count: number }[];
  recentApprovals: {
    id: string;
    document_name: string;
    approved_by: string;
    approved_at: string;
    department: string;
  }[];
  approvalsByUser: {
    user_name: string;
    total_approvals: number;
    this_week: number;
    this_month: number;
  }[];
  allPendingTasks: {
    id: string;
    document_name: string;
    workflow_name: string;
    department: string;
    step_name: string;
    assigned_at: string;
    expires_at: string;
    days_pending: number;
  }[];
  documentsInProcess: {
    id: string;
    document_name: string;
    workflow_name: string;
    current_step: string;
    current_department: string;
    started_at: string;
    days_in_process: number;
    status: string;
  }[];
}

export const analyticsService = {
  async getAnalyticsData(): Promise<AnalyticsData> {
    try {
      // Get workflow counts
      const [
        workflowsResult,
        activeWorkflowsResult,
        completedWorkflowsResult,
        pendingTasksResult,
        completedTasksResult,
        weeklyApprovalsResult,
        monthlyApprovalsResult,
        weeklyCompletedResult,
        monthlyCompletedResult,
        tasksByDepartmentResult,
        recentApprovalsResult,
        approvalsByUserResult,
        allPendingTasksResult,
        documentsInProcessResult
      ] = await Promise.all([
        // Total workflows
        supabase
          .from('workflows')
          .select('id', { count: 'exact', head: true }),
        
        // Active workflow instances
        supabase
          .from('workflow_instances')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'active'),
        
        // Completed workflow instances
        supabase
          .from('workflow_instances')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'completed'),
        
        // Pending tasks
        supabase
          .from('workflow_tasks')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
        
        // Completed tasks
        supabase
          .from('workflow_tasks')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'completed'),
        
        // Approved this week
        supabase
          .from('workflow_tasks')
          .select('id', { count: 'exact', head: true })
          .eq('action_taken', 'approve')
          .gte('completed_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
        
        // Approved this month
        supabase
          .from('workflow_tasks')
          .select('id', { count: 'exact', head: true })
          .eq('action_taken', 'approve')
          .gte('completed_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
        
        // Completed this week
        supabase
          .from('workflow_instances')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'completed')
          .gte('completed_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
        
        // Completed this month
        supabase
          .from('workflow_instances')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'completed')
          .gte('completed_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
        
        // Tasks by department
        supabase
          .from('workflow_tasks')
          .select(`
            assigned_department:departments!workflow_tasks_assigned_department_id_fkey(name)
          `)
          .eq('status', 'pending'),
        
        // Recent approvals with details
        supabase
          .from('workflow_tasks')
          .select(`
            id,
            completed_at,
            workflow_instance:workflow_instances!workflow_tasks_workflow_instance_id_fkey(
              document_data
            ),
            assigned_department:departments!workflow_tasks_assigned_department_id_fkey(name),
            profiles!workflow_tasks_assigned_user_id_fkey(first_name, last_name)
          `)
          .eq('action_taken', 'approve')
          .not('completed_at', 'is', null)
          .order('completed_at', { ascending: false })
          .limit(10),
        
        // Approvals by user
        supabase
          .from('workflow_tasks')
          .select(`
            assigned_user_id,
            completed_at,
            profiles!workflow_tasks_assigned_user_id_fkey(first_name, last_name)
          `)
          .eq('action_taken', 'approve')
          .not('completed_at', 'is', null)
          .not('assigned_user_id', 'is', null),
        
        // All pending tasks with details
        supabase
          .from('workflow_tasks')
          .select(`
            id,
            assigned_at,
            expires_at,
            workflow_instance:workflow_instances!workflow_tasks_workflow_instance_id_fkey(
              document_data,
              workflows!workflow_instances_workflow_id_fkey(name)
            ),
            step:workflow_steps!workflow_tasks_step_id_fkey(name),
            assigned_department:departments!workflow_tasks_assigned_department_id_fkey(name)
          `)
          .eq('status', 'pending')
          .order('assigned_at', { ascending: true }),
        
        // Documents in process
        supabase
          .from('workflow_instances')
          .select(`
            id,
            document_data,
            started_at,
            status,
            workflow:workflows!workflow_instances_workflow_id_fkey(name),
            current_step:workflow_steps!workflow_instances_current_step_id_fkey(
              name,
              departments!workflow_steps_department_id_fkey(name)
            )
          `)
          .eq('status', 'active')
          .not('current_step.name', 'eq', 'START')
          .not('current_step.departments.name', 'is', null)
          .order('started_at', { ascending: true })
      ]);

      // Process tasks by department
      const departmentCounts: { [key: string]: number } = {};
      tasksByDepartmentResult.data?.forEach((task: any) => {
        const deptName = task.assigned_department?.name || 'Unknown';
        departmentCounts[deptName] = (departmentCounts[deptName] || 0) + 1;
      });

      const tasksByDepartment = Object.entries(departmentCounts).map(([department, count]) => ({
        department,
        count
      }));

      // Process recent approvals
      const recentApprovals = recentApprovalsResult.data?.map((task: any) => {
        const documentData = task.workflow_instance?.document_data;
        let documentName = 'Unknown Document';
        
        if (documentData) {
          try {
            // Try to extract document name from XML data
            if (typeof documentData === 'string') {
              const parsed = JSON.parse(documentData);
              documentName = parsed.DocumentName || parsed.document_name || 'Document';
            } else if (documentData.DocumentName) {
              documentName = documentData.DocumentName;
            } else if (documentData.document_name) {
              documentName = documentData.document_name;
            }
          } catch (e) {
            console.warn('Could not parse document data:', e);
          }
        }

        return {
          id: task.id,
          document_name: documentName,
          approved_by: task.profiles ? `${task.profiles.first_name} ${task.profiles.last_name}` : 'Unknown User',
          approved_at: task.completed_at,
          department: task.assigned_department?.name || 'Unknown Department'
        };
      }) || [];

      // Process approvals by user
      const userApprovals: { [key: string]: { name: string; total: number; thisWeek: number; thisMonth: number } } = {};
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      approvalsByUserResult.data?.forEach((task: any) => {
        if (task.profiles && task.assigned_user_id) {
          const userName = `${task.profiles.first_name} ${task.profiles.last_name}`;
          const completedAt = new Date(task.completed_at);
          
          if (!userApprovals[task.assigned_user_id]) {
            userApprovals[task.assigned_user_id] = { name: userName, total: 0, thisWeek: 0, thisMonth: 0 };
          }
          
          userApprovals[task.assigned_user_id].total++;
          if (completedAt > weekAgo) userApprovals[task.assigned_user_id].thisWeek++;
          if (completedAt > monthAgo) userApprovals[task.assigned_user_id].thisMonth++;
        }
      });

      const approvalsByUser = Object.values(userApprovals).map(user => ({
        user_name: user.name,
        total_approvals: user.total,
        this_week: user.thisWeek,
        this_month: user.thisMonth
      })).sort((a, b) => b.total_approvals - a.total_approvals);

      // Process all pending tasks
      const allPendingTasks = allPendingTasksResult.data?.map((task: any) => {
        const documentData = task.workflow_instance?.document_data;
        let documentName = 'Unknown Document';
        
        if (documentData) {
          try {
            if (typeof documentData === 'string') {
              const parsed = JSON.parse(documentData);
              documentName = parsed.DocumentName || parsed.document_name || 'Document';
            } else if (documentData.DocumentName) {
              documentName = documentData.DocumentName;
            } else if (documentData.document_name) {
              documentName = documentData.document_name;
            }
          } catch (e) {
            console.warn('Could not parse document data:', e);
          }
        }

        const assignedAt = new Date(task.assigned_at);
        const daysPending = Math.floor((Date.now() - assignedAt.getTime()) / (1000 * 60 * 60 * 24));

        return {
          id: task.id,
          document_name: documentName,
          workflow_name: task.workflow_instance?.workflows?.name || 'Unknown Workflow',
          department: task.assigned_department?.name || 'Unknown Department',
          step_name: task.step?.name || 'Unknown Step',
          assigned_at: task.assigned_at,
          expires_at: task.expires_at,
          days_pending: daysPending
        };
      }) || [];

      // Process documents in process
      const documentsInProcess = documentsInProcessResult.data?.map((instance: any) => {
        const documentData = instance.document_data;
        let documentName = 'Unknown Document';
        
        // Extract document name from document_data similar to MyTasks
        if (documentData) {
          try {
            // Handle XML-style document data
            if (documentData.DocumentName) {
              documentName = documentData.DocumentName;
            } else if (documentData.Fields) {
              // Look for document name in Fields array
              const nameField = documentData.Fields.find((field: any) => 
                field.Name === 'DocumentName' || field.Name === 'Document_Name'
              );
              if (nameField) {
                documentName = nameField.Value || nameField.value;
              }
            } else if (typeof documentData === 'string') {
              const parsed = JSON.parse(documentData);
              documentName = parsed.DocumentName || parsed.document_name || 'Document';
            }
          } catch (e) {
            console.warn('Could not parse document data:', e);
            // Fallback: try to extract any readable text
            if (typeof documentData === 'string' && documentData.length > 0) {
              documentName = documentData.substring(0, 50) + '...';
            }
          }
        }

        const startedAt = new Date(instance.started_at);
        const daysInProcess = Math.floor((Date.now() - startedAt.getTime()) / (1000 * 60 * 60 * 24));

        return {
          id: instance.id,
          document_name: documentName,
          workflow_name: instance.workflow?.name || 'Unknown Workflow',
          current_step: instance.current_step?.name || 'Unknown Step',
          current_department: instance.current_step?.departments?.name || 'Unknown Department',
          started_at: instance.started_at,
          days_in_process: daysInProcess,
          status: instance.status,
          document_data: documentData // Include full data for debugging if needed
        };
      }).filter(doc => 
        // Additional filter to ensure we only show documents with proper department assignments
        doc.current_department !== 'Unknown Department' && 
        doc.current_step !== 'START'
      ) || [];

      return {
        totalWorkflows: workflowsResult.count || 0,
        activeWorkflows: activeWorkflowsResult.count || 0,
        completedWorkflows: completedWorkflowsResult.count || 0,
        pendingTasks: pendingTasksResult.count || 0,
        completedTasks: completedTasksResult.count || 0,
        approvedThisWeek: weeklyApprovalsResult.count || 0,
        approvedThisMonth: monthlyApprovalsResult.count || 0,
        completedThisWeek: weeklyCompletedResult.count || 0,
        completedThisMonth: monthlyCompletedResult.count || 0,
        tasksByDepartment,
        recentApprovals,
        approvalsByUser,
        allPendingTasks,
        documentsInProcess
      };
    } catch (error) {
      console.error('Error fetching analytics data:', error);
      throw error;
    }
  },

  async getUserTaskAnalytics(): Promise<UserTaskAnalytics[]> {
    try {
      console.log('📊 Fetching user task analytics...');
      
      // Get all users with their profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, email')
        .order('first_name');

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        throw profilesError;
      }

      if (!profiles || profiles.length === 0) {
        return [];
      }

      // Get user departments for role context
      const { data: userDepartments, error: deptError } = await supabase
        .from('user_departments')
        .select(`
          user_id,
          role,
          department_id,
          departments!inner(name)
        `);

      if (deptError) {
        console.error('Error fetching user departments:', deptError);
      }

      const userTaskAnalytics: UserTaskAnalytics[] = [];

      for (const profile of profiles) {
        const userId = profile.user_id;
        const userName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.email;

        // Get user departments
        const userDepts = userDepartments?.filter(ud => ud.user_id === userId) || [];
        const departments = userDepts.map(ud => ({
          name: ud.departments.name,
          role: ud.role
        }));

        // Get pending tasks assigned to user's departments
        const departmentIds = userDepts.map(ud => ud.department_id);
        
        let pendingTasks = 0;
        let overdueTasks = 0;
        let pendingTaskDetails: PendingTaskDetail[] = [];

        if (departmentIds.length > 0) {
          const { data: pendingTasksData, error: pendingError } = await supabase
            .from('workflow_tasks')
            .select(`
              id,
              expires_at,
              assigned_at,
              workflow_instances!inner(
                id,
                document_data,
                workflows!inner(name)
              ),
              workflow_steps!inner(name),
              departments!inner(name)
            `)
            .eq('status', 'pending')
            .in('assigned_department_id', departmentIds);

          if (!pendingError && pendingTasksData) {
            pendingTasks = pendingTasksData.length;
            
            const now = new Date();
            overdueTasks = pendingTasksData.filter(task => 
              new Date(task.expires_at) < now
            ).length;

            pendingTaskDetails = pendingTasksData.map(task => {
              const documentData = task.workflow_instances.document_data;
              let documentName = 'Unknown Document';
              
              if (documentData) {
                try {
                  const data = documentData as any;
                  if (data.DocumentName) {
                    documentName = data.DocumentName;
                  } else if (data.Fields) {
                    const nameField = data.Fields.find((field: any) => 
                      field.Name === 'DocumentName' || field.Name === 'Document_Name'
                    );
                    if (nameField) {
                      documentName = nameField.Value || nameField.value;
                    }
                  } else if (data.fields) {
                    const nameField = data.fields.find((field: any) => 
                      field.name === 'FileName'
                    );
                    if (nameField) {
                      documentName = nameField.value;
                    }
                  }
                } catch (e) {
                  console.warn('Could not parse document data:', e);
                }
              }

              const daysOverdue = new Date(task.expires_at) < now 
                ? Math.floor((now.getTime() - new Date(task.expires_at).getTime()) / (1000 * 60 * 60 * 24))
                : 0;

              const daysPending = Math.floor((now.getTime() - new Date(task.assigned_at).getTime()) / (1000 * 60 * 60 * 24));

              return {
                id: task.id,
                document_name: documentName,
                workflow_name: task.workflow_instances.workflows.name,
                step_name: task.workflow_steps.name,
                department: task.departments.name,
                assigned_at: task.assigned_at,
                expires_at: task.expires_at,
                days_pending: daysPending,
                days_overdue: daysOverdue,
                is_overdue: daysOverdue > 0
              };
            });
          }
        }

        // Get completed tasks statistics
        const now = new Date();
        const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        let completedThisWeek = 0;
        let completedThisMonth = 0;
        let totalCompleted = 0;
        let averageCompletionDays = 0;

        if (departmentIds.length > 0) {
          const { data: completedTasks, error: completedError } = await supabase
            .from('workflow_tasks')
            .select('completed_at, assigned_at')
            .eq('status', 'completed')
            .in('assigned_department_id', departmentIds)
            .not('completed_at', 'is', null);

          if (!completedError && completedTasks) {
            totalCompleted = completedTasks.length;
            
            completedThisWeek = completedTasks.filter(task => 
              new Date(task.completed_at!) >= weekStart
            ).length;
            
            completedThisMonth = completedTasks.filter(task => 
              new Date(task.completed_at!) >= monthStart
            ).length;

            // Calculate average completion time
            if (completedTasks.length > 0) {
              const totalDays = completedTasks.reduce((sum, task) => {
                const completedDate = new Date(task.completed_at!);
                const assignedDate = new Date(task.assigned_at);
                const days = Math.floor((completedDate.getTime() - assignedDate.getTime()) / (1000 * 60 * 60 * 24));
                return sum + days;
              }, 0);
              averageCompletionDays = Math.round(totalDays / completedTasks.length);
            }
          }
        }

        userTaskAnalytics.push({
          user_id: userId,
          user_name: userName,
          email: profile.email,
          departments,
          pending_tasks: pendingTasks,
          overdue_tasks: overdueTasks,
          completed_this_week: completedThisWeek,
          completed_this_month: completedThisMonth,
          total_completed: totalCompleted,
          average_completion_days: averageCompletionDays,
          pending_task_details: pendingTaskDetails
        });
      }

      return userTaskAnalytics.sort((a, b) => a.user_name.localeCompare(b.user_name));
    } catch (error) {
      console.error('Error fetching user task analytics:', error);
      throw error;
    }
  }
};