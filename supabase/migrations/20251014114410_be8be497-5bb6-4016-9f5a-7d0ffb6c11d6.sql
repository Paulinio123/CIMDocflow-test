-- Fix search_path for advice notification functions
CREATE OR REPLACE FUNCTION public.notify_advisor_on_advice_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.advice_notifications (advice_request_id, user_id, notification_type)
  VALUES (NEW.id, NEW.advisor_user_id, 'request_created');
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_requester_on_advice_provided()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'answered' AND OLD.status = 'pending' THEN
    INSERT INTO public.advice_notifications (advice_request_id, user_id, notification_type)
    VALUES (NEW.id, NEW.requesting_user_id, 'advice_provided');
  END IF;
  
  RETURN NEW;
END;
$$;