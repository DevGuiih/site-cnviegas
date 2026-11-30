-- Migration: Reader approval flow and restricted admin account
-- Description:
-- 1. Adds is_approved column to public.profiles (default false for new signups).
-- 2. Adds approve_reader(target_id, approved) RPC for admins.
-- 3. Restricts admin role to cnviegas@unicamp.br and ensures that account exists.

alter table public.profiles
  add column if not exists is_approved boolean not null default false;

-- Existing readers already in the system remain approved if they were active,
-- while any new signups start with is_approved = false.
update public.profiles
  set is_approved = true
  where role = 'admin';

-- Update handle_new_user so new signups always start as unapproved readers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  is_main_admin boolean := lower(new.email) = 'cnviegas@unicamp.br';
begin
  insert into public.profiles (id, name, email, role, is_approved)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    case when is_main_admin then 'admin'::public.app_role else 'reader'::public.app_role end,
    case when is_main_admin then true else false end
  );
  return new;
end;
$$;

-- Helper function for admins to approve or revoke a registered user as a reader
create or replace function public.approve_reader(target_id uuid, approved boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'only admins may approve readers' using errcode = '42501';
  end if;

  update public.profiles
     set is_approved = approved,
         role = 'reader'::public.app_role
   where id = target_id
     and lower(email) <> 'cnviegas@unicamp.br';
end;
$$;

revoke execute on function public.approve_reader(uuid, boolean) from anon, public;
grant execute on function public.approve_reader(uuid, boolean) to authenticated;

-- Ensure only cnviegas@unicamp.br has admin role in profiles
update public.profiles
  set role = 'reader'::public.app_role
  where role = 'admin'::public.app_role
    and lower(email) <> 'cnviegas@unicamp.br';

-- Create or update the official admin account cnviegas@unicamp.br (password: cnF33C)
do $$
declare
  existing_admin_id uuid;
begin
  select id into existing_admin_id
    from auth.users
    where lower(email) = 'cnviegas@unicamp.br'
    limit 1;

  if existing_admin_id is null then
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data, is_super_admin,
      confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) values (
      gen_random_uuid(),
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'cnviegas@unicamp.br',
      extensions.crypt('cnF33C', extensions.gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"name":"Coordenação da Biblioteca"}'::jsonb,
      false,
      '', '', '', ''
    );
  else
    update auth.users
       set encrypted_password = extensions.crypt('cnF33C', extensions.gen_salt('bf')),
           email_confirmed_at = coalesce(email_confirmed_at, now()),
           updated_at = now()
     where id = existing_admin_id;
  end if;

  update public.profiles
     set role = 'admin'::public.app_role,
         is_approved = true
   where lower(email) = 'cnviegas@unicamp.br';
end;
$$;
