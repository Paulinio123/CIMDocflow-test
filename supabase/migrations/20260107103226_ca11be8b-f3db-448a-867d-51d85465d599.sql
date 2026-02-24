-- Add body column to sent_emails table to store the original email content
ALTER TABLE public.sent_emails 
ADD COLUMN body TEXT;