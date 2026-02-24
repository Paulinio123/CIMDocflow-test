-- Ensure function exists (idempotent)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id, email, first_name, last_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name'
  );
  return new;
end;
$$;

-- Ensure role assignment function exists (idempotent)
create or replace function public.assign_admin_on_first_signup()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if lower(new.email) = 'admin@kcnl.eu' then
    insert into public.user_roles (user_id, role)
    values (new.id, 'admin'::app_role)
    on conflict (user_id, role) do nothing;
  else
    insert into public.user_roles (user_id, role)
    values (new.id, 'user'::app_role)
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;

-- Create trigger on auth.users to populate profiles after signup (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) THEN
    CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
  END IF;
END $$;

-- Create trigger on auth.users to assign roles after signup (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'assign_role_on_user_created'
  ) THEN
    CREATE TRIGGER assign_role_on_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.assign_admin_on_first_signup();
  END IF;
END $$;

-- One-time backfill: insert missing profiles for existing users
insert into public.profiles (user_id, email, first_name, last_name)
select u.id, u.email, u.raw_user_meta_data ->> 'first_name', u.raw_user_meta_data ->> 'last_name'
from auth.users u
left join public.profiles p on p.user_id = u.id
where p.user_id is null;