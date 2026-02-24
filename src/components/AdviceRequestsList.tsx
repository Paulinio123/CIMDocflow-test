import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { MessageSquare, User, Clock, FileText, Send, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { taskService } from "@/services/tasks";
import { InvoiceDetailView } from "./InvoiceDetailView";
import { format, formatDistanceToNow } from "date-fns";
import { getDocumentDisplayName } from "@/utils/fieldMapper";
import { cn } from "@/lib/utils";

interface AdviceRequestWithDetails {
  id: string;
  workflow_instance_id: string;
  task_id: string;
  requesting_user_id: string;
  advisor_user_id: string;
  request_message: string | null;
  status: 'pending' | 'answered' | 'cancelled';
  created_at: string;
  requesting_user?: {
    email: string;
    first_name: string | null;
    last_name: string | null;
  };
  workflow_instance?: {
    document_data: any;
    workflow?: {
      name: string;
    };
  };
  task?: any;
}

interface AdviceRequestsListProps {
  deepLinkAdviceId?: string | null;
  onDeepLinkHandled?: () => void;
}

export const AdviceRequestsList = ({ deepLinkAdviceId, onDeepLinkHandled }: AdviceRequestsListProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [pendingRequests, setPendingRequests] = useState<AdviceRequestWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<AdviceRequestWithDetails | null>(null);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [adviceResponse, setAdviceResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadPendingRequests = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Get pending advice requests where current user is the advisor
      // Also fetch the related task to check its status
      const { data: requests, error } = await supabase
        .from('advice_requests')
        .select(`
          *,
          workflow_instances:workflow_instance_id (
            document_data,
            status,
            workflows:workflow_id (name)
          ),
          workflow_tasks:task_id (
            id,
            status
          )
        `)
        .eq('advisor_user_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!requests || requests.length === 0) {
        setPendingRequests([]);
        return;
      }

      // Filter out requests where the task is no longer pending or the workflow instance is not active
      const activeRequests = requests.filter(r => {
        const task = r.workflow_tasks;
        const instance = r.workflow_instances;
        
        // Only show if task exists and is pending, and workflow instance is active
        const isTaskActive = task && task.status === 'pending';
        const isInstanceActive = instance && instance.status === 'active';
        
        return isTaskActive && isInstanceActive;
      });

      if (activeRequests.length === 0) {
        setPendingRequests([]);
        return;
      }

      // Get requesting users' profiles
      const userIds = [...new Set(activeRequests.map(r => r.requesting_user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, email, first_name, last_name')
        .in('user_id', userIds);

      const profilesMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      // Map the data
      const enrichedRequests = activeRequests.map(r => ({
        ...r,
        requesting_user: profilesMap.get(r.requesting_user_id) || undefined,
        workflow_instance: r.workflow_instances ? {
          document_data: r.workflow_instances.document_data,
          workflow: r.workflow_instances.workflows
        } : undefined
      }));

      setPendingRequests(enrichedRequests as AdviceRequestWithDetails[]);
    } catch (error) {
      console.error('Error loading pending advice requests:', error);
      toast({
        title: "Error",
        description: "Failed to load advice requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const handleViewDocument = async (request: AdviceRequestWithDetails) => {
    try {
      const taskDetails = await taskService.getTaskById(request.task_id);
      
      if (!taskDetails) {
        toast({
          title: "Task not found",
          description: "This task no longer exists.",
          variant: "destructive",
        });
        return;
      }

      if (taskDetails.status === 'completed') {
        toast({
          title: "Document Completed",
          description: "This document has already been processed.",
          variant: "destructive",
        });
        return;
      }

      setSelectedTask(taskDetails);
      setSelectedRequest(request);
    } catch (error) {
      console.error('Error loading task:', error);
      toast({
        title: "Error",
        description: "Could not load the document",
        variant: "destructive",
      });
    }
  };

  const handleProvideAdvice = async () => {
    if (!selectedRequest || !adviceResponse.trim()) return;

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('advice_requests')
        .update({
          advice_response: adviceResponse,
          status: 'answered',
          answered_at: new Date().toISOString()
        })
        .eq('id', selectedRequest.id);

      if (error) throw error;

      toast({
        title: "Advice provided",
        description: "Your advice has been sent to your colleague",
      });

      setSelectedRequest(null);
      setSelectedTask(null);
      setAdviceResponse("");
      loadPendingRequests();
    } catch (error) {
      console.error('Error providing advice:', error);
      toast({
        title: "Error",
        description: "Failed to provide advice",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    loadPendingRequests();

    // Set up real-time subscription for advice requests
    const adviceChannel = supabase
      .channel('advice-requests-list')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'advice_requests',
          filter: `advisor_user_id=eq.${user?.id}`
        },
        () => {
          loadPendingRequests();
        }
      )
      .subscribe();

    // Also subscribe to task changes to refresh when tasks are completed
    const tasksChannel = supabase
      .channel('advice-tasks-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'workflow_tasks'
        },
        () => {
          loadPendingRequests();
        }
      )
      .subscribe();

    // And workflow instance changes
    const instancesChannel = supabase
      .channel('advice-instances-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'workflow_instances'
        },
        () => {
          loadPendingRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(adviceChannel);
      supabase.removeChannel(tasksChannel);
      supabase.removeChannel(instancesChannel);
    };
  }, [user?.id, loadPendingRequests]);

  // Handle deep link - auto-open the specified advice request
  useEffect(() => {
    if (deepLinkAdviceId && pendingRequests.length > 0 && !loading) {
      const targetRequest = pendingRequests.find(r => r.id === deepLinkAdviceId);
      if (targetRequest) {
        console.log('Deep link: Auto-opening advice request', deepLinkAdviceId);
        handleViewDocument(targetRequest);
        onDeepLinkHandled?.();
      } else {
        console.log('Deep link: Advice request not found in pending list', deepLinkAdviceId);
        toast({
          title: "Advice request not found",
          description: "This advice request may have already been answered or cancelled.",
          variant: "destructive",
        });
        onDeepLinkHandled?.();
      }
    }
  }, [deepLinkAdviceId, pendingRequests, loading]);

  const getRequesterName = (request: AdviceRequestWithDetails) => {
    if (request.requesting_user?.first_name && request.requesting_user?.last_name) {
      return `${request.requesting_user.first_name} ${request.requesting_user.last_name}`;
    }
    return request.requesting_user?.email || 'A colleague';
  };

  const getDocumentName = (request: AdviceRequestWithDetails) => {
    if (request.workflow_instance?.document_data) {
      return getDocumentDisplayName(request.workflow_instance.document_data);
    }
    return 'Document';
  };

  if (loading) {
    return (
      <Card className="dashboard-card">
        <CardContent className="p-8 text-center">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/3 mx-auto"></div>
            <div className="h-20 bg-muted rounded"></div>
            <div className="h-20 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="dashboard-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Advice Requests
              </CardTitle>
              <CardDescription>
                Documents where colleagues need your advice
              </CardDescription>
            </div>
            {pendingRequests.length > 0 && (
              <Badge variant="secondary" className="text-sm">
                {pendingRequests.length} pending
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {pendingRequests.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">No advice requests</p>
              <p className="text-sm mt-1">You're all caught up!</p>
            </div>
          ) : (
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-4">
                {pendingRequests.map((request, index) => (
                  <Card 
                    key={request.id} 
                    className={cn(
                      "border border-border/50 hover:border-primary/30 hover:shadow-md transition-all duration-200 cursor-pointer animate-fade-in",
                      "bg-gradient-to-r from-blue-50/50 to-transparent dark:from-blue-950/20"
                    )}
                    style={{ animationDelay: `${index * 50}ms` }}
                    onClick={() => handleViewDocument(request)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <span className="font-medium truncate">
                              {getDocumentName(request)}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <User className="h-3.5 w-3.5" />
                            <span>{getRequesterName(request)} needs your advice</span>
                          </div>

                          {request.request_message && (
                            <div className="bg-muted/50 rounded-lg p-3 text-sm">
                              <p className="text-muted-foreground italic line-clamp-2">
                                "{request.request_message}"
                              </p>
                            </div>
                          )}

                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
                            </span>
                            {request.workflow_instance?.workflow?.name && (
                              <Badge variant="outline" className="text-xs">
                                {request.workflow_instance.workflow.name}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <Button 
                          variant="outline" 
                          size="sm"
                          className="shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDocument(request);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Document Detail Dialog */}
      {selectedTask && selectedRequest && (
        <Dialog open={!!selectedTask} onOpenChange={() => {
          setSelectedTask(null);
          setSelectedRequest(null);
          setAdviceResponse("");
        }}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Provide Advice</DialogTitle>
              <DialogDescription>
                {getRequesterName(selectedRequest)} asked for your advice on this document
              </DialogDescription>
            </DialogHeader>

            {selectedRequest.request_message && (
              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                <p className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-1">
                  Message from {getRequesterName(selectedRequest)}:
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300 italic">
                  "{selectedRequest.request_message}"
                </p>
              </div>
            )}

            <InvoiceDetailView
              task={selectedTask}
              onBack={() => {
                setSelectedTask(null);
                setSelectedRequest(null);
                setAdviceResponse("");
              }}
              onTaskUpdate={() => {
                setSelectedTask(null);
                setSelectedRequest(null);
                setAdviceResponse("");
                loadPendingRequests();
              }}
              advisorMode={true}
              currentUserId={user?.id}
            />

            <div className="border-t pt-4 mt-4 space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Your Advice</label>
                <Textarea
                  placeholder="Type your advice here..."
                  value={adviceResponse}
                  onChange={(e) => setAdviceResponse(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedTask(null);
                    setSelectedRequest(null);
                    setAdviceResponse("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleProvideAdvice}
                  disabled={!adviceResponse.trim() || submitting}
                  className="gap-2"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Sending..." : "Send Advice"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};
