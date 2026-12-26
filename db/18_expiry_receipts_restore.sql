-- Branch 514 platform: step 18 (Dr Ali 27 Dec 2026). Run once in Supabase → SQL Editor. Safe to run again. Works with or without db/16 and db/17.
--   expiry_items     near-expiry log typed or scanned on the shelf (no company report carries expiry dates)
--   order_receipts   what arrived from every order placed on OPEX
--   save_incentive / my_incentive   incentive figures: each pharmacist gets only their own line, the admin gets all
--   restore_rows     puts the rows of a backup file back (admin only); «check» counts and changes nothing
begin;

-- may the caller use page p? Same rule as can() in js/app.js: admin yes, a personal switch wins, otherwise the default roles
create or replace function public.page_ok(p text, p_roles text[]) returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'admin' or (role <> 'bot' and case when jsonb_typeof(perms -> p) = 'boolean' then (perms ->> p)::boolean else role = any (p_roles) end)
   from public.people where user_id = auth.uid() and active), false) $$;
create or replace function public.expiry_ok() returns boolean language sql stable security definer set search_path = public as
$$ select public.page_ok('expiry', array['pharmacist', 'assistant', 'worker']) $$;

-- ---------- expiry log ----------
create table if not exists public.expiry_items (
  id         uuid primary key default gen_random_uuid(),
  code       text not null default '' check (length(code) <= 20),
  item       text not null check (length(item) between 1 and 200),
  expiry     date not null,                             -- last day of the month when the pack shows month/year only
  qty        numeric(10,2) not null check (qty > 0 and qty < 100000),
  note       text not null default '' check (length(note) <= 200),
  status     text not null default 'open' check (status in ('open', 'sold', 'returned', 'moved', 'scrapped', 'void')),   -- void = typed by mistake
  by_key     text not null default public.my_key(),
  created_at timestamptz not null default now(),
  closed_by  text,
  closed_at  timestamptz,
  hist       jsonb not null default '[]'::jsonb
);
create index if not exists expiry_items_open on public.expiry_items (expiry) where status = 'open';

create or replace function public.expiry_stamp() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  if tg_op = 'INSERT' then
    new.by_key := coalesce(public.my_key(), new.by_key); new.created_at := now(); new.hist := '[]'::jsonb; new.status := 'open'; new.closed_by := null; new.closed_at := null;
  else
    new.id := old.id; new.by_key := old.by_key; new.created_at := old.created_at;
    new.hist := old.hist || jsonb_build_array((to_jsonb(old) - 'hist') || jsonb_build_object('changed_by', public.my_key(), 'changed_at', now()));
    if new.status = 'open' then new.closed_by := null; new.closed_at := null;
    elsif old.status is distinct from new.status then new.closed_by := public.my_key(); new.closed_at := now();
    else new.closed_by := old.closed_by; new.closed_at := old.closed_at; end if;
  end if;
  return new;
end $$;
drop trigger if exists expiry_stamp on public.expiry_items;
create trigger expiry_stamp before insert or update on public.expiry_items for each row execute function public.expiry_stamp();

alter table public.expiry_items enable row level security;
drop policy if exists ex_read on public.expiry_items;
drop policy if exists ex_add  on public.expiry_items;
drop policy if exists ex_edit on public.expiry_items;
create policy ex_read on public.expiry_items for select to authenticated using (public.expiry_ok());
create policy ex_add  on public.expiry_items for insert to authenticated with check (public.expiry_ok());
-- workers and assistants correct what they typed themselves; pharmacists correct and close everything
create policy ex_edit on public.expiry_items for update to authenticated
  using (public.expiry_ok() and (public.is_pharm() or (by_key = public.my_key() and status = 'open')))
  with check (public.expiry_ok() and (public.is_pharm() or (by_key = public.my_key() and status in ('open', 'void'))));

-- names, codes and barcodes for the search box. Workers cannot read the item master itself; stock and price go to pharmacists only
create or replace function public.item_names() returns jsonb language plpgsql stable security definer set search_path = public as
$$ declare d jsonb; c jsonb; a int; b int; n int; s int; p int; ph boolean := public.is_pharm();
begin
  if not public.expiry_ok() then raise exception 'no permission for the expiry page' using errcode = '42501'; end if;
  select data into d from public.datasets where name = 'item_master'; if d is null then return '[]'::jsonb; end if;
  c := d -> 'cols';
  select max(i) filter (where x = 'Material'), max(i) filter (where x = 'Item name'), max(i) filter (where x = 'Barcode(s)'), max(i) filter (where x = 'Stock now'), max(i) filter (where x = 'Avg selling price inc VAT')
    into a, n, b, s, p from (select x, (o - 1)::int as i from jsonb_array_elements_text(c) with ordinality t(x, o)) q;
  if a is null or n is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_array(r ->> a, r ->> n, r ->> b, case when ph then r -> s end, case when ph then r -> p end)) from jsonb_array_elements(d -> 'rows') r), '[]'::jsonb);
