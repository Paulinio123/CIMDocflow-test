import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { BarChart, TrendingUp, Clock, CheckCircle, Users, FileText, Calendar, Activity, AlertTriangle, UserCheck, Target, Award, Timer } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { analyticsService, AnalyticsData, UserTaskAnalytics } from "@/services/analytics";
import { useToast } from "@/hooks/use-toast";

export const AnalyticsDashboard = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [userTaskAnalytics, setUserTaskAnalytics] = useState<UserTaskAnalytics[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [userAnalyticsLoading, setUserAnalyticsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadAnalyticsData();
    loadUserAnalytics();
  }, []);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      const data = await analyticsService.getAnalyticsData();
      setAnalyticsData(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
      toast({
        title: "Error loading analytics",
        description: "Failed to load analytics data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUserAnalytics = async () => {
    try {
      setUserAnalyticsLoading(true);
      const userData = await analyticsService.getUserTaskAnalytics();
      setUserTaskAnalytics(userData);
    } catch (error) {
      console.error('Error loading user analytics:', error);
      toast({
        title: "Error loading user analytics",
        description: "Failed to load user task data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUserAnalyticsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-muted-foreground">No analytics data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <Tabs defaultValue="overview" className="space-y-8">
        <div className="flex justify-center">
          <TabsList className="grid w-full grid-cols-4 max-w-[600px] h-12 p-1">
            <TabsTrigger value="overview" className="text-sm font-medium">Overview</TabsTrigger>
            <TabsTrigger value="users" className="text-sm font-medium">User Performance</TabsTrigger>
            <TabsTrigger value="pending" className="text-sm font-medium">Pending Tasks</TabsTrigger>
            <TabsTrigger value="documents" className="text-sm font-medium">Documents</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-8">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="stat-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground">Total Workflows</p>
                    <p className="text-3xl font-bold text-foreground">{analyticsData.totalWorkflows}</p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-xl">
                    <FileText className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stat-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground">Active Workflows</p>
                    <p className="text-3xl font-bold text-foreground">{analyticsData.activeWorkflows}</p>
                  </div>
                  <div className="p-3 bg-orange-100 rounded-xl">
                    <Activity className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stat-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground">Pending Tasks</p>
                    <p className="text-3xl font-bold text-foreground">{analyticsData.pendingTasks}</p>
                  </div>
                  <div className="p-3 bg-yellow-100 rounded-xl">
                    <Clock className="h-6 w-6 text-yellow-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stat-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground">Completed Tasks</p>
                    <p className="text-3xl font-bold text-foreground">{analyticsData.completedTasks}</p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-xl">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
        </div>

        {/* Time-based Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Approved This Week</p>
                  <p className="text-2xl font-bold">{analyticsData.approvedThisWeek}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Approved This Month</p>
                  <p className="text-2xl font-bold">{analyticsData.approvedThisMonth}</p>
                </div>
                <Calendar className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Completed This Week</p>
                  <p className="text-2xl font-bold">{analyticsData.completedThisWeek}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Completed This Month</p>
                  <p className="text-2xl font-bold">{analyticsData.completedThisMonth}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Tasks by Department */}
          <Card className="dashboard-card">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-xl">
                <Users className="h-6 w-6 text-primary" />
                Pending Tasks by Department
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.tasksByDepartment.length > 0 ? (
                  analyticsData.tasksByDepartment.map((dept, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gradient-to-r from-muted/30 to-muted/10 rounded-xl border border-muted/30">
                      <span className="font-semibold text-foreground">{dept.department}</span>
                      <Badge className="bg-primary/10 text-primary border-primary/20">{dept.count} tasks</Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-8">No pending tasks</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Approvals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Recent Approvals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analyticsData.recentApprovals.length > 0 ? (
                  analyticsData.recentApprovals.map((approval) => (
                    <div key={approval.id} className="p-3 bg-muted/50 rounded-lg space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm truncate">{approval.document_name}</p>
                        <Badge variant="outline" className="text-xs">
                          {approval.department}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Approved by {approval.approved_by}</span>
                        <span>{formatDistanceToNow(new Date(approval.approved_at), { addSuffix: true })}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-4">No recent approvals</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      <TabsContent value="users" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              User Performance - Approvals
            </CardTitle>
            <CardDescription>
              Number of documents approved per user
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analyticsData.approvalsByUser.length > 0 ? (
                analyticsData.approvalsByUser.map((user, index) => (
                  <div key={index} className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">{user.user_name}</h4>
                      <Badge variant="secondary">{user.total_approvals} total</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">This week:</span>
                        <span className="font-medium">{user.this_week}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">This month:</span>
                        <span className="font-medium">{user.this_month}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-8">No approval data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="pending" className="space-y-6">
        {/* User Selection and Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Select User
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedUser} onValueChange={setSelectedUser}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a user to analyze" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users Overview</SelectItem>
                  {userTaskAnalytics.map((user) => (
                    <SelectItem key={user.user_id} value={user.user_id}>
                      {user.user_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {selectedUser === "all" && (
                <div className="mt-4 space-y-3">
                  <div className="text-sm">
                    <p className="font-medium">System Overview</p>
                    <p className="text-muted-foreground">Total users: {userTaskAnalytics.length}</p>
                    <p className="text-muted-foreground">
                      Total pending: {userTaskAnalytics.reduce((sum, user) => sum + user.pending_tasks, 0)}
                    </p>
                    <p className="text-muted-foreground">
                      Total overdue: {userTaskAnalytics.reduce((sum, user) => sum + user.overdue_tasks, 0)}
                    </p>
                  </div>
                </div>
              )}

              {selectedUser !== "all" && userTaskAnalytics.find(u => u.user_id === selectedUser) && (
                <div className="mt-4 space-y-3">
                  {(() => {
                    const user = userTaskAnalytics.find(u => u.user_id === selectedUser)!;
                    return (
                      <div className="space-y-2">
                        <div className="text-sm">
                          <p className="font-medium">{user.user_name}</p>
                          <p className="text-muted-foreground">{user.email}</p>
                        </div>
                        <div className="space-y-1">
                          {user.departments.map((dept, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {dept.name} ({dept.role})
                            </Badge>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </CardContent>
          </Card>

          {/* User Performance Metrics */}
          {selectedUser !== "all" && userTaskAnalytics.find(u => u.user_id === selectedUser) && (
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              {(() => {
                const user = userTaskAnalytics.find(u => u.user_id === selectedUser)!;
                return (
                  <>
                    <Card>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground">Pending Tasks</p>
                            <p className="text-2xl font-bold text-orange-600">{user.pending_tasks}</p>
                          </div>
                          <Clock className="h-8 w-8 text-orange-500" />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground">Overdue Tasks</p>
                            <p className="text-2xl font-bold text-red-600">{user.overdue_tasks}</p>
                          </div>
                          <AlertTriangle className="h-8 w-8 text-red-500" />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground">Completed This Week</p>
                            <p className="text-2xl font-bold text-green-600">{user.completed_this_week}</p>
                          </div>
                          <CheckCircle className="h-8 w-8 text-green-500" />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground">Avg. Completion</p>
                            <p className="text-2xl font-bold text-blue-600">{user.average_completion_days}d</p>
                          </div>
                          <Timer className="h-8 w-8 text-blue-500" />
                        </div>
                      </CardContent>
                    </Card>
                  </>
                );
              })()}
            </div>
          )}
        </div>

        {/* All Users Performance Summary */}
        {selectedUser === "all" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                User Performance Summary
              </CardTitle>
              <CardDescription>
                Overview of task performance for all users
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userAnalyticsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-pulse">Loading user analytics...</div>
                  </div>
                ) : userTaskAnalytics.length > 0 ? (
                  userTaskAnalytics.map((user) => (
                    <div key={user.user_id} className="p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold">{user.user_name}</h4>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                          <div className="flex gap-1 mt-1">
                            {user.departments.map((dept, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {dept.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="text-right">
                          {user.overdue_tasks > 0 && (
                            <Badge variant="destructive" className="mb-1">
                              {user.overdue_tasks} overdue
                            </Badge>
                          )}
                          {user.pending_tasks > 0 && (
                            <Badge variant="secondary">
                              {user.pending_tasks} pending
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">This Week:</span>
                          <div className="font-medium">{user.completed_this_week} completed</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">This Month:</span>
                          <div className="font-medium">{user.completed_this_month} completed</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Total:</span>
                          <div className="font-medium">{user.total_completed} completed</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Avg. Days:</span>
                          <div className="font-medium">{user.average_completion_days} days</div>
                        </div>
                      </div>

                      {user.pending_tasks > 0 && (
                        <div className="mt-3 pt-3 border-t">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">
                              Workload: {user.pending_tasks} pending tasks
                            </span>
                            <button 
                              onClick={() => setSelectedUser(user.user_id)}
                              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                            >
                              View Details →
                            </button>
                          </div>
                          <Progress 
                            value={Math.min((user.pending_tasks / 10) * 100, 100)} 
                            className="h-1 mt-2"
                          />
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-8">No user data available</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Selected User Detailed Tasks */}
        {selectedUser !== "all" && userTaskAnalytics.find(u => u.user_id === selectedUser) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Detailed Task List - {userTaskAnalytics.find(u => u.user_id === selectedUser)?.user_name}
              </CardTitle>
              <CardDescription>
                All pending tasks assigned to this user's departments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                const user = userTaskAnalytics.find(u => u.user_id === selectedUser)!;
                return (
                  <div className="space-y-3">
                    {user.pending_task_details.length > 0 ? (
                      user.pending_task_details.map((task) => (
                        <div key={task.id} className="p-4 bg-muted/50 rounded-lg">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-semibold text-sm">{task.document_name}</h4>
                              <p className="text-xs text-muted-foreground">{task.workflow_name}</p>
                            </div>
                            <div className="flex gap-2">
                              <Badge variant="outline">{task.department}</Badge>
                              {task.is_overdue && (
                                <Badge variant="destructive" className="flex items-center gap-1">
                                  <AlertTriangle className="h-3 w-3" />
                                  {task.days_overdue}d overdue
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div>
                              <span className="text-muted-foreground">Step: </span>
                              <span className="font-medium">{task.step_name}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Pending: </span>
                              <span className="font-medium">{task.days_pending} days</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Assigned: </span>
                              <span className="font-medium">{format(new Date(task.assigned_at), 'MMM dd, yyyy')}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Expires: </span>
                              <span className="font-medium">{format(new Date(task.expires_at), 'MMM dd, yyyy')}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                        <p className="text-muted-foreground">No pending tasks for this user</p>
                        <p className="text-xs text-muted-foreground mt-1">All caught up! 🎉</p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="documents" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Documents In Process
            </CardTitle>
            <CardDescription>
              Active workflow instances and their current status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analyticsData.documentsInProcess.length > 0 ? (
                analyticsData.documentsInProcess.map((doc) => (
                  <div key={doc.id} className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-sm">{doc.document_name}</h4>
                        <p className="text-xs text-muted-foreground">{doc.workflow_name}</p>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant="outline">{doc.current_department}</Badge>
                        {doc.days_in_process > 14 && (
                          <Badge variant="secondary" className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Long Running
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-muted-foreground">Current Step: </span>
                        <span className="font-medium">{doc.current_step}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">In Process: </span>
                        <span className="font-medium">{doc.days_in_process} days</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Started: </span>
                        <span className="font-medium">{format(new Date(doc.started_at), 'MMM dd, yyyy')}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Status: </span>
                        <span className="font-medium capitalize">{doc.status}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-8">No documents in process</p>
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
    </div>
  );
};