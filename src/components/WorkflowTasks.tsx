import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle, XCircle, MessageSquare, Clock, User, CheckSquare } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { useWorkflowEngine } from '@/hooks/useWorkflowEngine';
import { useToast } from '@/hooks/use-toast';

interface WorkflowTask {
  id: string;
  workflow_instance_id: string;
  step_id: string;
  assigned_user_id: string;
  assigned_department_id: string;
  status: 'pending' | 'completed' | 'expired';
  action_taken?: 'approve' | 'decline' | 'request_advice';
  comments?: string;
  assigned_at: string;
  completed_at?: string;
  expires_at: string;
  workflow_steps?: {
    name: string;
    description?: string;
  };
  workflow_instances?: {
    document_data: any;
    status?: 'active' | 'completed' | 'failed' | 'cancelled';
    workflows?: {
      name: string;
    };
  };
  departments?: {
    name: string;
  };
}

interface WorkflowTasksProps {
  userId?: string;
}

export const WorkflowTasks: React.FC<WorkflowTasksProps> = ({ userId }) => {
  const [tasks, setTasks] = useState<WorkflowTask[]>([]);
  const [selectedTask, setSelectedTask] = useState<WorkflowTask | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [comments, setComments] = useState('');
  const [loading, setLoading] = useState(false);
  const { completeTask } = useWorkflowEngine();
  const { toast } = useToast();

  useEffect(() => {
    loadTasks();
  }, [userId]);

  const loadTasks = async () => {
    try {
      let query = supabase
        .from('workflow_tasks')
        .select(`
          *,
          workflow_steps(name, description),
          workflow_instances(
            document_data,
            status,
            workflows(name)
          ),
          departments(name)
        `)
        .eq('status', 'pending')
        .order('assigned_at', { ascending: false });

      if (userId) {
        query = query.eq('assigned_user_id', userId);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      // Filter out tasks from completed workflow instances
      const activeTasks = (data as WorkflowTask[])?.filter(
        task => task.workflow_instances?.status !== 'completed'
      ) || [];
      
      console.log('📋 WorkflowTasks loaded:', activeTasks.length, 'tasks');
      setTasks(activeTasks);
    } catch (error) {
      console.error('Error loading tasks:', error);
    }
  };

  const handleTaskAction = async (action: 'approve' | 'decline' | 'request_advice') => {
    if (!selectedTask) return;

    setLoading(true);
    try {
      await completeTask(selectedTask.id, action, comments);
      setSelectedTask(null);
      setComments('');
      await loadTasks();
    } catch (error) {
      console.error('Error completing task:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedTaskIds.size === 0) return;

    setLoading(true);
    try {
      const taskIds = Array.from(selectedTaskIds);
      const promises = taskIds.map(taskId => completeTask(taskId, 'approve', ''));
      
      await Promise.all(promises);
      
      toast({
        title: "Success",
        description: `${taskIds.length} task(s) approved successfully`,
      });
      
      setSelectedTaskIds(new Set());
      await loadTasks();
    } catch (error) {
      console.error('Error bulk approving tasks:', error);
      toast({
        title: "Error",
        description: "Failed to approve some tasks",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleTaskSelection = (taskId: string) => {
    setSelectedTaskIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedTaskIds.size === tasks.length) {
      setSelectedTaskIds(new Set());
    } else {
      setSelectedTaskIds(new Set(tasks.map(t => t.id)));
    }
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();
    
    if (diff <= 0) return 'Expired';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m remaining`;
  };

  const getUrgencyColor = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();
    const hours = diff / (1000 * 60 * 60);
    
    if (hours <= 0) return 'bg-red-100 border-red-300 text-red-800';
    if (hours <= 4) return 'bg-orange-100 border-orange-300 text-orange-800';
    if (hours <= 24) return 'bg-yellow-100 border-yellow-300 text-yellow-800';
    return 'bg-green-100 border-green-300 text-green-800';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Tasks List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Pending Tasks</h3>
          {tasks.length > 0 && (
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleSelectAll}
                className="flex items-center gap-2"
              >
                <CheckSquare className="h-4 w-4" />
                {selectedTaskIds.size === tasks.length ? 'Deselect All' : 'Select All'}
              </Button>
              {selectedTaskIds.size > 0 && (
                <Button
                  onClick={handleBulkApprove}
                  disabled={loading}
                  className="flex items-center gap-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  Approve Selected ({selectedTaskIds.size})
                </Button>
              )}
            </div>
          )}
        </div>
        {tasks.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center h-32 text-muted-foreground">
              No pending tasks
            </CardContent>
          </Card>
        ) : (
          tasks.map((task) => {
            console.log('🔲 Rendering task with checkbox:', task.id);
            return (
              <Card
                key={task.id}
                className={`transition-colors ${
                  selectedTask?.id === task.id ? 'ring-2 ring-primary' : ''
                } ${selectedTaskIds.has(task.id) ? 'bg-muted/50' : ''}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-3">
                    <div 
                      className="flex items-center gap-3 flex-1 cursor-pointer"
                      onClick={() => setSelectedTask(task)}
                    >
                      <Checkbox
                        checked={selectedTaskIds.has(task.id)}
                        onCheckedChange={() => toggleTaskSelection(task.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <CardTitle className="text-base">
                        {task.workflow_instances?.workflows?.name} - {task.workflow_steps?.name}
                      </CardTitle>
                    </div>
                  <Badge variant="outline" className={getUrgencyColor(task.expires_at)}>
                    <Clock className="h-3 w-3 mr-1" />
                    {getTimeRemaining(task.expires_at)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent onClick={() => setSelectedTask(task)} className="cursor-pointer">
                <div className="space-y-2">
                  {task.workflow_steps?.description && (
                    <p className="text-sm text-muted-foreground">
                      {task.workflow_steps.description}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      <span>{task.departments?.name}</span>
                    </div>
                    <Badge variant="secondary">
                      Assigned {new Date(task.assigned_at).toLocaleDateString()}
                    </Badge>
                  </div>

                  {/* Document Data Preview */}
                  {task.workflow_instances?.document_data && (
                    <div className="bg-muted p-2 rounded text-xs">
                      <strong>Document:</strong> {JSON.stringify(task.workflow_instances.document_data).substring(0, 100)}...
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            );
          })
        )}
      </div>

      {/* Task Detail & Actions */}
      <div>
        {selectedTask ? (
          <Card>
            <CardHeader>
              <CardTitle>Task Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">
                  {selectedTask.workflow_instances?.workflows?.name} - {selectedTask.workflow_steps?.name}
                </h4>
                {selectedTask.workflow_steps?.description && (
                  <p className="text-sm text-muted-foreground mb-3">
                    {selectedTask.workflow_steps.description}
                  </p>
                )}
              </div>

              {/* Document Details */}
              {selectedTask.workflow_instances?.document_data && (
                <div className="border rounded p-3">
                  <h5 className="font-medium mb-2">Document Data</h5>
                  <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-32">
                    {JSON.stringify(selectedTask.workflow_instances.document_data, null, 2)}
                  </pre>
                </div>
              )}

              {/* Comments */}
              <div>
                <Label htmlFor="comments">Comments (optional)</Label>
                <Textarea
                  id="comments"
                  placeholder="Add any comments or notes about your decision..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                />
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <Button
                  onClick={() => handleTaskAction('approve')}
                  disabled={loading}
                  className="flex items-center gap-1"
                  variant="default"
                >
                  <CheckCircle className="h-4 w-4" />
                  Approve
                </Button>
                
                <Button
                  onClick={() => handleTaskAction('decline')}
                  disabled={loading}
                  className="flex items-center gap-1"
                  variant="destructive"
                >
                  <XCircle className="h-4 w-4" />
                  Decline
                </Button>
                
                <Button
                  onClick={() => handleTaskAction('request_advice')}
                  disabled={loading}
                  className="flex items-center gap-1"
                  variant="outline"
                >
                  <MessageSquare className="h-4 w-4" />
                  Request Advice
                </Button>
              </div>

              <div className="pt-2 border-t">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Assigned: {new Date(selectedTask.assigned_at).toLocaleString()}</span>
                  <Badge variant="outline" className={getUrgencyColor(selectedTask.expires_at)}>
                    {getTimeRemaining(selectedTask.expires_at)}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
              Select a task to take action
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};