end $$;

-- ---------- what arrived from an order ----------
create table if not exists public.order_receipts (
  ord     text not null check (length(ord) between 5 and 80),      -- the order in the «placed» log: tab + time
  code    text not null check (length(code) between 1 and 20),
  ordered numeric(10,2) not null,
  got     numeric(10,2) not null check (got >= 0),
  by_key  text not null default public.my_key(),
  at      timestamptz not null default now(),
  primary key (ord, code)
);
create or replace function public.receipt_stamp() returns trigger language plpgsql security definer set search_path = public as
$$ begin new.by_key := coalesce(public.my_key(), new.by_key); new.at := now(); return new; end $$;
drop trigger if exists receipt_stamp on public.order_receipts;
create trigger receipt_stamp before insert or update on public.order_receipts for each row execute function public.receipt_stamp();
alter table public.order_receipts enable row level security;
drop policy if exists or_read on public.order_receipts;
drop policy if exists or_add  on public.order_receipts;
drop policy if exists or_edit on public.order_receipts;
create policy or_read on public.order_receipts for select to authenticated using (public.page_ok('orders', array['pharmacist']));
create policy or_add  on public.order_receipts for insert to authenticated with check (public.page_ok('orders', array['pharmacist']));
create policy or_edit on public.order_receipts for update to authenticated using (public.page_ok('orders', array['pharmacist'])) with check (public.page_ok('orders', array['pharmacist']));

-- ---------- incentive ----------
-- «Update numbers now» hands over every pharmacist's figures; the set is stored for the admin only
create or replace function public.save_incentive(p_data jsonb, p_as_of date default null) returns void language plpgsql security definer set search_path = public as
$$ begin
  if not (public.is_pharm() and public.page_ok('upload', array['pharmacist'])) then raise exception 'no permission to update the numbers' using errcode = '42501'; end if;
  insert into public.datasets (name, audience, data, as_of, updated_by, updated_at) values ('incentive', 'admin', p_data, p_as_of, public.my_key(), now())
  on conflict (name) do update set audience = 'admin', data = excluded.data, as_of = excluded.as_of, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
end $$;
-- the caller's own line of every month (admin: all lines). The line is matched on the POS user name of the caller
create or replace function public.my_incentive() returns jsonb language plpgsql stable security definer set search_path = public as
$$ declare d jsonb; u text; adm boolean := public.is_admin();
begin
  if not public.page_ok('incentive', array['pharmacist']) then raise exception 'no permission for the incentive page' using errcode = '42501'; end if;
  select data into d from public.datasets where name = 'incentive'; if d is null then return null; end if;
  if adm then return d; end if;
  select pos_user into u from public.people where key = public.my_key();
  return jsonb_set(d, '{months}', coalesce((select jsonb_agg(jsonb_set(m, '{users}', coalesce((select jsonb_object_agg(k, v) from jsonb_each(m -> 'users') e(k, v) where k = u), '{}'::jsonb)) order by o)
    from jsonb_array_elements(d -> 'months') with ordinality x(m, o)), '[]'::jsonb));
end $$;

-- ---------- restore from a backup file (admin only) ----------
-- p_mode: check = count only · missing = add the rows that are not in the database · all = also put changed rows back to the file's version
-- Row stamps (who, when, history) come from the file, so the stamping triggers are off while the rows are written. Nothing is ever deleted.
create or replace function public.restore_rows(p_table text, p_rows jsonb, p_mode text default 'check') returns jsonb language plpgsql security definer set search_path = public as
$$ declare ok text[] := array['people','roster_rotation','roster_overrides','roster_away','call_templates','tasks','task_done','tracking_actions','bot_phones','report_types','report_files','shift_cash','cash_pickups','expiry_items','order_receipts','datasets'];
  t regclass; pk text[]; cols text[]; cl text; clr text; clt text; j text; st text; n_new int; n_diff int; n_all int; n_ins int := 0; n_upd int := 0; sq text; k text := public.my_key();
