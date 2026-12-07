-- Branch 514 platform: step 4, sign in with the employee (SAP) number instead of a name.
-- The login email becomes <number>@branch514.app (e.g. 123456@branch514.app). Name logins (ali@...) keep working.
alter table public.people add column if not exists emp_no text unique;

create or replace function public.link_person() returns trigger language plpgsql security definer set search_path = public as
$$ declare k text := lower(split_part(new.email, '@', 1));
begin
  update public.people set user_id = new.id where (key = k or emp_no = k) and user_id is null;
  return new;
end $$;
