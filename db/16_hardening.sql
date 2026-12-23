-- Branch 514 platform: step 16, safer permissions (23 Dec 2026 review). Run once in Supabase → SQL Editor. Safe to run again.
-- Before this file the permission switches (Settings → Permissions) only hid buttons. Now the database checks them too:
--   * only people with «upload» can save calculated numbers or upload report files; only «track» can log a follow-up result
--   * each settings set needs its own permission; nobody but the admin can change who may read a data set
--   * a pharmacist with «upload» can now finish «Update numbers now» (it used to stop at the cash-drawer set, which stays admin only)
--   * a new login is linked to a team member only when its address ends with @branch514.app
begin;

-- does the caller hold permission p? Same rules as js/app.js can(): admin = all, a personal switch wins, otherwise the role default
create or replace function public.has_perm(p text) returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select case when role = 'admin' then true
     when jsonb_typeof(perms -> p) = 'boolean' then (perms ->> p)::boolean
     when role = 'pharmacist' then p in ('home','branch','daily','team','comp','cash','was','ins','inv','orders','stock','reports','shifts','tasks','upload','track','callWorker')
     when role in ('assistant','worker') then p = 'tasks' else false end
   from public.people where user_id = auth.uid() and active), false) $$;

-- may the caller save data set n straight from the browser?
create or replace function public.ds_can_write(n text) returns boolean language sql stable security definer set search_path = public as
$$ select public.is_admin() or (public.is_pharm() and case
     when n in ('drawer', 'shifts', 'cfg_backup', 'bot_runs') then false
     when n = 'cfg_orders' then public.has_perm('cfgOrders')
     when n = 'cfg_tracking' then public.has_perm('cfgTrack')
     when n in ('cfg_targets', 'cfg_comp') then public.has_perm('cfgTargets')
     when n = 'cfg_area' then public.has_perm('area')
     when n like 'cfg\_%' then false
     when n in ('ord_ver', 'urgent_done') then public.has_perm('orders')
     when n = 'man_rev' then public.has_perm('daily')
     else public.has_perm('upload') end) $$;

drop policy if exists ds_write on public.datasets;
drop policy if exists ds_update on public.datasets;
create policy ds_write  on public.datasets for insert to authenticated with check (public.ds_can_write(name) and (public.is_admin() or audience = 'pharm'));
create policy ds_update on public.datasets for update to authenticated using (public.ds_can_write(name) and (public.is_admin() or audience = 'pharm'))
  with check (public.ds_can_write(name) and (public.is_admin() or audience = 'pharm'));

-- «Update numbers now» saves through this function: the database, not the browser, decides who can read each set
create or replace function public.save_dataset(p_name text, p_data jsonb, p_as_of date default null) returns void language plpgsql security definer set search_path = public as
$$ begin
  if not (public.is_pharm() and public.has_perm('upload')) then raise exception 'no permission to update the numbers' using errcode = '42501'; end if;
  if p_name like 'cfg\_%' or p_name in ('ord_ver', 'urgent_done', 'man_rev', 'bot_runs') or p_name !~ '^[a-z0-9_]{2,60}$' then raise exception 'data set % cannot be saved here', p_name using errcode = '42501'; end if;
  insert into public.datasets (name, audience, data, as_of, updated_by, updated_at)
  values (p_name, case when p_name in ('drawer', 'shifts') then 'admin' else 'pharm' end, p_data, p_as_of, public.my_key(), now())
  on conflict (name) do update set audience = excluded.audience, data = excluded.data, as_of = excluded.as_of, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
end $$;

-- report files
drop policy if exists reports_upload on storage.objects;
drop policy if exists reports_update on storage.objects;
create policy reports_upload on storage.objects for insert to authenticated with check (bucket_id = 'reports' and public.is_pharm() and public.has_perm('upload'));
create policy reports_update on storage.objects for update to authenticated using (bucket_id = 'reports' and public.is_pharm() and public.has_perm('upload'))
  with check (bucket_id = 'reports' and public.is_pharm() and public.has_perm('upload'));
drop policy if exists rf_write on public.report_files;
drop policy if exists rf_update on public.report_files;
create policy rf_write  on public.report_files for insert to authenticated with check (public.is_pharm() and public.has_perm('upload') and uploaded_by = public.my_key());
create policy rf_update on public.report_files for update to authenticated using (public.is_pharm() and public.has_perm('upload'))
  with check (public.is_pharm() and public.has_perm('upload') and uploaded_by = public.my_key());

-- follow-up results (the bot keeps its own rule ta_bot_add)
drop policy if exists ta_add on public.tracking_actions;
create policy ta_add on public.tracking_actions for insert to authenticated with check (public.is_pharm() and public.has_perm('track') and by_key = public.my_key());

-- a worker sees his task as done also when a pharmacist marked it for him
drop policy if exists done_read on public.task_done;
create policy done_read on public.task_done for select to authenticated using (public.is_pharm() or by_key = public.my_key()
  or exists (select 1 from public.tasks t where t.id = task and t.assignee = public.my_key()));

-- a new login is linked only when it was made with the platform's own address (employee number or name @branch514.app)
create or replace function public.link_person() returns trigger language plpgsql security definer set search_path = public as
$$ declare k text := lower(split_part(new.email, '@', 1));
begin
  if lower(split_part(new.email, '@', 2)) = 'branch514.app' then
    update public.people set user_id = new.id where (key = k or emp_no = k) and user_id is null;
  end if;
  return new;
end $$;

revoke all on function public.has_perm(text), public.ds_can_write(text), public.save_dataset(text, jsonb, date), public.set_my_prefs(text, text) from public, anon;
grant execute on function public.has_perm(text), public.ds_can_write(text), public.save_dataset(text, jsonb, date), public.set_my_prefs(text, text) to authenticated;
commit;
