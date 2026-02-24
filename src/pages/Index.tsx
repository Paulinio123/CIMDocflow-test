import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FileText, Users, CheckCircle, Clock, XCircle, Settings, Building, FolderKanban, AlertCircle, BarChart } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCompany } from "@/hooks/useCompany";
import { MyTasks } from "@/components/MyTasks";
import { AdviceRequestsList } from "@/components/AdviceRequestsList";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { AppHeader } from "@/components/AppHeader";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useState, useEffect } from "react";
import { taskService } from "@/services/tasks";
import { departmentService } from "@/services/departments";
import { workflowService } from "@/services/workflows";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { getDocumentDisplayName } from "@/utils/fieldMapper";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { SystemAnnouncementDialog } from "@/components/SystemAnnouncementDialog";
const Index = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    isAdmin
  } = useAdminRole();
  const {
    user
  } = useAuth();
  const {
    isSuperAdmin,
    isCompanyAdmin,
    companyId
  } = useCompany();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [deepLinkAdviceId, setDeepLinkAdviceId] = useState<string | null>(null);

  // Show admin cards for Super Admins OR Company Admins
  const showAdminCards = isAdmin || isCompanyAdmin;
  const [expandedSegments, setExpandedSegments] = useState<Set<string>>(new Set());
  const [userStats, setUserStats] = useState({
    pendingTasks: 0,
    completedToday: 0,
    totalWorkflows: 0,
    userDepartments: [] as string[],
    pendingAdviceCount: 0
  });
  const [pendingByWorkflow, setPendingByWorkflow] = useState<{ workflowId: string; workflowName: string; count: number }[]>([]);
  const [selectedDashboardWorkflow, setSelectedDashboardWorkflow] = useState<string | undefined>(undefined);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  useEffect(() => {
    loadUserStats();
    loadRecentActivities();
  }, [user, companyId]);

  // Handle deep link for advice requests
  useEffect(() => {
    const adviceRequestId = searchParams.get('adviceRequest');
    if (adviceRequestId && user) {
      console.log('Deep link: Opening advice request', adviceRequestId);
      setDeepLinkAdviceId(adviceRequestId);
      setActiveTab('advice');
      // Clear the URL parameter after processing
      searchParams.delete('adviceRequest');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, user]);
  const loadRecentActivities = async () => {
    if (!user) return;
    try {
      // Get recent completed workflow tasks for user's departments
      const recentTasks = await taskService.getRecentCompletedTasksForUser(user.id, 10);
      const completedActivities = recentTasks.filter(task => task.action_taken !== 'request_advice').map(task => {
        const documentData = task.workflow_instance?.document_data as any;

        // Use unified field mapper for consistent display name
        const displayName = getDocumentDisplayName(documentData);

        // Get user name who completed the task
        const profile = (task as any).completed_by_profile;
        const completedByName = profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.email : 'Unknown';
        return {
          id: task.workflow_instance_id,
          type: task.action_taken,
          description: displayName,
          department: task.assigned_department?.name || 'Unknown',
          completed_at: task.completed_at,
          workflow_name: task.workflow_instance?.workflow_id || 'Unknown Workflow',
          completed_by: completedByName
        };
      });

      // Get recent new workflow instances (new documents)
      const {
        data: recentInstances,
        error: instancesError
      } = await supabase.from('workflow_instances').select(`
          id,
          document_data,
          started_at,
          workflows(name)
        `).order('started_at', {
        ascending: false
      }).limit(5);
      if (instancesError) {
        console.error('Error loading recent instances:', instancesError);
      }
      const newDocumentActivities = (recentInstances || []).map(instance => {
        const documentData = instance.document_data as any;
        const documentName = documentData?.fields?.find((f: any) => f.name === 'Factuurnummer')?.value || documentData?.fields?.find((f: any) => f.name === 'FileName')?.value || 'Document';
        return {
          id: instance.id,
          type: 'new_document',
          description: `New: ${documentName}`,
          department: instance.workflows?.name || 'Unknown',
          completed_at: instance.started_at,
          workflow_name: instance.workflows?.name || 'Unknown Workflow'
        };
      });

      // Load pending advice requests for current user
      const {
        data: pendingAdvice,
        error: adviceError
      } = await supabase.from('advice_requests').select('id, created_at, workflow_instance_id, advisor_user_id, status').eq('advisor_user_id', user.id).eq('status', 'pending').order('created_at', {
        ascending: false
      }).limit(5);
      if (adviceError) {
        console.error('Error loading advice requests:', adviceError);
      }
      let instancesById: Record<string, any> = {};
      if (pendingAdvice && pendingAdvice.length) {
        const {
          data: adviceInstances,
          error: adviceInstancesError
        } = await supabase.from('workflow_instances').select('id, document_data, started_at, workflows(name)').in('id', pendingAdvice.map((a: any) => a.workflow_instance_id));
        if (adviceInstancesError) {
          console.error('Error loading advice instances:', adviceInstancesError);
        }
        instancesById = Object.fromEntries((adviceInstances || []).map((i: any) => [i.id, i]));
      }
      const adviceActivities = (pendingAdvice || []).map((req: any) => {
        const instance = instancesById[req.workflow_instance_id] || {};
        const documentData = instance.document_data as any;
        const documentName = documentData?.fields?.find((f: any) => f.name === 'Factuurnummer')?.value || documentData?.fields?.find((f: any) => f.name === 'FileName')?.value || 'Document';
        return {
          id: req.workflow_instance_id,
          type: 'request_advice',
          description: `${documentName} ready for advice`,
          department: instance.workflows?.name || 'Advice',
          completed_at: req.created_at,
          workflow_name: instance.workflows?.name || 'Unknown Workflow'
        };
      });

      // Combine and sort by date
      const allActivities = [...completedActivities, ...newDocumentActivities, ...adviceActivities].sort((a, b) => new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()).slice(0, 10);
      setRecentActivities(allActivities);
    } catch (error) {
      console.error('Error loading recent activities:', error);
    }
  };
  const loadUserStats = async () => {
    if (!user) {
      console.log('📊 Dashboard - No user found, skipping stats load');
      return;
    }
    console.log('📊 Dashboard - Loading stats for user:', user.id);
    try {
      // Get user departments
      const userDepts = await departmentService.getUserDepartments(user.id);
      const departmentNames = userDepts.map(ud => ud.departments?.name || 'Unknown');
      console.log('📊 Dashboard - User departments:', departmentNames);

      // Get pending tasks count
      const pendingTasksCount = await taskService.getPendingTasksCountByUser(user.id);

      // Get pending tasks per workflow
      const perWorkflow = await taskService.getPendingTasksCountByWorkflow(user.id);
      setPendingByWorkflow(perWorkflow);

      // Get completed tasks today
      const completedTodayCount = await taskService.getCompletedTodayCount(user.id);
      console.log('📊 Dashboard - Completed today count:', completedTodayCount);

      // Get total workflows
      const workflows = await workflowService.getActiveWorkflows();
      console.log('📊 Dashboard - Total workflows:', workflows.length);

      // Get pending advice requests count - only count those where task is still pending
      const { data: pendingAdviceData } = await supabase
        .from('advice_requests')
        .select(`
          id,
          workflow_tasks:task_id (status),
          workflow_instances:workflow_instance_id (status)
        `)
        .eq('advisor_user_id', user.id)
        .eq('status', 'pending');
      
      // Filter to only count advice requests where both task and instance are still active
      const activeAdviceCount = (pendingAdviceData || []).filter(req => {
        const task = req.workflow_tasks as any;
        const instance = req.workflow_instances as any;
        return task?.status === 'pending' && instance?.status === 'active';
      }).length;

      const newStats = {
        pendingTasks: pendingTasksCount || 0,
        completedToday: completedTodayCount || 0,
        totalWorkflows: workflows.length || 0,
        userDepartments: departmentNames,
        pendingAdviceCount: activeAdviceCount
      };
      console.log('📊 Dashboard - Setting user stats:', newStats);
      setUserStats(newStats);
    } catch (error) {
      console.error('📊 Dashboard - Error loading user stats:', error);
      console.error('📊 Dashboard - Error details:', error.message);
      // Set default values on error to prevent UI issues
      setUserStats({
        pendingTasks: 0,
        completedToday: 0,
        totalWorkflows: 0,
        userDepartments: [],
        pendingAdviceCount: 0
      });
    }
  };
  return (
    <SidebarProvider defaultOpen={true}>
      <SystemAnnouncementDialog />
      <div className="flex min-h-screen w-full">
        <DashboardSidebar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          pendingAdviceCount={userStats.pendingAdviceCount} 
        />
        <main className="flex-1 bg-background p-3 sm:p-4 md:p-6 overflow-auto">
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 md:space-y-8">
            {/* App Header with Company Switcher */}
            <AppHeader className="bg-cyan-50" />

            {/* Main Content - Tabs controlled by sidebar */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6 md:space-y-8">
          <TabsContent value="dashboard" className="space-y-4 sm:space-y-6 md:space-y-8 mt-0">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-6 animate-stagger">
              <Card className="stat-card cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/workflows')}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 md:pb-3 p-3 md:p-6">
                  <CardTitle className="text-xs sm:text-sm font-semibold text-muted-foreground">
                    Active Workflows
                  </CardTitle>
                  <div className="p-1.5 md:p-2 bg-blue-100 rounded-lg">
                    <FileText className="h-4 w-4 md:h-5 md:w-5 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent className="p-3 md:p-6 pt-0">
                  <div className="text-2xl md:text-3xl font-bold text-foreground">{userStats.totalWorkflows}</div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 hidden sm:block">
                    Available workflows
                  </p>
                </CardContent>
              </Card>
              
              {pendingByWorkflow.length > 0 ? (
                pendingByWorkflow.map((pw) => (
                  <Card key={pw.workflowId} className="stat-card cursor-pointer hover:shadow-lg transition-shadow" onClick={() => {
                    setSelectedDashboardWorkflow(pw.workflowId);
                    setActiveTab('my-tasks');
                  }}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 md:pb-3 p-3 md:p-6">
                      <CardTitle className="text-xs sm:text-sm font-semibold text-muted-foreground">
                        {pw.workflowName}
                      </CardTitle>
                      <div className="p-1.5 md:p-2 bg-orange-100 rounded-lg">
                        <Clock className="h-4 w-4 md:h-5 md:w-5 text-orange-600" />
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 md:p-6 pt-0">
                      <div className="text-2xl md:text-3xl font-bold text-foreground">{pw.count}</div>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1 hidden sm:block">
                        Pending tasks
                      </p>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="stat-card">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 md:pb-3 p-3 md:p-6">
                    <CardTitle className="text-xs sm:text-sm font-semibold text-muted-foreground">
                      Pending Tasks
                    </CardTitle>
                    <div className="p-1.5 md:p-2 bg-orange-100 rounded-lg">
                      <Clock className="h-4 w-4 md:h-5 md:w-5 text-orange-600" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 md:p-6 pt-0">
                    <div className="text-2xl md:text-3xl font-bold text-foreground">0</div>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1 hidden sm:block">
                      No pending tasks
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 animate-stagger" style={{
            animationDelay: '200ms'
          }}>
              <Card className="dashboard-card">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-semibold">Recent Activity</CardTitle>
                  <CardDescription className="text-base">Latest workflow updates by category</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {recentActivities.length > 0 || true ? <>
                      {/* Approved Documents */}
                      <div className="space-y-2 animate-fade-in">
                        <button onClick={() => {
                      const newSet = new Set(expandedSegments);
                      if (newSet.has('approved')) {
                        newSet.delete('approved');
                      } else {
                        newSet.add('approved');
                      }
                      setExpandedSegments(newSet);
                    }} className="w-full flex items-center gap-2 p-3 rounded-lg hover:bg-green-50/50 transition-colors border border-green-200 cursor-pointer">
                          <div className="bg-green-100 p-1.5 rounded-lg">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                          <h3 className="text-sm font-semibold text-foreground">Approved Documents</h3>
                          <Badge className="bg-green-500 text-white text-xs px-2 py-0.5 border-0">
                            {recentActivities.filter(a => a.type === 'approve').length}
                          </Badge>
                        </button>
                        {expandedSegments.has('approved') && <div className="space-y-2 ml-4">
                            {recentActivities.filter(a => a.type === 'approve').length > 0 ? recentActivities.filter(a => a.type === 'approve').map(activity => <div key={activity.id} className="p-2 rounded-lg hover:bg-green-50/50 transition-colors cursor-pointer border-l-2 border-green-200">
                                  <p className="text-sm font-medium text-foreground">{activity.description}</p>
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                                    <p className="text-xs text-muted-foreground">{activity.department}</p>
                                    {activity.completed_by && <>
                                        <span className="text-xs text-muted-foreground">•</span>
                                        <p className="text-xs text-muted-foreground">by {activity.completed_by}</p>
                                      </>}
                                    {activity.completed_at && <>
                                        <span className="text-xs text-muted-foreground">•</span>
                                        <p className="text-xs text-muted-foreground">{format(new Date(activity.completed_at), 'dd MMM yyyy HH:mm')}</p>
                                      </>}
                                  </div>
                                </div>) : <p className="text-sm text-muted-foreground p-2">No approved documents</p>}
                          </div>}
                      </div>

                      {/* Declined Documents */}
                      <div className="space-y-2 animate-fade-in">
                        <button onClick={() => {
                      const newSet = new Set(expandedSegments);
                      if (newSet.has('declined')) {
                        newSet.delete('declined');
                      } else {
                        newSet.add('declined');
                      }
                      setExpandedSegments(newSet);
                    }} className="w-full flex items-center gap-2 p-3 rounded-lg hover:bg-red-50/50 transition-colors border border-red-200 cursor-pointer">
                          <div className="bg-red-100 p-1.5 rounded-lg">
                            <XCircle className="h-4 w-4 text-red-600" />
                          </div>
                          <h3 className="text-sm font-semibold text-foreground">Declined Documents</h3>
                          <Badge className="bg-red-500 text-white text-xs px-2 py-0.5 border-0">
                            {recentActivities.filter(a => a.type === 'decline').length}
                          </Badge>
                        </button>
                        {expandedSegments.has('declined') && <div className="space-y-2 ml-4">
                            {recentActivities.filter(a => a.type === 'decline').length > 0 ? recentActivities.filter(a => a.type === 'decline').map(activity => <div key={activity.id} className="p-2 rounded-lg hover:bg-red-50/50 transition-colors cursor-pointer border-l-2 border-red-200">
                                  <p className="text-sm font-medium text-foreground">{activity.description}</p>
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                                    <p className="text-xs text-muted-foreground">{activity.department}</p>
                                    {activity.completed_by && <>
                                        <span className="text-xs text-muted-foreground">•</span>
                                        <p className="text-xs text-muted-foreground">by {activity.completed_by}</p>
                                      </>}
                                    {activity.completed_at && <>
                                        <span className="text-xs text-muted-foreground">•</span>
                                        <p className="text-xs text-muted-foreground">{format(new Date(activity.completed_at), 'dd MMM yyyy HH:mm')}</p>
                                      </>}
                                  </div>
                                </div>) : <p className="text-sm text-muted-foreground p-2">No declined documents</p>}
                          </div>}
                      </div>

                      {/* Documents Ready for Advice */}
                      <div className="space-y-2 animate-fade-in">
                        <button onClick={() => {
                      const newSet = new Set(expandedSegments);
                      if (newSet.has('advice')) {
                        newSet.delete('advice');
                      } else {
                        newSet.add('advice');
                      }
                      setExpandedSegments(newSet);
                    }} className="w-full flex items-center gap-2 p-3 rounded-lg hover:bg-yellow-50/50 transition-colors border border-yellow-200 cursor-pointer">
                          <div className="bg-yellow-100 p-1.5 rounded-lg">
                            <AlertCircle className="h-4 w-4 text-yellow-600" />
                          </div>
                          <h3 className="text-sm font-semibold text-foreground">Ready for Advice</h3>
                          <Badge className="bg-yellow-500 text-white text-xs px-2 py-0.5 border-0">
                            {recentActivities.filter(a => a.type === 'request_advice').length}
                          </Badge>
                        </button>
                        {expandedSegments.has('advice') && <div className="space-y-2 ml-4">
                            {recentActivities.filter(a => a.type === 'request_advice').length > 0 ? recentActivities.filter(a => a.type === 'request_advice').map(activity => <div key={activity.id} onClick={() => navigate(`/invoice/${activity.id}`)} className="p-2 rounded-lg hover:bg-yellow-50/50 transition-colors cursor-pointer border-l-2 border-yellow-200">
                                  <p className="text-sm text-foreground">{activity.description}</p>
                                  <p className="text-xs text-muted-foreground mt-1">{activity.department}</p>
                                </div>) : <p className="text-sm text-muted-foreground p-2">No documents ready for advice</p>}
                          </div>}
                      </div>

                      {/* New Documents */}
                      <div className="space-y-2 animate-fade-in">
                        <button onClick={() => {
                      const newSet = new Set(expandedSegments);
                      if (newSet.has('new')) {
                        newSet.delete('new');
                      } else {
                        newSet.add('new');
                      }
                      setExpandedSegments(newSet);
                    }} className="w-full flex items-center gap-2 p-3 rounded-lg hover:bg-blue-50/50 transition-colors border border-blue-200 cursor-pointer">
                          <div className="bg-blue-100 p-1.5 rounded-lg">
                            <FileText className="h-4 w-4 text-blue-600" />
                          </div>
                          <h3 className="text-sm font-semibold text-foreground">New Documents</h3>
                          <Badge className="bg-blue-500 text-white text-xs px-2 py-0.5 border-0">
                            {recentActivities.filter(a => a.type === 'new_document').length}
                          </Badge>
                        </button>
                        {expandedSegments.has('new') && <div className="space-y-2 ml-4">
                            {recentActivities.filter(a => a.type === 'new_document').length > 0 ? recentActivities.filter(a => a.type === 'new_document').map(activity => <div key={activity.id} className="p-2 rounded-lg hover:bg-blue-50/50 transition-colors cursor-pointer border-l-2 border-blue-200">
                                  <p className="text-sm text-foreground">{activity.description}</p>
                                  <p className="text-xs text-muted-foreground mt-1">{activity.department}</p>
                                </div>) : <p className="text-sm text-muted-foreground p-2">No new documents</p>}
                          </div>}
                      </div>
                    </> : <div className="text-center py-12 animate-fade-in">
                      <div className="bg-muted/50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                        <FileText className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <p className="text-sm font-medium text-foreground mb-1">No recent activity</p>
                      <p className="text-xs text-muted-foreground">Activity will appear here once you start working on tasks</p>
                    </div>}
                </CardContent>
              </Card>

              <Card className="dashboard-card">
                <CardHeader className="pb-3 md:pb-4">
                  <CardTitle className="text-lg md:text-xl font-semibold">Quick Actions</CardTitle>
                  <CardDescription className="text-sm md:text-base">Common workflow tasks</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2 sm:gap-4">
                    {(isAdmin || isCompanyAdmin) && <Card className="action-card-admin" onClick={() => navigate('/admin-workflows')}>
                        <CardContent className="p-3 sm:p-6 text-center">
                          <div className="p-2 sm:p-3 bg-[hsl(var(--action-admin-icon))] rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                            <FolderKanban className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                          </div>
                          <p className="font-semibold text-xs sm:text-base">Workflow Management</p>
                          <p className="text-[10px] sm:text-xs opacity-80 mt-1 hidden sm:block">View all documents</p>
                        </CardContent>
                      </Card>}
                    <Card className="action-card-workflow" onClick={() => navigate('/workflows')}>
                      <CardContent className="p-3 sm:p-6 text-center">
                        <div className="p-2 sm:p-3 bg-[hsl(var(--action-workflow-icon))] rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                          <Settings className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <p className="font-semibold text-xs sm:text-base">Manage Workflows</p>
                        <p className="text-[10px] sm:text-xs opacity-80 mt-1 hidden sm:block">Configure processes</p>
                      </CardContent>
                    </Card>
                    {showAdminCards && <>
                        <Card className="action-card-admin" onClick={() => navigate('/user-management')}>
                          <CardContent className="p-3 sm:p-6 text-center">
                            <div className="p-2 sm:p-3 bg-[hsl(var(--action-users-icon))] rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                              <Users className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </div>
                            <p className="font-semibold text-xs sm:text-base">User Management</p>
                            <p className="text-[10px] sm:text-xs opacity-80 mt-1 hidden sm:block">Admin controls</p>
                          </CardContent>
                        </Card>
                        <Card className="action-card-admin" onClick={() => navigate('/settings')}>
                          <CardContent className="p-3 sm:p-6 text-center">
                            <div className="p-2 sm:p-3 bg-[hsl(var(--action-settings-icon))] rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                              <Settings className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </div>
                            <p className="font-semibold text-xs sm:text-base">Settings</p>
                            <p className="text-[10px] sm:text-xs opacity-80 mt-1 hidden sm:block">System configuration</p>
                          </CardContent>
                        </Card>
                      </>}
                    {isSuperAdmin && <Card className="action-card-admin" onClick={() => navigate('/companies')}>
                        <CardContent className="p-3 sm:p-6 text-center">
                          <div className="p-2 sm:p-3 bg-[hsl(var(--action-companies-icon))] rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                            <Building className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                          </div>
                          <p className="font-semibold text-xs sm:text-base">Bedrijven Beheren</p>
                          <p className="text-[10px] sm:text-xs opacity-80 mt-1 hidden sm:block">Companies aanmaken</p>
                        </CardContent>
                      </Card>}
                    <Card className="action-card-analytics" onClick={() => setActiveTab("analytics")}>
                      <CardContent className="p-3 sm:p-6 text-center">
                        <div className="p-2 sm:p-3 bg-[hsl(var(--action-analytics-icon))] rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                          <BarChart className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <p className="font-semibold text-xs sm:text-base">View Analytics</p>
                        <p className="text-[10px] sm:text-xs opacity-80 mt-1 hidden sm:block">Performance insights</p>
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="my-tasks" className="space-y-4 md:space-y-6">
            <MyTasks onBackToDashboard={() => setActiveTab('dashboard')} defaultWorkflowId={selectedDashboardWorkflow} />
          </TabsContent>

          <TabsContent value="advice" className="space-y-4 md:space-y-6">
            <AdviceRequestsList deepLinkAdviceId={deepLinkAdviceId} onDeepLinkHandled={() => setDeepLinkAdviceId(null)} />
          </TabsContent>
        </Tabs>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};
export default Index;