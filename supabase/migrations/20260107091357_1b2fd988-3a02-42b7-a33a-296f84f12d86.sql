-- Table to track sent emails for reply matching
CREATE TABLE public.sent_emails (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID REFERENCES public.companies(id),
  workflow_instance_id UUID REFERENCES public.workflow_instances(id),
  task_id UUID REFERENCES public.workflow_tasks(id),
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message_id TEXT, -- Office365 message ID for threading
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  sent_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table to track document activities including email replies
CREATE TABLE public.document_activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID REFERENCES public.companies(id),
  workflow_instance_id UUID REFERENCES public.workflow_instances(id),
  task_id UUID REFERENCES public.workflow_tasks(id),
  activity_type TEXT NOT NULL, -- 'email_sent', 'email_reply', 'status_change', etc.
  title TEXT NOT NULL,
  description TEXT,
  metadata JSONB, -- Store email details, sender info, etc.
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID
);

-- Enable RLS
ALTER TABLE public.sent_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_activities ENABLE ROW LEVEL SECURITY;

-- RLS policies for sent_emails
CREATE POLICY "Users can view sent emails for their company"
ON public.sent_emails FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Users can insert sent emails for their company"
ON public.sent_emails FOR INSERT
WITH CHECK (company_id = public.get_user_company_id() OR public.is_super_admin());

-- RLS policies for document_activities
CREATE POLICY "Users can view activities for their company"
ON public.document_activities FOR SELECT
USING (company_id = public.get_user_company_id() OR public.is_super_admin());

CREATE POLICY "Users can insert activities for their company"
ON public.document_activities FOR INSERT
WITH CHECK (company_id = public.get_user_company_id() OR public.is_super_admin());

-- Service role needs access for edge functions
CREATE POLICY "Service role can manage sent_emails"
ON public.sent_emails FOR ALL
USING (true)
WITH CHECK (true);

CREATE POLICY "Service role can manage document_activities"
ON public.document_activities FOR ALL
USING (true)
WITH CHECK (true);

-- Index for faster subject matching
CREATE INDEX idx_sent_emails_subject ON public.sent_emails(subject);
CREATE INDEX idx_sent_emails_company ON public.sent_emails(company_id);
CREATE INDEX idx_document_activities_workflow ON public.document_activities(workflow_instance_id);
CREATE INDEX idx_document_activities_task ON public.document_activities(task_id);