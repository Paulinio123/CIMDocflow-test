-- Update the function to get the correct document name (filename or invoice number)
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
  -- 2. Try invoice_number
  -- 3. Try supplier_name with invoice_number
  -- 4. Fall back to 'New Document'
  doc_name := COALESCE(
    -- Get fileName and remove extension
    NULLIF(regexp_replace(doc_data->>'fileName', '\.[^.]+$', ''), ''),
    -- Or use invoice number with prefix
    CASE WHEN doc_data->>'invoice_number' IS NOT NULL 
         THEN 'Factuur ' || doc_data->>'invoice_number' 
         ELSE NULL END,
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