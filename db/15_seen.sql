-- 15: who is active on the platform (admin view). Each signed-in browser sends a small heartbeat
-- (every 2 minutes while the page is open): user key, a random id for that browser, a device label, the page.
-- Only the admin can read it. Run once in the Supabase SQL Editor (after 01).

create table if not exists public.user_seen (
  key        text not null,
  device_id  text not null check (length(device_id) between 6 and 40),
  device     text,                                   -- e.g. «Android · Chrome»
  page       text,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  primary key (key, device_id)
);
alter table public.user_seen enable row level security;
drop policy if exists us_admin_read on public.user_seen;
create policy us_admin_read on public.user_seen for select to authenticated using (public.is_admin());
revoke all on public.user_seen from anon, authenticated;
grant select on public.user_seen to authenticated;

-- the only way to write: a heartbeat for MYSELF (key comes from the login, never from the browser)
create or replace function public.touch_seen(p_device_id text, p_device text, p_page text)
returns void language plpgsql security definer set search_path = public as $$
declare k text := public.my_key();
begin
  if k is null then return; end if;
  insert into public.user_seen (key, device_id, device, page) values (k, left(p_device_id, 40), left(p_device, 60), left(p_page, 30))
  on conflict (key, device_id) do update set device = excluded.device, page = excluded.page, last_seen = now();
  delete from public.user_seen where last_seen < now() - interval '60 days';
end $$;
revoke all on function public.touch_seen(text, text, text) from public, anon;
grant execute on function public.touch_seen(text, text, text) to authenticated;
