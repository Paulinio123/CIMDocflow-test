
-- Fix the notify_users_on_task_creation function to handle special characters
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
  
  -- Extract document name from document_data with proper fallback chain:
  -- 1. Try fileName (without extension)
  -- 2. Try invoice_number (without prefix to avoid JSON issues)
  -- 3. Fall back to 'New Document'
  doc_name := COALESCE(
    -- Get fileName and remove extension
    NULLIF(regexp_replace(doc_data->>'fileName', '\.[^.]+$', ''), ''),
    -- Or use invoice number directly (removed "Factuur " prefix)
    NULLIF(doc_data->>'invoice_number', ''),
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
      format('A new document "%s" requires your attention in workflow "%s"', doc_name, COALESCE(workflow_name, 'Unknown'))
    );
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
