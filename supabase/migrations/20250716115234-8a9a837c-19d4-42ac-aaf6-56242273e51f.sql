-- Manually confirm the admin email for testing purposes
UPDATE auth.users 
SET 
  email_confirmed_at = now(),
  confirmed_at = now()
WHERE email = 'admin@admin.com';