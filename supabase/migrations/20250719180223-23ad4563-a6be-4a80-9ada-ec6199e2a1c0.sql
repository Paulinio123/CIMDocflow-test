-- Create cron job to automatically export completed documents every 5 minutes
SELECT cron.schedule(
  'auto-export-docflowuit',
  '*/5 * * * *', -- Every 5 minutes
  $$
  SELECT
    net.http_post(
        url:='https://zlfrslthrfhvmuletyil.supabase.co/functions/v1/export-completed-documents?format=auto',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsZnJzbHRocmZodm11bGV0eWlsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjY1NTY4MiwiZXhwIjoyMDY4MjMxNjgyfQ.E9y2YMLroBZtSTJlnPOPCOdNQu9mDQqFqrXNxQQYlmM"}'::jsonb,
        body:='{"automated": true}'::jsonb
    ) as request_id;
  $$
);

-- Check if the cron job was created successfully
SELECT jobname, schedule, command FROM cron.job WHERE jobname = 'auto-export-docflowuit';