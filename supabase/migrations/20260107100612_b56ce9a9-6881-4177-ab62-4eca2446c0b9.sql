-- Add inbox_folder column to email_credentials
ALTER TABLE public.email_credentials 
ADD COLUMN inbox_folder text DEFAULT 'Inbox';