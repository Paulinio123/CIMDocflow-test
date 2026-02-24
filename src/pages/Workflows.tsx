import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useCompany } from "@/hooks/useCompany";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Plus, Edit, Play, Pause, Users, Building2, ArrowRight, Settings, GitBranch, Square, CheckSquare, Trash2, Pencil, Home, ChevronDown, Check } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { WorkflowBuilder } from "@/components/WorkflowBuilder";
import { WorkflowFlowBuilder } from "@/components/WorkflowFlowBuilder";
import { WorkflowSettingsForm } from "@/components/WorkflowSettingsForm";
import { workflowService } from "@/services/workflows";

interface Department {
  id: string;
  name: string;
  description: string;
  workflow_id: string;
}

interface User {
  id: string;
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
}

interface UserDepartment {
  id: string;
  user_id: string;
  department_id: string;
  role: string;
}

interface Workflow {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  departments: Department[];
}

const Workflows = () => {
  const { user } = useAuth();
  const { companyId } = useCompany();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [departmentUsers, setDepartmentUsers] = useState<UserDepartment[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [isCreateWorkflowOpen, setIsCreateWorkflowOpen] = useState(false);
  const [isCreateDepartmentOpen, setIsCreateDepartmentOpen] = useState(false);
  const [isManageUsersOpen, setIsManageUsersOpen] = useState(false);
  const [isRenameDepartmentOpen, setIsRenameDepartmentOpen] = useState(false);
  const [isRenameWorkflowOpen, setIsRenameWorkflowOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [useNewBuilder, setUseNewBuilder] = useState(false);
  const [openWorkflows, setOpenWorkflows] = useState<Record<string, boolean>>({});

  const [newWorkflow, setNewWorkflow] = useState({
    name: "",
    description: "",
  });

  const [newDepartment, setNewDepartment] = useState({
    name: "",
    description: ""
  });

  const [editDepartment, setEditDepartment] = useState({
    name: "",
    description: ""
  });

  const [editWorkflow, setEditWorkflow] = useState({
    name: "",
    description: ""
  });

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState("member");

  useEffect(() => {
    fetchWorkflows();
    fetchUsers();
    fetchDepartmentUsers();
    workflowService.getWorkflows();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('email');

      if (error) throw error;
      setAllUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive"
      });
    }
  };

  const fetchDepartmentUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('user_departments')
        .select('*');

      if (error) throw error;
      setDepartmentUsers(data || []);
    } catch (error) {
      console.error('Error fetching department users:', error);
    }
  };

  const fetchWorkflows = async () => {
    // try {
    //   setLoading(true);
    //   const { data: workflowData, error } = await supabase
    //     .from('workflows')
    //     .select(`
    //       *,
    //       departments (*)
    //     `)
    //     .order('created_at', { ascending: false });

    //   if (error) throw error;

    //   setWorkflows(workflowData || []);
    // } catch (error) {
    //   console.error('Error fetching workflows:', error);
    //   toast({
    //     title: "Error",
    //     description: "Failed to fetch workflows",
    //     variant: "destructive"
    //   });
    // } finally {
    //   setLoading(false);
    // }
    try {
      setLoading(true);

      const workflows = await workflowService.getWorkflows();
      console.log("Workflows:", workflows);
      setWorkflows(workflows || []);

    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to fetch workflows",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }

  };

  const createDepartment = async () => {
    if (!newDepartment.name.trim() || !selectedWorkflow || !companyId) return;

    try {
      const { error } = await supabase
        .from('departments')
        .insert([{
          name: newDepartment.name,
          description: newDepartment.description,
          workflow_id: selectedWorkflow.id,
          company_id: companyId
        }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Department created successfully"
      });

      setNewDepartment({ name: "", description: "" });
      setIsCreateDepartmentOpen(false);
      setSelectedWorkflow(null);
      fetchWorkflows();
    } catch (error) {
      console.error('Error creating department:', error);
      toast({
        title: "Error",
        description: "Failed to create department",
        variant: "destructive"
      });
    }
  };

  const createWorkflow = async () => {
    if (!newWorkflow.name.trim() || !companyId) return;
    try {
      // Create workflow
      const newWorkflowapi = {
        name: newWorkflow.name,
        description: newWorkflow?.description,
        created_by: user?.id,
        company_id: companyId
      };
      const result = await workflowService.createWorkflow(newWorkflowapi);
      console.log("Created workflow:", result);

      toast({
        title: "Success",
        description: "Workflow created successfully"
      });

      setNewWorkflow({ name: "", description: "" });
      setIsCreateWorkflowOpen(false);
      fetchWorkflows();
    } catch (err) {
      console.error("Create error:", err);
      toast({
        title: "Error",
        description: "Failed to create workflow",
        variant: "destructive"
      });
    }
  };

  const toggleWorkflowStatus = async (workflowId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('workflows')
        .update({ is_active: !currentStatus })
        .eq('id', workflowId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Workflow ${!currentStatus ? 'activated' : 'deactivated'}`
      });

      fetchWorkflows();
    } catch (error) {
      console.error('Error updating workflow:', error);
      toast({
        title: "Error",
        description: "Failed to update workflow status",
        variant: "destructive"
      });
    }
  };

  const assignUsersToDepartment = async () => {
    if (selectedUserIds.length === 0 || !selectedDepartment || !companyId) return;

    try {
      const insertData = selectedUserIds.map(userId => ({
        user_id: userId,
        department_id: selectedDepartment.id,
        role: selectedRole,
        company_id: companyId
      }));

      const { error } = await supabase
        .from('user_departments')
        .insert(insertData);

      if (error) throw error;

      toast({
        title: "Success",
        description: `${selectedUserIds.length} user(s) assigned to department successfully`
      });

      setSelectedUserIds([]);
      setSelectedRole("member");
      fetchDepartmentUsers();
    } catch (error) {
      console.error('Error assigning users:', error);
      toast({
        title: "Error",
        description: "Failed to assign users to department",
        variant: "destructive"
      });
    }
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAllAvailableUsers = () => {
    if (!selectedDepartment) return;
    const availableUsers = getAvailableUsers(selectedDepartment.id);
    setSelectedUserIds(availableUsers.map(u => u.user_id));
  };

  const deselectAllUsers = () => {
    setSelectedUserIds([]);
  };

  const removeUserFromDepartment = async (userId: string, departmentId: string) => {
    try {
      const { error } = await supabase
        .from('user_departments')
        .delete()
        .eq('user_id', userId)
        .eq('department_id', departmentId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "User removed from department successfully"
      });

      // Refresh data
      fetchDepartmentUsers();
    } catch (error) {
      console.error('Error removing user:', error);
      toast({
        title: "Error",
        description: "Failed to remove user from department",
        variant: "destructive"
      });
    }
  };

  const getUsersInDepartment = (departmentId: string) => {
    return departmentUsers
      .filter(ud => ud.department_id === departmentId)
      .map(ud => {
        const user = allUsers.find(u => u.user_id === ud.user_id);
        return user ? { ...user, role: ud.role } : null;
      })
      .filter(Boolean);
  };

  const getAvailableUsers = (departmentId: string) => {
    const assignedUserIds = departmentUsers
      .filter(ud => ud.department_id === departmentId)
      .map(ud => ud.user_id);

    return allUsers.filter(user => !assignedUserIds.includes(user.user_id));
  };

  const deleteWorkflow = async (workflowId: string) => {
    try {
      // 1) Block if workflow has departments (explicit requirement)
      const { data: departments, error: deptsError } = await supabase
        .from('departments')
        .select('id')
        .eq('workflow_id', workflowId);
      if (deptsError) throw deptsError;
      if (departments && departments.length > 0) {
        toast({
          title: "Cannot Delete",
          description: "Cannot delete workflow that has departments. Remove all departments first.",
          variant: "destructive"
        });
        return;
      }

      // 2) Clean up any steps and related rules/transitions for this workflow
      const { data: steps, error: stepsError } = await supabase
        .from('workflow_steps')
        .select('id')
        .eq('workflow_id', workflowId);
      if (stepsError) throw stepsError;

      const stepIds = (steps || []).map(s => s.id);
      if (stepIds.length > 0) {
        // Remove rules owned by those steps
        const { error: delOwnedRulesErr } = await supabase
          .from('step_rules')
          .delete()
          .in('step_id', stepIds);
        if (delOwnedRulesErr) throw delOwnedRulesErr;

        // Nullify rules targeting those steps
        const { error: nullifyTargetRulesErr } = await supabase
          .from('step_rules')
          .update({ target_step_id: null })
          .in('target_step_id', stepIds);
        if (nullifyTargetRulesErr) throw nullifyTargetRulesErr;

        // Remove transitions that reference those steps
        const { error: delTransFromErr } = await supabase
          .from('workflow_transitions')
          .delete()
          .in('from_step_id', stepIds);
        if (delTransFromErr) throw delTransFromErr;
        const { error: delTransToErr } = await supabase
          .from('workflow_transitions')
          .delete()
          .in('to_step_id', stepIds);
        if (delTransToErr) throw delTransToErr;

        // Clear fallback step reference on the workflow (if any)
        const { error: clearFallbackStepErr } = await supabase
          .from('workflows')
          .update({ fallback_step_id: null })
          .eq('id', workflowId);
        if (clearFallbackStepErr) throw clearFallbackStepErr;

        // Finally delete those steps
        const { error: deleteStepsErr } = await supabase
          .from('workflow_steps')
          .delete()
          .in('id', stepIds);
        if (deleteStepsErr) throw deleteStepsErr;
      }

      // 3) Check for workflow instances and offer to delete them automatically
      const { data: instances, error: instErr } = await supabase
        .from('workflow_instances')
        .select('id')
        .eq('workflow_id', workflowId);
      if (instErr) throw instErr;
      
      if (instances && instances.length > 0) {
        // Get count of tasks related to these instances
        const instanceIds = instances.map(i => i.id);
        const { data: tasks } = await supabase
          .from('workflow_tasks')
          .select('id')
          .in('workflow_instance_id', instanceIds);

        // Delete tasks first
        if (tasks && tasks.length > 0) {
          const { error: delTasksErr } = await supabase
            .from('workflow_tasks')
            .delete()
            .in('workflow_instance_id', instanceIds);
          if (delTasksErr) throw delTasksErr;
        }

        // Delete instances
        const { error: delInstErr } = await supabase
          .from('workflow_instances')
          .delete()
          .in('id', instanceIds);
        if (delInstErr) throw delInstErr;

        toast({
          title: "Cleaned Up",
          description: `Deleted ${instances.length} workflow instance(s) and ${tasks?.length || 0} task(s).`,
        });
      }

      // 4) Delete the workflow itself
      const { error } = await supabase
        .from('workflows')
        .delete()
        .eq('id', workflowId);
      if (error) throw error;

      toast({
        title: "Success",
        description: "Workflow deleted successfully"
      });

      fetchWorkflows();
    } catch (error) {
      console.error('Error deleting workflow:', error);
      toast({
        title: "Error",
        description: "Failed to delete workflow",
        variant: "destructive"
      });
    }
  };

  const renameDepartment = async () => {
    if (!editDepartment.name.trim() || !selectedDepartment) return;

    try {
      const { error } = await supabase
        .from('departments')
        .update({
          name: editDepartment.name,
          description: editDepartment.description
        })
        .eq('id', selectedDepartment.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Department updated successfully"
      });

      setEditDepartment({ name: "", description: "" });
      setIsRenameDepartmentOpen(false);
      setSelectedDepartment(null);
      fetchWorkflows();
    } catch (error) {
      console.error('Error updating department:', error);
      toast({
        title: "Error",
        description: "Failed to update department",
        variant: "destructive"
      });
    }
  };

  const renameWorkflow = async () => {
    if (!editWorkflow.name.trim() || !selectedWorkflow) return;

    try {
      const { error } = await supabase
        .from('workflows')
        .update({
          name: editWorkflow.name,
          description: editWorkflow.description
        })
        .eq('id', selectedWorkflow.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Workflow updated successfully"
      });

      setEditWorkflow({ name: "", description: "" });
      setIsRenameWorkflowOpen(false);
      setSelectedWorkflow(null);
      fetchWorkflows();
    } catch (error) {
      console.error('Error updating workflow:', error);
      toast({
        title: "Error",
        description: "Failed to update workflow",
        variant: "destructive"
      });
    }
  };

  const deleteDepartment = async (departmentId: string) => {
    try {
      // Check if department has any users assigned
      const { data: users, error: usersError } = await supabase
        .from('user_departments')
        .select('id')
        .eq('department_id', departmentId);

      if (usersError) throw usersError;

      if (users && users.length > 0) {
        toast({
          title: "Cannot Delete",
          description: "Cannot delete department that has users assigned. Remove all users first.",
          variant: "destructive"
        });
        return;
      }

      // Find any steps that use this department
      const { data: steps, error: stepsError } = await supabase
        .from('workflow_steps')
        .select('id')
        .eq('department_id', departmentId);

      if (stepsError) throw stepsError;

      const stepIds = (steps || []).map(s => s.id);

      if (stepIds.length > 0) {
        // 1) Delete workflow_tasks that reference these steps
        const { error: delTasksErr } = await supabase
          .from('workflow_tasks')
          .delete()
          .in('step_id', stepIds);
        if (delTasksErr) console.error('Error deleting workflow tasks:', delTasksErr);

        // 2) Remove rules owned by those steps
        const { error: delOwnedRulesErr } = await supabase
          .from('step_rules')
          .delete()
          .in('step_id', stepIds);
        if (delOwnedRulesErr) throw delOwnedRulesErr;

        // 3) Remove rules targeting those steps
        const { error: delTargetRulesErr } = await supabase
          .from('step_rules')
          .delete()
          .in('target_step_id', stepIds);
        if (delTargetRulesErr) console.error('Error deleting target rules:', delTargetRulesErr);

        // 4) Delete workflow_transitions from/to these steps
        const { error: delFromTransErr } = await supabase
          .from('workflow_transitions')
          .delete()
          .in('from_step_id', stepIds);
        if (delFromTransErr) console.error('Error deleting from transitions:', delFromTransErr);

        const { error: delToTransErr } = await supabase
          .from('workflow_transitions')
          .delete()
          .in('to_step_id', stepIds);
        if (delToTransErr) console.error('Error deleting to transitions:', delToTransErr);

        // 5) Update workflow_instances that reference these steps
        const { error: updateInstancesErr } = await supabase
          .from('workflow_instances')
          .update({ current_step_id: null })
          .in('current_step_id', stepIds);
        if (updateInstancesErr) console.error('Error updating workflow instances:', updateInstancesErr);

        // 6) Delete the steps themselves
        const { error: deleteStepsErr } = await supabase
          .from('workflow_steps')
          .delete()
          .in('id', stepIds);
        if (deleteStepsErr) throw deleteStepsErr;
      }

      // Also clear from workflow fallbacks if set
      const { error: clearFallbackError } = await supabase
        .from('workflows')
        .update({ fallback_department_id: null })
        .eq('fallback_department_id', departmentId);
      if (clearFallbackError) throw clearFallbackError;

      // Delete workflow_tasks assigned to this department
      const { error: delDeptTasksErr } = await supabase
        .from('workflow_tasks')
        .delete()
        .eq('assigned_department_id', departmentId);
      if (delDeptTasksErr) console.error('Error deleting department tasks:', delDeptTasksErr);

      // Clear rules targeting this department directly (if any)
      const { error: clearRuleDeptErr } = await supabase
        .from('step_rules')
        .delete()
        .eq('target_department_id', departmentId);
      if (clearRuleDeptErr) console.error('Error deleting target department rules:', clearRuleDeptErr);

      // Finally delete the department
      const { error } = await supabase
        .from('departments')
        .delete()
        .eq('id', departmentId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Department deleted successfully"
      });

      fetchWorkflows();
      fetchDepartmentUsers();
    } catch (error) {
      console.error('Error deleting department:', error);
      toast({
        title: "Error",
        description: "Failed to delete department",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="dashboard-card rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-xl">
                <Building2 className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Workflow Management</h1>
                <p className="text-muted-foreground text-lg">Design workflows, configure steps, and manage tasks</p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <Home className="h-4 w-4" />
              Back to Home
            </Button>
          </div>
        </div>

        <Tabs defaultValue="workflows" className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="grid w-full grid-cols-3 max-w-[600px] h-12 p-1">
              <TabsTrigger value="workflows" className="flex items-center gap-2 text-sm font-medium">
                <Building2 className="h-4 w-4" />
                Workflows & Departments
              </TabsTrigger>
              <TabsTrigger value="builder" className="flex items-center gap-2 text-sm font-medium">
                <GitBranch className="h-4 w-4" />
                Workflow Builder
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-2 text-sm font-medium">
                <Settings className="h-4 w-4" />
                Workflow Settings
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="workflows" className="space-y-8">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">Workflows & Departments</h2>
              <Button
                onClick={() => setIsCreateWorkflowOpen(true)}
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Workflow
              </Button>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading workflows...</p>
              </div>
            ) : (
              <div className="grid gap-8">
                {workflows.map((workflow) => (
                  <Collapsible 
                    key={workflow.id}
                    open={openWorkflows[workflow.id] ?? false}
                    onOpenChange={(open) => setOpenWorkflows(prev => ({ ...prev, [workflow.id]: open }))}
                  >
                    <Card className="workflow-card">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="flex-1 justify-start p-0 h-auto hover:bg-transparent">
                              <div className="flex items-start gap-3 w-full">
                                <ChevronDown className={`h-5 w-5 mt-1 shrink-0 transition-transform duration-200 ${openWorkflows[workflow.id] ?? false ? '' : '-rotate-90'}`} />
                                <div className="flex-1 text-left">
                                  <CardTitle className="flex items-center gap-3 text-xl">
                                    {workflow.name}
                                    <Badge
                                      variant={workflow.is_active ? "default" : "secondary"}
                                      className={workflow.is_active ? "bg-green-500 hover:bg-green-600" : ""}
                                    >
                                      {workflow.is_active ? "Active" : "Inactive"}
                                    </Badge>
                                  </CardTitle>
                                  <CardDescription className="text-base mt-1">{workflow.description}</CardDescription>
                                </div>
                              </div>
                            </Button>
                          </CollapsibleTrigger>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedWorkflow(workflow);
                                setIsCreateDepartmentOpen(true);
                              }}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add Department
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedWorkflow(workflow);
                                setEditWorkflow({ name: workflow.name, description: workflow.description || "" });
                                setIsRenameWorkflowOpen(true);
                              }}
                            >
                              <Pencil className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleWorkflowStatus(workflow.id, workflow.is_active)}
                            >
                              {workflow.is_active ? (
                                <Pause className="h-4 w-4" />
                              ) : (
                                <Play className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteWorkflow(workflow.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CollapsibleContent>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Building2 className="h-4 w-4" />
                              <span>Departments in this workflow:</span>
                            </div>

                            {workflow.departments.length > 0 ? (
                              <div className="grid gap-3">
                                {workflow.departments.map((dept, index) => {
                                  const deptUsers = getUsersInDepartment(dept.id);
                                  const colorClass = `dept-card-${(index % 6) + 1}`;
                                  return (
                                    <div key={dept.id} className={`${colorClass} rounded-xl p-5 border-2 transition-all duration-300 hover:shadow-lg hover:-translate-y-1`}>
                                      <div className="flex justify-between items-start mb-3">
                                        <div>
                                          <h4 className="font-semibold flex items-center gap-3 text-lg">
                                            <span className="bg-current text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold shadow-md">
                                              {index + 1}
                                            </span>
                                            {dept.name}
                                          </h4>
                                          <p className="text-sm opacity-80 mt-1 ml-11">{dept.description}</p>
                                        </div>
                                        <div className="flex gap-2">
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                              setSelectedDepartment(dept);
                                              setEditDepartment({ name: dept.name, description: dept.description });
                                              setIsRenameDepartmentOpen(true);
                                            }}
                                          >
                                            <Pencil className="h-4 w-4 mr-1" />
                                            Edit
                                          </Button>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                              setSelectedDepartment(dept);
                                              setSelectedUserIds([]);
                                              setSelectedRole("member");
                                              setIsManageUsersOpen(true);
                                            }}
                                          >
                                            <Users className="h-4 w-4 mr-1" />
                                            Users ({deptUsers.length})
                                          </Button>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => deleteDepartment(dept.id)}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      </div>

                                      {deptUsers.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-3 ml-11">
                                          {deptUsers.map((user: any) => (
                                            <Badge key={user.id} className="bg-white/70 text-current border-current/30 hover:bg-white/90 transition-colors text-xs">
                                              {user.first_name && user.last_name
                                                ? `${user.first_name} ${user.last_name}`
                                                : user.email
                                              } ({user.role})
                                            </Badge>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground bg-muted p-4 rounded-lg text-center">
                                No departments yet. Click "Add Department" to create the first department in this workflow.
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                ))}

                {workflows.length === 0 && (
                  <Card>
                    <CardContent className="text-center py-8">
                      <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No workflows yet</h3>
                      <p className="text-muted-foreground mb-4">Create your first workflow to get started</p>
                      <Button onClick={() => setIsCreateWorkflowOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create First Workflow
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="builder" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Workflow Builder</h2>
              <p className="text-muted-foreground">Design decision steps, department steps, and end steps</p>
            </div>

            {workflows.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Label htmlFor="workflow-select">Select Workflow to Configure:</Label>
                  <Select
                    value={selectedWorkflow?.id || ''}
                    onValueChange={(value) => {
                      const workflow = workflows.find(w => w.id === value);
                      setSelectedWorkflow(workflow || null);
                    }}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Choose a workflow" />
                    </SelectTrigger>
                    <SelectContent>
                      {workflows.map((workflow) => (
                        <SelectItem key={workflow.id} value={workflow.id}>
                          {workflow.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedWorkflow ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <Button
                        variant="outline"
                        onClick={() => setUseNewBuilder(!useNewBuilder)}
                      >
                        {useNewBuilder ? 'Use Original Builder' : 'Use Visual Flow Builder'}
                      </Button>
                      {useNewBuilder && (
                        <div className="text-sm text-muted-foreground">
                          ⚡ New Visual Flow Builder - Easily revert to original if needed
                        </div>
                      )}
                    </div>
                    {useNewBuilder ? (
                      <WorkflowFlowBuilder
                        workflowId={selectedWorkflow.id}
                        onBack={() => setUseNewBuilder(false)}
                      />
                    ) : (
                      <WorkflowBuilder workflowId={selectedWorkflow.id} />
                    )}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="flex items-center justify-center h-32 text-muted-foreground">
                      Select a workflow to configure its steps and rules
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <GitBranch className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No workflows to configure</h3>
                  <p className="text-muted-foreground mb-4">Create a workflow first to use the workflow builder</p>
                  <Button onClick={() => setIsCreateWorkflowOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Workflow
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Workflow Settings</h2>
              <p className="text-muted-foreground">Configure fallback steps and other workflow settings</p>
            </div>

            {workflows.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Label htmlFor="settings-workflow-select">Select Workflow to Configure:</Label>
                  <Select
                    value={selectedWorkflow?.id || ''}
                    onValueChange={(value) => {
                      const workflow = workflows.find(w => w.id === value);
                      setSelectedWorkflow(workflow || null);
                    }}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Choose a workflow" />
                    </SelectTrigger>
                    <SelectContent>
                      {workflows.map((workflow) => (
                        <SelectItem key={workflow.id} value={workflow.id}>
                          {workflow.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedWorkflow ? (
                  <WorkflowSettingsForm workflowId={selectedWorkflow.id} />
                ) : (
                  <Card>
                    <CardContent className="flex items-center justify-center h-32 text-muted-foreground">
                      Select a workflow to configure its settings
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No workflows to configure</h3>
                  <p className="text-muted-foreground mb-4">Create a workflow first to access settings</p>
                  <Button onClick={() => setIsCreateWorkflowOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Workflow
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Create Workflow Dialog */}
        <Dialog open={isCreateWorkflowOpen} onOpenChange={setIsCreateWorkflowOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Workflow</DialogTitle>
              <DialogDescription>
                Create a workflow and then add departments to define the process flow.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="workflow-name">Name</Label>
                <Input
                  id="workflow-name"
                  value={newWorkflow.name}
                  onChange={(e) => setNewWorkflow({ ...newWorkflow, name: e.target.value })}
                  placeholder="Document Processing Workflow"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="workflow-description">Description</Label>
                <Textarea
                  id="workflow-description"
                  value={newWorkflow.description}
                  onChange={(e) => setNewWorkflow({ ...newWorkflow, description: e.target.value })}
                  placeholder="Describe what this workflow does..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateWorkflowOpen(false)}>
                Cancel
              </Button>
              <Button onClick={createWorkflow}>Create Workflow</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Department Dialog */}
        <Dialog open={isCreateDepartmentOpen} onOpenChange={setIsCreateDepartmentOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add Department to Workflow</DialogTitle>
              <DialogDescription>
                {selectedWorkflow && `Add a new department to "${selectedWorkflow.name}" workflow.`}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="dept-name">Department Name</Label>
                <Input
                  id="dept-name"
                  value={newDepartment.name}
                  onChange={(e) => setNewDepartment({ ...newDepartment, name: e.target.value })}
                  placeholder="HR Department"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="dept-description">Description</Label>
                <Textarea
                  id="dept-description"
                  value={newDepartment.description}
                  onChange={(e) => setNewDepartment({ ...newDepartment, description: e.target.value })}
                  placeholder="Handles human resources processes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDepartmentOpen(false)}>
                Cancel
              </Button>
              <Button onClick={createDepartment}>Add Department</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Manage Users Dialog */}
        <Dialog open={isManageUsersOpen} onOpenChange={setIsManageUsersOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Manage Department Users</DialogTitle>
              <DialogDescription>
                {selectedDepartment && `Manage users in "${selectedDepartment.name}" department.`}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              {/* Current Users Section */}
              {selectedDepartment && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Current Users</h4>
                  {getUsersInDepartment(selectedDepartment.id).length > 0 ? (
                    <div className="space-y-2">
                      {getUsersInDepartment(selectedDepartment.id).map((user: any) => (
                        <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <div>
                              <p className="font-medium">
                                {user.first_name && user.last_name
                                  ? `${user.first_name} ${user.last_name}`
                                  : user.email
                                }
                              </p>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {user.role}
                            </Badge>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeUserFromDepartment(user.user_id, selectedDepartment.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg text-center">
                      No users assigned to this department yet.
                    </p>
                  )}
                </div>
              )}

              {/* Add Users Section */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium">Add Users</h4>
                  {selectedDepartment && getAvailableUsers(selectedDepartment.id).length > 0 && (
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={selectAllAvailableUsers}
                        className="text-xs h-7"
                      >
                        Select All
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={deselectAllUsers}
                        className="text-xs h-7"
                        disabled={selectedUserIds.length === 0}
                      >
                        Clear
                      </Button>
                    </div>
                  )}
                </div>
                
                {selectedDepartment && getAvailableUsers(selectedDepartment.id).length > 0 ? (
                  <ScrollArea className="h-[200px] border rounded-lg p-2">
                    <div className="space-y-1">
                      {getAvailableUsers(selectedDepartment.id).map((user) => (
                        <div 
                          key={user.id} 
                          className={`flex items-center gap-3 p-2 rounded-md cursor-pointer hover:bg-muted transition-colors ${
                            selectedUserIds.includes(user.user_id) ? 'bg-muted' : ''
                          }`}
                          onClick={() => toggleUserSelection(user.user_id)}
                        >
                          <Checkbox 
                            checked={selectedUserIds.includes(user.user_id)}
                            onCheckedChange={() => toggleUserSelection(user.user_id)}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {user.first_name && user.last_name
                                ? `${user.first_name} ${user.last_name}`
                                : user.email
                              }
                            </p>
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg text-center">
                    No more users available to add.
                  </p>
                )}

                {selectedUserIds.length > 0 && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-primary" />
                    <span>{selectedUserIds.length} user(s) selected</span>
                  </div>
                )}

                <div className="grid gap-2">
                  <Label htmlFor="role-select">Role for selected users</Label>
                  <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="member">Member</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsManageUsersOpen(false)}>
                Close
              </Button>
              <Button onClick={assignUsersToDepartment} disabled={selectedUserIds.length === 0}>
                <Plus className="h-4 w-4 mr-2" />
                Add {selectedUserIds.length > 0 ? `${selectedUserIds.length} User(s)` : 'Users'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Rename Department Dialog */}
        <Dialog open={isRenameDepartmentOpen} onOpenChange={setIsRenameDepartmentOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit Department</DialogTitle>
              <DialogDescription>
                {selectedDepartment && `Update the name and description of "${selectedDepartment.name}" department.`}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-dept-name">Department Name</Label>
                <Input
                  id="edit-dept-name"
                  value={editDepartment.name}
                  onChange={(e) => setEditDepartment({ ...editDepartment, name: e.target.value })}
                  placeholder="HR Department"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-dept-description">Description</Label>
                <Textarea
                  id="edit-dept-description"
                  value={editDepartment.description}
                  onChange={(e) => setEditDepartment({ ...editDepartment, description: e.target.value })}
                  placeholder="Handles human resources processes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRenameDepartmentOpen(false)}>
                Cancel
              </Button>
              <Button onClick={renameDepartment}>Update Department</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Rename Workflow Dialog */}
        <Dialog open={isRenameWorkflowOpen} onOpenChange={setIsRenameWorkflowOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit Workflow</DialogTitle>
              <DialogDescription>
                {selectedWorkflow && `Update the name and description of "${selectedWorkflow.name}" workflow.`}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-workflow-name">Workflow Name</Label>
                <Input
                  id="edit-workflow-name"
                  value={editWorkflow.name}
                  onChange={(e) => setEditWorkflow({ ...editWorkflow, name: e.target.value })}
                  placeholder="Invoice Approval"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-workflow-description">Description</Label>
                <Textarea
                  id="edit-workflow-description"
                  value={editWorkflow.description}
                  onChange={(e) => setEditWorkflow({ ...editWorkflow, description: e.target.value })}
                  placeholder="Handles invoice approval processes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRenameWorkflowOpen(false)}>
                Cancel
              </Button>
              <Button onClick={renameWorkflow}>Update Workflow</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default Workflows;