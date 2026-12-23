-- Branch 514 platform: step 17, cash and network of every shift + collector pickups (Dr Ali 23 Dec 2026).
-- Run once in Supabase → SQL Editor. Safe to run again (nothing recorded is lost). Works with or without db/16.
-- Later the same day: shift type (slot). If you ran the first version, run this file again.
--   shift_cash    one row per shift: day, POS, pharmacist, cash counted, network (card terminal) total.
--                 kind 'open' = old cash that was in the drawer before recording started (admin only)
--   cash_pickups  what the collector took, when, from which POS; the balance before it is stored by the database
-- A pharmacist reads and types only their own shifts, and can correct one until the next pickup from that POS.
-- Nothing is ever deleted: a removed row is marked void, and every earlier version stays in hist.
begin;

create table if not exists public.shift_cash (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'shift' check (kind in ('shift', 'open')),
  day        date not null,                             -- the day the shift started
  pos        int  not null check (pos in (1, 2)),
  person     text references public.people(key) on update cascade,
  cash       numeric(12,2) not null check (abs(cash) < 1000000),
  card       numeric(12,2) check (abs(card) < 1000000),
  note       text not null default '' check (length(note) <= 200),
  void       boolean not null default false,
  by_key     text not null default public.my_key(),
  created_at timestamptz not null default now(),
  hist       jsonb not null default '[]'::jsonb,
  check (kind = 'open' or (person is not null and card is not null))
);
-- m = morning, e = evening, n = night (saved on the day it started). Empty on rows typed before this column existed
alter table public.shift_cash add column if not exists slot text check (slot in ('m', 'e', 'n'));
create unique index if not exists shift_cash_one_open on public.shift_cash (pos) where kind = 'open' and not void;
create index if not exists shift_cash_day on public.shift_cash (pos, day);

create table if not exists public.cash_pickups (
  id         uuid primary key default gen_random_uuid(),
  pos        int  not null check (pos in (1, 2)),
  taken_at   timestamptz not null default now(),
  amount     numeric(12,2) not null check (amount > 0 and amount < 1000000),
  bal_before numeric(12,2) not null default 0,          -- set by the trigger below
  collector  text not null default '' check (length(collector) <= 80),
  note       text not null default '' check (length(note) <= 200),
  void       boolean not null default false,
  by_key     text not null default public.my_key(),
  created_at timestamptz not null default now(),
  hist       jsonb not null default '[]'::jsonb
);
create index if not exists cash_pickups_at on public.cash_pickups (pos, taken_at);

-- may the caller use the page? Same rule as can('till') in js/app.js: admin, or a pharmacist whose switch is not off
create or replace function public.till_ok() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'admin' or (role = 'pharmacist' and coalesce((perms ->> 'till')::boolean, true))
   from public.people where user_id = auth.uid() and active), false) $$;

create or replace function public.till_balance(p_pos int) returns numeric language sql stable security definer set search_path = public as
$$ select coalesce((select sum(cash) from public.shift_cash where pos = p_pos and not void), 0)
        - coalesce((select sum(amount) from public.cash_pickups where pos = p_pos and not void), 0) $$;

-- has the collector been to this POS since the row was typed? Then only the admin can change it
create or replace function public.till_locked(p_pos int, p_since timestamptz) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.cash_pickups where pos = p_pos and not void and created_at > p_since) $$;

-- the database, not the browser, sets who / when / history / balance before a pickup
create or replace function public.till_stamp() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  if tg_op = 'INSERT' then
    new.by_key := coalesce(public.my_key(), new.by_key); new.created_at := clock_timestamp(); new.hist := '[]'::jsonb; new.void := false;
    if tg_table_name = 'cash_pickups' then
      perform pg_advisory_xact_lock(514, new.pos);     -- two pickups at the same second cannot read the same balance
      new.bal_before := public.till_balance(new.pos);
    end if;
  else
    new.id := old.id; new.by_key := old.by_key; new.created_at := old.created_at;
    if tg_table_name = 'cash_pickups' then new.bal_before := old.bal_before; end if;
    new.hist := old.hist || jsonb_build_array((to_jsonb(old) - 'hist') || jsonb_build_object('changed_by', public.my_key(), 'changed_at', now()));
  end if;
  return new;
end $$;
drop trigger if exists till_stamp_s on public.shift_cash;
drop trigger if exists till_stamp_p on public.cash_pickups;
create trigger till_stamp_s before insert or update on public.shift_cash   for each row execute function public.till_stamp();
create trigger till_stamp_p before insert or update on public.cash_pickups for each row execute function public.till_stamp();

