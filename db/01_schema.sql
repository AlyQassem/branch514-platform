-- Branch 514 platform: database schema v1 (people, roster, worker tasks, WhatsApp call templates)
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run.
-- Every table has Row Level Security: nobody reads or writes anything unless a policy below allows it.
-- Logins: each person signs in with  <key>@branch514.app  (e.g. ali@branch514.app) + a password the admin sets.
-- No patient data in this file.

create extension if not exists pgcrypto;

-- ---------- people ----------
create table if not exists public.people (
  key        text primary key,                       -- ali, ahmed, laila, morouj, waheed, saeed
  user_id    uuid unique references auth.users(id) on delete set null,
  role       text not null check (role in ('admin','pharmacist','assistant','worker')),
  name_en    text not null,
  name_ar    text not null,
  gender     text not null default 'm' check (gender in ('m','f')),
  pos_user   text,                                   -- user name in the POS reports
  lang       text not null default 'en' check (lang in ('en','ar','hi','bn')),
  pal        text not null default 'midnight' check (pal in ('midnight','ivory','ocean','saffron')),
  phone      text,                                   -- workers' WhatsApp, 05XXXXXXXX
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- who is calling (security definer so policies can use it without recursion)
create or replace function public.my_key() returns text language sql stable security definer set search_path = public as
$$ select key from public.people where user_id = auth.uid() and active $$;
create or replace function public.my_role() returns text language sql stable security definer set search_path = public as
$$ select role from public.people where user_id = auth.uid() and active $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(public.my_role() = 'admin', false) $$;
create or replace function public.is_pharm() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(public.my_role() in ('admin','pharmacist'), false) $$;

-- link a new login to its person by the part before @
create or replace function public.link_person() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  update public.people set user_id = new.id where key = lower(split_part(new.email, '@', 1)) and user_id is null;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.link_person();

-- a person may change only their own style and language
create or replace function public.set_my_prefs(p_lang text, p_pal text) returns void language sql security definer set search_path = public as
$$ update public.people set lang = coalesce(p_lang, lang), pal = coalesce(p_pal, pal) where user_id = auth.uid() $$;

-- ---------- roster ----------
create table if not exists public.roster_rotation (
  id    int primary key default 1 check (id = 1),     -- one row
  start date  not null,
  week  jsonb not null,                               -- {"ali":[6,18], ...}
  swap  jsonb not null                                -- [["ali","ahmed"],["laila","morouj"]]
);
create table if not exists public.roster_overrides (
  id uuid primary key default gen_random_uuid(),
  d_from date not null, d_to date not null check (d_to >= d_from),
  shifts jsonb not null, note text, created_at timestamptz default now()
);
create table if not exists public.roster_away (
  id uuid primary key default gen_random_uuid(),
  person text not null references public.people(key) on update cascade,
  d_from date not null, d_to date not null check (d_to >= d_from),
  why text not null check (why in ('cover','transfer','leave')), place text, created_at timestamptz default now()
);

-- ---------- worker tasks ----------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  icon text not null default 'tasks',
  title jsonb not null,                               -- {"en":..,"ar":..,"hi":..,"bn":..}
  assignee text references public.people(key) on update cascade,
  every text not null default 'daily' check (every in ('daily','weekly','once')),
  due date, active boolean not null default true, created_at timestamptz default now()
);
create table if not exists public.task_done (
  task uuid references public.tasks(id) on delete cascade,
  day  date not null,
  by_key text not null, at timestamptz not null default now(),
  checked_by text,                                    -- pharmacist who confirmed
  primary key (task, day)
);

-- ---------- WhatsApp call templates ----------
create table if not exists public.call_templates (
  id uuid primary key default gen_random_uuid(),
  label jsonb not null, msg jsonb not null, sort int default 0
);

-- ---------- Row Level Security ----------
alter table public.people           enable row level security;
alter table public.roster_rotation  enable row level security;
alter table public.roster_overrides enable row level security;
alter table public.roster_away      enable row level security;
alter table public.tasks            enable row level security;
alter table public.task_done        enable row level security;
alter table public.call_templates   enable row level security;

-- signed-in team members read the team; only the admin changes it
create policy people_read  on public.people for select to authenticated using (public.my_key() is not null);
create policy people_admin on public.people for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy rot_read  on public.roster_rotation  for select to authenticated using (public.my_key() is not null);
create policy rot_admin on public.roster_rotation  for all    to authenticated using (public.is_admin()) with check (public.is_admin());
create policy ov_read   on public.roster_overrides for select to authenticated using (public.my_key() is not null);
create policy ov_admin  on public.roster_overrides for all    to authenticated using (public.is_admin()) with check (public.is_admin());
create policy aw_read   on public.roster_away      for select to authenticated using (public.my_key() is not null);
create policy aw_admin  on public.roster_away      for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- pharmacists see and manage all tasks; workers see their own
create policy tasks_read  on public.tasks for select to authenticated using (public.is_pharm() or assignee = public.my_key());
create policy tasks_write on public.tasks for all    to authenticated using (public.is_pharm()) with check (public.is_pharm());
create policy done_read   on public.task_done for select to authenticated using (public.is_pharm() or by_key = public.my_key());
create policy done_mark   on public.task_done for insert to authenticated with check (
  by_key = public.my_key() and (public.is_pharm() or exists (select 1 from public.tasks t where t.id = task and t.assignee = public.my_key())));
create policy done_undo   on public.task_done for delete to authenticated using (public.is_pharm() or by_key = public.my_key());
create policy done_check  on public.task_done for update to authenticated using (public.is_pharm()) with check (public.is_pharm());

create policy calls_read  on public.call_templates for select to authenticated using (public.is_pharm());
create policy calls_admin on public.call_templates for all    to authenticated using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.set_my_prefs(text, text), public.my_key(), public.my_role(), public.is_admin(), public.is_pharm() to authenticated;
revoke all on all tables in schema public from anon;
