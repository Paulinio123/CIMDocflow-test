-- Add admin role to paul@kcnl.eu
INSERT INTO public.user_roles (user_id, role)
VALUES ('f11c51b3-f02f-43ea-80e4-a0ce60b8fd7b', 'admin'::app_role)
ON CONFLICT (user_id, role) DO NOTHING;