alter table public.shift_cash   enable row level security;
alter table public.cash_pickups enable row level security;
drop policy if exists sc_read on public.shift_cash;
drop policy if exists sc_add  on public.shift_cash;
drop policy if exists sc_edit on public.shift_cash;
create policy sc_read on public.shift_cash for select to authenticated using (public.is_admin() or (public.till_ok() and person = public.my_key()));
create policy sc_add  on public.shift_cash for insert to authenticated with check (public.is_admin() or (public.till_ok() and kind = 'shift' and person = public.my_key()));
create policy sc_edit on public.shift_cash for update to authenticated
  using (public.is_admin() or (public.till_ok() and kind = 'shift' and person = public.my_key() and not public.till_locked(pos, created_at)))
  with check (public.is_admin() or (public.till_ok() and kind = 'shift' and person = public.my_key() and not public.till_locked(pos, created_at)));

drop policy if exists cp_read on public.cash_pickups;
drop policy if exists cp_add  on public.cash_pickups;
drop policy if exists cp_edit on public.cash_pickups;
create policy cp_read on public.cash_pickups for select to authenticated using (public.till_ok());
create policy cp_add  on public.cash_pickups for insert to authenticated with check (public.till_ok());
-- a wrong pickup: whoever typed it can remove it the same day, the admin always
create policy cp_edit on public.cash_pickups for update to authenticated
  using (public.is_admin() or (public.till_ok() and by_key = public.my_key() and created_at > now() - interval '24 hours'))
  with check (public.is_admin() or (public.till_ok() and by_key = public.my_key()));

-- everything the page needs in one call. Pickups close the shifts from the oldest to the newest:
--   rows: the caller's shifts (admin: all) since p_from, plus older ones still waiting; left = what is still in the drawer from that shift
--   pos:  per POS: balance now, what was left after the last pickup, when and how much the last pickup was
create or replace function public.till_state(p_from date) returns jsonb language plpgsql stable security definer set search_path = public as
$$ declare adm boolean := public.is_admin(); k text := public.my_key(); out jsonb;
begin
  if not public.till_ok() then raise exception 'no permission for the shift cash page' using errcode = '42501'; end if;
  with col as (select p.pos, coalesce(sum(c.amount), 0) as got from (values (1), (2)) p(pos) left join public.cash_pickups c on c.pos = p.pos and not c.void group by p.pos),
  run as (select s.*, sum(s.cash) over (partition by s.pos order by (s.kind = 'open') desc, s.day, coalesce(position(s.slot in 'men'), 0), s.created_at, s.id) as upto from public.shift_cash s where not s.void),
  r as (select run.*, case when run.upto <= col.got then 0 when run.upto - run.cash >= col.got then run.cash else run.upto - col.got end as remain from run join col using (pos)),
  lp as (select distinct on (pos) pos, taken_at, amount, bal_before, collector, by_key from public.cash_pickups where not void order by pos, created_at desc)
  select jsonb_build_object('slots', true,
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'day', day, 'pos', pos, 'person', person, 'slot', slot, 'cash', cash, 'card', card, 'note', note, 'left', remain, 'edits', jsonb_array_length(hist),
        'can', adm or not public.till_locked(pos, created_at)) order by day, coalesce(position(slot in 'men'), 0), created_at) from r where (adm or person = k) and (day >= p_from or remain <> 0 or kind = 'open')), '[]'::jsonb),
    'pickups', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'pos', pos, 'at', taken_at, 'amount', amount, 'before', bal_before, 'collector', collector, 'by', by_key, 'note', note,
        'can', adm or (by_key = k and created_at > now() - interval '24 hours')) order by created_at desc) from public.cash_pickups where not void and taken_at >= p_from), '[]'::jsonb),
    'pos', (select jsonb_object_agg(col.pos, jsonb_build_object('bal', public.till_balance(col.pos), 'at', lp.taken_at, 'last', lp.amount, 'left', lp.bal_before - lp.amount, 'collector', lp.collector,
        'open', exists (select 1 from public.shift_cash s where s.pos = col.pos and s.kind = 'open' and not s.void),
        -- old cash = left after the last pickup; before the first pickup, the old balance typed by the admin
        'old', coalesce(lp.bal_before - lp.amount, (select s.cash from public.shift_cash s where s.pos = col.pos and s.kind = 'open' and not s.void), 0))) from col left join lp using (pos))) into out;
  return out;
end $$;

revoke all on public.shift_cash, public.cash_pickups from anon, authenticated;
grant select, insert, update on public.shift_cash, public.cash_pickups to authenticated;
revoke all on function public.till_ok(), public.till_balance(int), public.till_locked(int, timestamptz), public.till_state(date), public.till_stamp() from public, anon;
grant execute on function public.till_ok(), public.till_locked(int, timestamptz), public.till_state(date) to authenticated;
commit;
notify pgrst, 'reload schema';   -- the platform sees the new tables at once
select 'Shift cash is ready ✓' as result;
