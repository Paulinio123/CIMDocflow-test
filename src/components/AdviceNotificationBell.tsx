import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAdviceNotifications } from "@/hooks/useAdviceRequests";
import { format } from "date-fns";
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

export const AdviceNotificationBell = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useAdviceNotifications();
  const [open, setOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [taskLoading, setTaskLoading] = useState(false);

  const handleNotificationClick = async (notification: any) => {
    // Mark as read
    await markAsRead(notification.id);
    
    // Load the task details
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

        // Check if task is completed
        if (taskDetails.status === 'completed') {
          toast({
            title: "Document Already Completed",
            description: "This document has already been processed. You can no longer provide advice.",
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

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
              >
                {unreadCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="end">
          <div className="flex items-center justify-between p-4 border-b">
            <h3 className="font-semibold">Advice Requests</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs"
              >
                Mark all read
              </Button>
            )}
          </div>
          <ScrollArea className="h-[400px]">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No notifications</p>
              </div>
            ) : (
              <div className="divide-y">
                {notifications.map((notification) => {
                  const request = notification.advice_requests;
                  if (!request) return null;

                  const isRequestNotification = notification.notification_type === 'request_created';
                  const requesterName = request.requesting_user?.first_name && request.requesting_user?.last_name
                    ? `${request.requesting_user.first_name} ${request.requesting_user.last_name}`
                    : request.requesting_user?.email || 'Someone';

                  return (
                    <div
                      key={notification.id}
                      className={`p-4 hover:bg-accent cursor-pointer transition-colors ${
                        !notification.is_read ? 'bg-primary/5' : ''
                      }`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-full ${
                          isRequestNotification ? 'bg-blue-100' : 'bg-green-100'
                        }`}>
                          <Bell className={`h-4 w-4 ${
                            isRequestNotification ? 'text-blue-600' : 'text-green-600'
                          }`} />
                        </div>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium">
                            {isRequestNotification
                              ? `${requesterName} needs your advice`
                              : `${requesterName} provided advice`}
                          </p>
                          {request.request_message && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {request.request_message}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(notification.created_at), 'MMM dd, HH:mm')}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </PopoverContent>
      </Popover>

      {/* Task Detail Dialog */}
      {selectedTask && (
        <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Provide Advice</DialogTitle>
              <DialogDescription>
                You can only provide advice on this document. You cannot approve or decline it.
              </DialogDescription>
            </DialogHeader>
            <InvoiceDetailView
              task={selectedTask}
              onBack={() => setSelectedTask(null)}
              onTaskUpdate={() => {
                setSelectedTask(null);
              }}
              advisorMode={true}
              currentUserId={user?.id}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};
