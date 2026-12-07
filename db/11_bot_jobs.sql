-- 11: run the Wasfaty bot from the platform. Run once in the Supabase SQL Editor, AFTER 10_bot.sql.
-- The bot gets its own role «bot» (least privilege): it can only see/write what is listed below, nothing else.

-- 0) role «bot» for the wasbot login (instead of pharmacist)
alter table public.people drop constraint if exists people_role_check;
alter table public.people add constraint people_role_check check (role in ('admin','pharmacist','assistant','worker','bot'));
update public.people set role = 'bot' where key = 'wasbot';
create or replace function public.is_bot() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(public.my_role() = 'bot', false) $$;

-- the bot may read the Wasfaty follow-up list (dataset trk_was) and its own past results, and add Wasfaty results
drop policy if exists ds_bot_read on public.datasets;
create policy ds_bot_read on public.datasets for select to authenticated using (public.is_bot() and name = 'trk_was');
drop policy if exists ta_bot_read on public.tracking_actions;
drop policy if exists ta_bot_add  on public.tracking_actions;
create policy ta_bot_read on public.tracking_actions for select to authenticated using (public.is_bot() and tracker = 'was');
create policy ta_bot_add  on public.tracking_actions for insert to authenticated with check (public.is_bot() and tracker = 'was' and by_key = public.my_key());

-- 1) jobs: admin asks, the bot on the laptop picks them up
create table if not exists public.bot_jobs (
  id             bigint generated always as identity primary key,
  kind           text not null check (kind in ('track','full','only')),
  params         jsonb not null default '{}'::jsonb,       -- only: {"rx": ["d1234567", ...]}
  requested_by   text not null default public.my_key(),
  requested_at   timestamptz not null default now(),
  status         text not null default 'queued' check (status in ('queued','running','done','failed','cancel_requested','cancelled')),
  started_at     timestamptz,
  finished_at    timestamptz,
  progress_done  int not null default 0,
  progress_total int not null default 0,
  counts         jsonb not null default '{}'::jsonb,       -- numbers only, e.g. {"الوصفة منتهية": 40}
  message        text not null default ''                  -- last message / error, never patient data
);
create index if not exists bot_jobs_at on public.bot_jobs (requested_at desc);
-- one job at a time
create unique index if not exists bot_jobs_one_active on public.bot_jobs ((true)) where status in ('queued','running','cancel_requested');

alter table public.bot_jobs enable row level security;
drop policy if exists bj_read on public.bot_jobs;
drop policy if exists bj_add on public.bot_jobs;
drop policy if exists bj_admin_cancel on public.bot_jobs;
drop policy if exists bj_bot_update on public.bot_jobs;
create policy bj_read on public.bot_jobs for select to authenticated using (public.is_pharm() or public.is_bot());
create policy bj_add on public.bot_jobs for insert to authenticated
  with check (public.is_admin() and requested_by = public.my_key() and status = 'queued' and progress_done = 0 and started_at is null);
create policy bj_admin_cancel on public.bot_jobs for update to authenticated using (public.is_admin() and status in ('queued','running')) with check (status = 'cancel_requested');
create policy bj_bot_update on public.bot_jobs for update to authenticated using (public.is_bot()) with check (public.is_bot());
revoke all on public.bot_jobs from anon;
grant select, insert on public.bot_jobs to authenticated;
grant update (status, started_at, finished_at, progress_done, progress_total, counts, message) on public.bot_jobs to authenticated;

-- an admin may only switch status to cancel_requested; kind / params / requester never change after the request
create or replace function public.bot_jobs_guard() returns trigger language plpgsql as
$$ begin
  if not public.is_bot() and (new.started_at is distinct from old.started_at or new.finished_at is distinct from old.finished_at
     or new.progress_done <> old.progress_done or new.progress_total <> old.progress_total or new.counts <> old.counts or new.message <> old.message) then
    raise exception 'only the bot updates progress';
  end if;
  return new; end $$;
drop trigger if exists bot_jobs_guard on public.bot_jobs;
create trigger bot_jobs_guard before update on public.bot_jobs for each row execute function public.bot_jobs_guard();

-- 2) the bot's heartbeat (one row)
create table if not exists public.bot_status (
  key       text primary key,
  last_seen timestamptz not null default now(),
  state     text not null default 'idle' check (state in ('idle','running','needs_login','error')),
  message   text not null default ''
);
alter table public.bot_status enable row level security;
drop policy if exists bs_read on public.bot_status;
drop policy if exists bs_bot_add on public.bot_status;
drop policy if exists bs_bot_upd on public.bot_status;
create policy bs_read on public.bot_status for select to authenticated using (public.is_pharm() or public.is_bot());
create policy bs_bot_add on public.bot_status for insert to authenticated with check (public.is_bot() and key = public.my_key());
create policy bs_bot_upd on public.bot_status for update to authenticated using (public.is_bot() and key = public.my_key()) with check (key = public.my_key());
revoke all on public.bot_status from anon;
grant select, insert, update on public.bot_status to authenticated;
