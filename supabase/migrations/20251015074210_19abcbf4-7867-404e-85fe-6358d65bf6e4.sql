-- Add logo_url column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- Add comment explaining the column
COMMENT ON COLUMN public.profiles.logo_url IS 'URL to the organization logo image stored in Supabase storage';