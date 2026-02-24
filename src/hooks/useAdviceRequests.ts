import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface AdviceRequest {
  id: string;
  workflow_instance_id: string;
  task_id: string;
  requesting_user_id: string;
  advisor_user_id: string;
  request_message: string | null;
  advice_response: string | null;
  status: 'pending' | 'answered' | 'cancelled';
  created_at: string;
  answered_at: string | null;
  requesting_user?: {
    email: string;
    first_name: string | null;
    last_name: string | null;
  };
  advisor_user?: {
    email: string;
    first_name: string | null;
    last_name: string | null;
  };
}

export interface AdviceNotification {
  id: string;
  advice_request_id: string;
  user_id: string;
  notification_type: 'request_created' | 'advice_provided';
  is_read: boolean;
  created_at: string;
  advice_requests?: AdviceRequest;
}

export const useAdviceRequests = (taskId?: string) => {
  const [adviceRequests, setAdviceRequests] = useState<AdviceRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const loadAdviceRequests = async () => {
    if (!taskId) return;

    setLoading(true);
    try {
      const { data: requests, error } = await supabase
        .from('advice_requests')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!requests || requests.length === 0) {
        setAdviceRequests([]);
        return;
      }

      // Get unique user IDs
      const userIds = [
        ...new Set([
          ...requests.map(r => r.requesting_user_id),
          ...requests.map(r => r.advisor_user_id)
        ])
      ];

      // Fetch user profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, email, first_name, last_name')
        .in('user_id', userIds);

      const profilesMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      // Merge data
      const enrichedRequests: AdviceRequest[] = requests.map(request => ({
        ...request,
        requesting_user: profilesMap.get(request.requesting_user_id) || {
          email: 'Unknown',
          first_name: null,
          last_name: null
        },
        advisor_user: profilesMap.get(request.advisor_user_id) || {
          email: 'Unknown',
          first_name: null,
          last_name: null
        }
      }));

      setAdviceRequests(enrichedRequests);
    } catch (error) {
      console.error('Error loading advice requests:', error);
      toast({
        title: "Error",
        description: "Failed to load advice requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createAdviceRequest = async (
    workflowInstanceId: string,
    taskId: string,
    advisorUserId: string,
    requestMessage?: string
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('advice_requests')
        .insert([{
          workflow_instance_id: workflowInstanceId,
          task_id: taskId,
          requesting_user_id: user.id,
          advisor_user_id: advisorUserId,
          request_message: requestMessage,
          status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Advice requested",
        description: "Your colleague has been notified",
      });

      loadAdviceRequests();
      return data;
    } catch (error) {
      console.error('Error creating advice request:', error);
      toast({
        title: "Error",
        description: "Failed to request advice",
        variant: "destructive",
      });
      throw error;
    }
  };

  const provideAdvice = async (
    adviceRequestId: string,
    adviceResponse: string
  ) => {
    try {
      const { error } = await supabase
        .from('advice_requests')
        .update({
          advice_response: adviceResponse,
          status: 'answered',
          answered_at: new Date().toISOString()
        })
        .eq('id', adviceRequestId);

      if (error) throw error;

      toast({
        title: "Advice provided",
        description: "Your advice has been sent",
      });

      loadAdviceRequests();
    } catch (error) {
      console.error('Error providing advice:', error);
      toast({
        title: "Error",
        description: "Failed to provide advice",
        variant: "destructive",
      });
      throw error;
    }
  };

  const cancelAdviceRequest = async (adviceRequestId: string) => {
    try {
      const { error } = await supabase
        .from('advice_requests')
        .update({ status: 'cancelled' })
        .eq('id', adviceRequestId);

      if (error) throw error;

      toast({
        title: "Request cancelled",
        description: "The advice request has been cancelled",
      });

      loadAdviceRequests();
    } catch (error) {
      console.error('Error cancelling advice request:', error);
      toast({
        title: "Error",
        description: "Failed to cancel request",
        variant: "destructive",
      });
      throw error;
    }
  };

  useEffect(() => {
    if (taskId) {
      loadAdviceRequests();

      // Set up real-time subscription
      const channel = supabase
        .channel('advice-requests-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'advice_requests',
            filter: `task_id=eq.${taskId}`
          },
          () => {
            loadAdviceRequests();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [taskId]);

  return {
    adviceRequests,
    loading,
    createAdviceRequest,
    provideAdvice,
    cancelAdviceRequest,
    refreshAdviceRequests: loadAdviceRequests
  };
};

export const useAdviceNotifications = () => {
  const [notifications, setNotifications] = useState<AdviceNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: notifications, error } = await supabase
        .from('advice_notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!notifications || notifications.length === 0) {
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      // Get advice requests with their related tasks and workflow instances
      const requestIds = notifications.map(n => n.advice_request_id);
      const { data: requests } = await supabase
        .from('advice_requests')
        .select(`
          *,
          workflow_tasks:task_id (
            id,
            status
          ),
          workflow_instances:workflow_instance_id (
            id,
            status
          )
        `)
        .in('id', requestIds);

      if (!requests || requests.length === 0) {
        // No requests found, clear notifications
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      // Get user profiles
      const userIds = [
        ...new Set([
          ...requests.map(r => r.requesting_user_id),
          ...requests.map(r => r.advisor_user_id)
        ])
      ];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, email, first_name, last_name')
        .in('user_id', userIds);

      const profilesMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
      const requestsMap = new Map(
        requests.map(r => [
          r.id,
          {
            ...r,
            requesting_user: profilesMap.get(r.requesting_user_id),
            advisor_user: profilesMap.get(r.advisor_user_id)
          }
        ])
      );

      // Merge data and filter out notifications where:
      // - advice request is not pending, OR
      // - related task is not pending, OR
      // - related workflow instance is not active
      const enrichedNotifications: AdviceNotification[] = notifications
        .map(notification => ({
          ...notification,
          notification_type: notification.notification_type as 'request_created' | 'advice_provided',
          advice_requests: requestsMap.get(notification.advice_request_id)
        }))
        .filter(notification => {
          const request = notification.advice_requests;
          if (!request) return false;
          
          // Check if advice request is still pending
          if (request.status !== 'pending') return false;
          
          // Check if related task is still pending
          const task = (request as any).workflow_tasks;
          if (!task || task.status !== 'pending') return false;
          
          // Check if workflow instance is still active
          const instance = (request as any).workflow_instances;
          if (!instance || instance.status !== 'active') return false;
          
          return true;
        });

      setNotifications(enrichedNotifications);
      setUnreadCount(enrichedNotifications.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('advice_notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;
      loadNotifications();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('advice_notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (error) throw error;
      loadNotifications();
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  useEffect(() => {
    loadNotifications();

    // Set up real-time subscription
    const channel = supabase
      .channel('advice-notifications-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'advice_notifications'
        },
        () => {
          loadNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refreshNotifications: loadNotifications
  };
};
