-- Migration: Add delete_reader RPC for admins
-- Description: Allows the official admin to permanently delete a reader from auth.users
-- (cascading to public.profiles), enabling the user to re-register if needed.

create or replace function public.delete_reader(target_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'only admins may delete readers' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.profiles
     where id = target_id and lower(email) = 'cnviegas@unicamp.br'
  ) then
    raise exception 'cannot delete the main admin account' using errcode = 'P0001';
  end if;

  delete from auth.users where id = target_id;
end;
$$;

revoke execute on function public.delete_reader(uuid) from anon, public;
grant execute on function public.delete_reader(uuid) to authenticated;
