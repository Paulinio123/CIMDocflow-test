-- Cancel the pending invitation for paul-hofman@live.nl
UPDATE public.user_invitations 
SET status = 'cancelled' 
WHERE id = '17b98e5f-fa35-4cb1-b077-7ff70539443c' AND status = 'pending';