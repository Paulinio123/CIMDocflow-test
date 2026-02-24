import { useState } from "react";
import { Bell, CheckCircle, FileText, Clock, AlertCircle, X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTaskNotifications, TaskNotification } from "@/hooks/useTaskNotifications";
import { useAdviceNotifications } from "@/hooks/useAdviceRequests";
import { format, formatDistanceToNow } from "date-fns";
import { taskService } from "@/services/tasks";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InvoiceDetailView } from "./InvoiceDetailView";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export const NotificationBell = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { 
    notifications: taskNotifications, 
    unreadCount: taskUnreadCount, 
    markAsRead: markTaskAsRead, 
    markAllAsRead: markAllTasksAsRead,
    deleteNotification 
  } = useTaskNotifications();
  const { 
    notifications: adviceNotifications, 
    unreadCount: adviceUnreadCount, 
    markAsRead: markAdviceAsRead, 
    markAllAsRead: markAllAdviceAsRead 
  } = useAdviceNotifications();
  
  const [open, setOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [taskLoading, setTaskLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  const totalUnread = taskUnreadCount + adviceUnreadCount;

  const handleTaskNotificationClick = async (notification: TaskNotification) => {
    await markTaskAsRead(notification.id);
    
    if (notification.task_id) {
      setTaskLoading(true);
      try {
        const taskDetails = await taskService.getTaskById(notification.task_id);
        
        if (!taskDetails) {
          toast({
            title: "Task not found",
            description: "This task no longer exists.",
            variant: "destructive",
          });
          return;
        }

        setSelectedTask(taskDetails);
        setOpen(false);
      } catch (error) {
        console.error('Error loading task:', error);
        toast({
          title: "Error",
          description: "Could not load the task details",
          variant: "destructive",
        });
      } finally {
        setTaskLoading(false);
      }
    }
  };

  const handleAdviceNotificationClick = async (notification: any) => {
    await markAdviceAsRead(notification.id);
    
    if (notification.advice_requests?.task_id) {
      setTaskLoading(true);
      try {
        const taskDetails = await taskService.getTaskById(notification.advice_requests.task_id);
        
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
            title: "Document Already Completed",
            description: "This document has already been processed.",
            variant: "destructive",
          });
          return;
        }

        setSelectedTask({ ...taskDetails, advisorMode: true });
        setOpen(false);
      } catch (error) {
        console.error('Error loading task:', error);
        toast({
          title: "Error",
          description: "Could not load the task details",
          variant: "destructive",
        });
      } finally {
        setTaskLoading(false);
      }
    }
  };

  const handleMarkAllRead = () => {
    markAllTasksAsRead();
    markAllAdviceAsRead();
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'task_assigned':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'task_completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'document_needs_attention':
        return <AlertCircle className="h-4 w-4 text-orange-500" />;
      case 'workflow_started':
        return <FileText className="h-4 w-4 text-purple-500" />;
      default:
        return <Bell className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'task_assigned':
        return 'bg-blue-100 dark:bg-blue-900/30';
      case 'task_completed':
        return 'bg-green-100 dark:bg-green-900/30';
      case 'document_needs_attention':
        return 'bg-orange-100 dark:bg-orange-900/30';
      case 'workflow_started':
        return 'bg-purple-100 dark:bg-purple-900/30';
      default:
        return 'bg-muted';
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button 
            variant="ghost" 
            size="icon" 
            className={cn(
              "relative transition-all duration-300",
              totalUnread > 0 && "animate-bounce-subtle"
            )}
          >
            <Bell className={cn(
              "h-5 w-5 transition-colors",
              totalUnread > 0 && "text-primary"
            )} />
            {totalUnread > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center p-0 px-1 text-xs animate-pulse-soft"
              >
                {totalUnread > 99 ? '99+' : totalUnread}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-96 p-0" align="end">
          <div className="flex items-center justify-between p-4 border-b bg-muted/30">
            <h3 className="font-semibold flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </h3>
            {totalUnread > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                className="text-xs hover:text-primary"
              >
                Mark all read
              </Button>
            )}
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-3 p-1 h-auto">
              <TabsTrigger value="all" className="text-xs py-1.5">
                All
                {totalUnread > 0 && (
                  <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                    {totalUnread}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="tasks" className="text-xs py-1.5">
                Tasks
                {taskUnreadCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                    {taskUnreadCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="advice" className="text-xs py-1.5">
                Advice
                {adviceUnreadCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                    {adviceUnreadCount}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[400px]">
              <TabsContent value="all" className="m-0">
                {taskNotifications.length === 0 && adviceNotifications.length === 0 ? (
                  <EmptyState />
                ) : (
                  <div className="divide-y">
                    {/* Combine and sort all notifications */}
                    {[
                      ...taskNotifications.map(n => ({ ...n, source: 'task' as const })),
                      ...adviceNotifications.map(n => ({ 
                        id: n.id,
                        title: n.notification_type === 'request_created' 
                          ? 'Advice Requested' 
                          : 'Advice Provided',
                        message: n.advice_requests?.request_message || 'Someone needs your advice',
                        is_read: n.is_read,
                        created_at: n.created_at,
                        notification_type: n.notification_type,
                        source: 'advice' as const,
                        original: n
                      }))
                    ]
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .map(notification => (
                      notification.source === 'task' ? (
                        <TaskNotificationItem
                          key={notification.id}
                          notification={notification as TaskNotification}
                          onClick={() => handleTaskNotificationClick(notification as TaskNotification)}
                          onDelete={() => deleteNotification(notification.id)}
                          getIcon={getNotificationIcon}
                          getColor={getNotificationColor}
                        />
                      ) : (
                        <AdviceNotificationItem
                          key={notification.id}
                          notification={(notification as any).original}
                          onClick={() => handleAdviceNotificationClick((notification as any).original)}
                        />
                      )
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="tasks" className="m-0">
                {taskNotifications.length === 0 ? (
                  <EmptyState message="No task notifications" />
                ) : (
                  <div className="divide-y">
                    {taskNotifications.map(notification => (
                      <TaskNotificationItem
                        key={notification.id}
                        notification={notification}
                        onClick={() => handleTaskNotificationClick(notification)}
                        onDelete={() => deleteNotification(notification.id)}
                        getIcon={getNotificationIcon}
                        getColor={getNotificationColor}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="advice" className="m-0">
                {adviceNotifications.length === 0 ? (
                  <EmptyState message="No advice notifications" />
                ) : (
                  <div className="divide-y">
                    {adviceNotifications.map(notification => (
                      <AdviceNotificationItem
                        key={notification.id}
                        notification={notification}
                        onClick={() => handleAdviceNotificationClick(notification)}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </PopoverContent>
      </Popover>

      {/* Task Detail Dialog */}
      {selectedTask && (
        <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedTask.advisorMode ? 'Provide Advice' : 'Task Details'}
              </DialogTitle>
              <DialogDescription>
                {selectedTask.advisorMode 
                  ? 'You can only provide advice on this document.'
                  : 'Review and process this document.'
                }
              </DialogDescription>
            </DialogHeader>
            <InvoiceDetailView
              task={selectedTask}
              onBack={() => setSelectedTask(null)}
              onTaskUpdate={() => setSelectedTask(null)}
              advisorMode={selectedTask.advisorMode || false}
              currentUserId={user?.id}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

const EmptyState = ({ message = "No notifications" }: { message?: string }) => (
  <div className="p-8 text-center text-muted-foreground">
    <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
    <p className="text-sm">{message}</p>
    <p className="text-xs mt-1 opacity-70">You're all caught up!</p>
  </div>
);

const TaskNotificationItem = ({
  notification,
  onClick,
  onDelete,
  getIcon,
  getColor,
}: {
  notification: TaskNotification;
  onClick: () => void;
  onDelete: () => void;
  getIcon: (type: string) => React.ReactNode;
  getColor: (type: string) => string;
}) => (
  <div
    className={cn(
      "p-4 hover:bg-accent/50 cursor-pointer transition-all duration-200 group relative",
      !notification.is_read && "bg-primary/5"
    )}
    onClick={onClick}
  >
    <div className="flex items-start gap-3">
      <div className={cn("p-2 rounded-full shrink-0", getColor(notification.notification_type))}>
        {getIcon(notification.notification_type)}
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium truncate">{notification.title}</p>
          {!notification.is_read && (
            <div className="w-2 h-2 bg-primary rounded-full shrink-0 animate-pulse" />
          )}
        </div>
        {notification.message && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {notification.message}
          </p>
        )}
        <p className="text-xs text-muted-foreground/70">
          {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
      >
        <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
      </Button>
    </div>
  </div>
);

const AdviceNotificationItem = ({
  notification,
  onClick,
}: {
  notification: any;
  onClick: () => void;
}) => {
  const request = notification.advice_requests;
  if (!request) return null;

  const isRequestNotification = notification.notification_type === 'request_created';
  const requesterName = request.requesting_user?.first_name && request.requesting_user?.last_name
    ? `${request.requesting_user.first_name} ${request.requesting_user.last_name}`
    : request.requesting_user?.email || 'Someone';

  return (
    <div
      className={cn(
        "p-4 hover:bg-accent/50 cursor-pointer transition-all duration-200",
        !notification.is_read && "bg-primary/5"
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <div className={cn(
          "p-2 rounded-full shrink-0",
          isRequestNotification ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-green-100 dark:bg-green-900/30'
        )}>
          <Bell className={cn(
            "h-4 w-4",
            isRequestNotification ? 'text-blue-500' : 'text-green-500'
          )} />
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium truncate">
              {isRequestNotification
                ? `${requesterName} needs your advice`
                : `${requesterName} provided advice`}
            </p>
            {!notification.is_read && (
              <div className="w-2 h-2 bg-primary rounded-full shrink-0 animate-pulse" />
            )}
          </div>
          {request.request_message && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {request.request_message}
            </p>
          )}
          <p className="text-xs text-muted-foreground/70">
            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
          </p>
        </div>
      </div>
    </div>
  );
};
