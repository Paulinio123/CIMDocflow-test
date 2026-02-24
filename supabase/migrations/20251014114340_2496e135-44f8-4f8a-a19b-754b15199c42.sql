-- Create advice request status enum
CREATE TYPE advice_request_status AS ENUM ('pending', 'answered', 'cancelled');

-- Create advice_requests table
CREATE TABLE public.advice_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_instance_id UUID NOT NULL REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.workflow_tasks(id) ON DELETE CASCADE,
  requesting_user_id UUID NOT NULL,
  advisor_user_id UUID NOT NULL,
  request_message TEXT,
  advice_response TEXT,
  status advice_request_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  answered_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT different_users CHECK (requesting_user_id != advisor_user_id)
);

-- Enable RLS
ALTER TABLE public.advice_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own advice requests"
  ON public.advice_requests
  FOR SELECT
  USING (
    auth.uid() = requesting_user_id OR 
    auth.uid() = advisor_user_id
  );

CREATE POLICY "Users can create advice requests"
  ON public.advice_requests
  FOR INSERT
  WITH CHECK (auth.uid() = requesting_user_id);

CREATE POLICY "Advisors can update their advice responses"
  ON public.advice_requests
  FOR UPDATE
  USING (auth.uid() = advisor_user_id)
  WITH CHECK (auth.uid() = advisor_user_id);

CREATE POLICY "Requesters can cancel their requests"
  ON public.advice_requests
  FOR UPDATE
  USING (
    auth.uid() = requesting_user_id AND 
    status = 'pending'
  )
  WITH CHECK (
    auth.uid() = requesting_user_id AND 
    status = 'cancelled'
  );

-- Create index for faster queries
CREATE INDEX idx_advice_requests_requesting_user ON public.advice_requests(requesting_user_id);
CREATE INDEX idx_advice_requests_advisor_user ON public.advice_requests(advisor_user_id);
CREATE INDEX idx_advice_requests_task ON public.advice_requests(task_id);
CREATE INDEX idx_advice_requests_status ON public.advice_requests(status);

-- Create notifications table for advice requests
CREATE TABLE public.advice_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advice_request_id UUID NOT NULL REFERENCES public.advice_requests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  notification_type TEXT NOT NULL, -- 'request_created', 'advice_provided'
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on notifications
ALTER TABLE public.advice_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
  ON public.advice_notifications
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON public.advice_notifications
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create function to auto-create notification when advice is requested
CREATE OR REPLACE FUNCTION public.notify_advisor_on_advice_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.advice_notifications (advice_request_id, user_id, notification_type)
  VALUES (NEW.id, NEW.advisor_user_id, 'request_created');
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_advice_request_created
  AFTER INSERT ON public.advice_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_advisor_on_advice_request();

-- Create function to notify requester when advice is provided
CREATE OR REPLACE FUNCTION public.notify_requester_on_advice_provided()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.status = 'answered' AND OLD.status = 'pending' THEN
    INSERT INTO public.advice_notifications (advice_request_id, user_id, notification_type)
    VALUES (NEW.id, NEW.requesting_user_id, 'advice_provided');
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_advice_provided
  AFTER UPDATE ON public.advice_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_requester_on_advice_provided();