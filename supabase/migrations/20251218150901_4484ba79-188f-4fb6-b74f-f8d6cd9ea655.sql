-- Create a general notifications table for task assignments and document updates
CREATE TABLE public.task_notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  task_id UUID REFERENCES public.workflow_tasks(id) ON DELETE CASCADE,
  workflow_instance_id UUID REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('task_assigned', 'task_completed', 'document_needs_attention', 'workflow_started')),
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.task_notifications ENABLE ROW LEVEL SECURITY;

-- Users can only see their own notifications
CREATE POLICY "Users can view their own notifications"
  ON public.task_notifications
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update (mark as read) their own notifications
CREATE POLICY "Users can update their own notifications"
  ON public.task_notifications
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own notifications
CREATE POLICY "Users can delete their own notifications"
  ON public.task_notifications
  FOR DELETE
  USING (auth.uid() = user_id);

-- Service role or triggers can insert notifications
CREATE POLICY "Service can insert notifications"
  ON public.task_notifications
  FOR INSERT
  WITH CHECK (true);

-- Create function to notify users when a task is created/assigned
CREATE OR REPLACE FUNCTION public.notify_users_on_task_creation()
RETURNS TRIGGER AS $$
DECLARE
  dept_user RECORD;
  doc_data JSONB;
  doc_name TEXT;
  workflow_name TEXT;
BEGIN
  -- Get document data for the notification message
  SELECT document_data, w.name INTO doc_data, workflow_name
  FROM public.workflow_instances wi
  JOIN public.workflows w ON wi.workflow_id = w.id
  WHERE wi.id = NEW.workflow_instance_id;
  
  -- Extract document name from document_data
  doc_name := COALESCE(
    doc_data->'fields'->0->>'value',
    'New Document'
  );
  
  -- Notify all users in the assigned department
  FOR dept_user IN 
    SELECT DISTINCT user_id 
    FROM public.user_departments 
    WHERE department_id = NEW.assigned_department_id
  LOOP
    INSERT INTO public.task_notifications (
      user_id,
      task_id,
      workflow_instance_id,
      notification_type,
      title,
      message
    ) VALUES (
      dept_user.user_id,
      NEW.id,
      NEW.workflow_instance_id,
      'task_assigned',
      'New Task Assigned',
      'A new document "' || doc_name || '" requires your attention in workflow "' || COALESCE(workflow_name, 'Unknown') || '"'
    );
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for task creation notifications
CREATE TRIGGER on_task_created_notify_users
  AFTER INSERT ON public.workflow_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_users_on_task_creation();

-- Enable realtime for the notifications table
ALTER PUBLICATION supabase_realtime ADD TABLE public.task_notifications;