begin
  if not public.is_admin() then raise exception 'only the admin can restore' using errcode = '42501'; end if;
  if not p_table = any (ok) or p_mode not in ('check', 'missing', 'all') then raise exception 'cannot restore %', p_table using errcode = '42501'; end if;
  t := to_regclass('public.' || p_table); if t is null then raise exception 'table % does not exist yet: run its SQL file first', p_table; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then return jsonb_build_object('new', 0, 'diff', 0, 'same', 0, 'added', 0, 'updated', 0); end if;
  if p_table = 'people' then p_rows := (select jsonb_agg(x - 'user_id') from jsonb_array_elements(p_rows) x); end if;   -- logins are linked again below
  if p_table = 'datasets' then p_rows := coalesce((select jsonb_agg(x) from jsonb_array_elements(p_rows) x where x ->> 'name' <> 'cfg_backup'), '[]'::jsonb); end if;
  select array_agg(a.attname::text) into pk from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey) where i.indrelid = t and i.indisprimary;
  -- only the columns the file knows: a column added after the backup keeps its default
  select array_agg(a.attname::text order by a.attnum) into cols from pg_attribute a where a.attrelid = t and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
    and a.attname in (select distinct jsonb_object_keys(x) from jsonb_array_elements(p_rows) x);
  if cols is null then return jsonb_build_object('new', 0, 'diff', 0, 'same', 0, 'added', 0, 'updated', 0); end if;
  if not cols @> pk then raise exception 'the file has no key column for %', p_table; end if;
  select string_agg(quote_ident(c), ', '), string_agg('r.' || quote_ident(c), ', '), string_agg('t.' || quote_ident(c), ', '), string_agg(format('%1$I = r.%1$I', c), ', ') filter (where not c = any (pk))
    into cl, clr, clt, st from unnest(cols) c;
  select string_agg(format('t.%1$I = r.%1$I', c), ' and ') into j from unnest(pk) c;
  execute format('select count(*) filter (where t.%1$I is null), count(*) filter (where t.%1$I is not null and row(%2$s) is distinct from row(%3$s)), count(*)
    from jsonb_populate_recordset(null::%4$s, $1) r left join %4$s t on %5$s', pk[1], clr, clt, t, j) into n_new, n_diff, n_all using p_rows;
  if p_mode <> 'check' then
    execute format('alter table %s disable trigger user', t);
    execute format('insert into %1$s (%2$s) select %3$s from jsonb_populate_recordset(null::%1$s, $1) r on conflict do nothing', t, cl, clr) using p_rows;
    get diagnostics n_ins = row_count;
    if p_mode = 'all' and st is not null then
      -- the admin's own row stays as it is, so a wrong file can never lock the admin out
      execute format('update %1$s t set %2$s from jsonb_populate_recordset(null::%1$s, $1) r where %3$s and row(%4$s) is distinct from row(%5$s) %6$s', t, st, j, clr, clt,
        case when p_table = 'people' then format('and t.key <> %L', k) else '' end) using p_rows;
      get diagnostics n_upd = row_count;
    end if;
    execute format('alter table %s enable trigger user', t);
    if p_table = 'people' then
      update public.people p set user_id = u.id from auth.users u where p.user_id is null and lower(split_part(u.email, '@', 2)) = 'branch514.app'
        and lower(split_part(u.email, '@', 1)) in (p.key, p.emp_no) and not exists (select 1 from public.people q where q.user_id = u.id);
    end if;
    if p_table = 'tracking_actions' then sq := pg_get_serial_sequence('public.tracking_actions', 'id');   -- new results must not reuse a restored number
      if sq is not null then perform setval(sq, greatest((select coalesce(max(id), 1) from public.tracking_actions), (select last_value from public.tracking_actions_id_seq))); end if; end if;
  end if;
  return jsonb_build_object('new', n_new, 'diff', n_diff, 'same', n_all - n_new - n_diff, 'added', n_ins, 'updated', n_upd);
end $$;

revoke all on public.expiry_items, public.order_receipts from anon, authenticated;
grant select, insert, update on public.expiry_items to authenticated;
grant select, insert, update on public.order_receipts to authenticated;
revoke all on function public.page_ok(text, text[]), public.expiry_ok(), public.item_names(), public.save_incentive(jsonb, date), public.my_incentive(), public.restore_rows(text, jsonb, text), public.expiry_stamp(), public.receipt_stamp() from public, anon;
grant execute on function public.page_ok(text, text[]), public.expiry_ok(), public.item_names(), public.save_incentive(jsonb, date), public.my_incentive(), public.restore_rows(text, jsonb, text) to authenticated;
commit;
notify pgrst, 'reload schema';
select 'Expiry, receipts, incentive and restore are ready ✓' as result;
