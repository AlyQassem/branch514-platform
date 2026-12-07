-- 13: correct patient mobiles read by the bot from Wasfaty (patient details, read only) + run kind «phones».
-- Run once in the Supabase SQL Editor, AFTER 11 and 12.

create table if not exists public.bot_phones (
  pkey    text primary key,                                  -- patient ID (same as tracking_actions.pkey / trk_was pid)
  phone   text not null check (phone ~ '^05[0-9]{8}$'),      -- 05xxxxxxxx only
  read_at timestamptz not null default now()                 -- when the bot read it on Wasfaty
);
alter table public.bot_phones enable row level security;
drop policy if exists bp_read on public.bot_phones;
drop policy if exists bp_bot_add on public.bot_phones;
drop policy if exists bp_bot_upd on public.bot_phones;
-- admin + pharmacists read; the bot also reads (Postgres needs it for upsert «merge-duplicates»)
create policy bp_read    on public.bot_phones for select to authenticated using (public.is_pharm() or public.is_bot());
create policy bp_bot_add on public.bot_phones for insert to authenticated with check (public.is_bot());
create policy bp_bot_upd on public.bot_phones for update to authenticated using (public.is_bot()) with check (public.is_bot());
revoke all on public.bot_phones from anon;
grant select, insert, update on public.bot_phones to authenticated;

-- run kind «phones»: only fetch the missing mobiles, no authorization requests
alter table public.bot_jobs drop constraint if exists bot_jobs_kind_check;
alter table public.bot_jobs add constraint bot_jobs_kind_check check (kind in ('track','full','only','phones'));
