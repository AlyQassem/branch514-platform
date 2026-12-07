-- 08: team results for the tracking pages (cash, Wasfaty, insurance). Run once in the Supabase SQL Editor.
-- One row per call/result. Patient data stays here (behind RLS, pharmacists only), never in the repository.
create table if not exists public.tracking_actions (
  id       bigserial primary key,
  tracker  text not null check (tracker in ('cash','was','ins')),
  row_key  text not null,          -- cash: phone|segment · was: prescription reference · ins: patient|cycle start
  pkey     text,                   -- the patient (phone or ID) so «do not call» applies to every list row of that patient
  contact  text not null default '',
  status   text not null default '',
  note     text not null default '',
  nid      text not null default '',  -- insurance: national ID typed once by the team
  by_key   text not null default public.my_key(),
  at       timestamptz not null default now()
);
create index if not exists tracking_actions_tk on public.tracking_actions (tracker, at desc);
alter table public.tracking_actions enable row level security;
drop policy if exists ta_read on public.tracking_actions;
drop policy if exists ta_add  on public.tracking_actions;
drop policy if exists ta_del  on public.tracking_actions;
create policy ta_read on public.tracking_actions for select to authenticated using (public.is_pharm());
create policy ta_add  on public.tracking_actions for insert to authenticated with check (public.is_pharm() and by_key = public.my_key());
create policy ta_del  on public.tracking_actions for delete to authenticated using (public.is_admin() or by_key = public.my_key());
grant select, insert, delete on public.tracking_actions to authenticated;
grant usage, select on sequence public.tracking_actions_id_seq to authenticated;
revoke all on public.tracking_actions from anon;
