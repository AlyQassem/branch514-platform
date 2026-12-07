-- Branch 514 platform: step 7, the admin sets a team member's password from the platform (My settings).
-- Runs with owner rights but refuses anyone who is not the admin. Minimum 8 characters. Also confirms the login.
create or replace function public.admin_set_password(p_key text, p_pass text) returns void
language plpgsql security definer set search_path = public, extensions as
$$ declare uid uuid;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if length(coalesce(p_pass, '')) < 8 then raise exception 'password must be at least 8 characters'; end if;
  select user_id into uid from public.people where key = p_key;
  if uid is null then raise exception 'this person has no login yet'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_pass, extensions.gen_salt('bf')),
                        email_confirmed_at = coalesce(email_confirmed_at, now())
   where id = uid;
end $$;
revoke all on function public.admin_set_password(text, text) from public, anon;
grant execute on function public.admin_set_password(text, text) to authenticated;
