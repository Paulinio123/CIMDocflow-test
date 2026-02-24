-- Drop and recreate the generate_api_key function to use gen_random_uuid instead
CREATE OR REPLACE FUNCTION public.generate_api_key()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  key TEXT;
BEGIN
  -- Generate API key using multiple UUIDs for randomness
  key := 'dk_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  RETURN key;
END;
$$;