-- Branch 514 platform: step 3, Reports Center (raw report files + computed results). Run once after 01 and 02.
-- Raw files go to a PRIVATE storage bucket that only pharmacists and the admin can open (patient phones live in some reports).
-- Results (numbers, order lists, tracking lists) go to public.datasets with an audience per row.

-- private bucket for the uploaded report files
insert into storage.buckets (id, name, public) values ('reports', 'reports', false) on conflict (id) do nothing;

create policy reports_read   on storage.objects for select to authenticated using (bucket_id = 'reports' and public.is_pharm());
create policy reports_upload on storage.objects for insert to authenticated with check (bucket_id = 'reports' and public.is_pharm());
create policy reports_update on storage.objects for update to authenticated using (bucket_id = 'reports' and public.is_pharm()) with check (bucket_id = 'reports' and public.is_pharm());
create policy reports_delete on storage.objects for delete to authenticated using (bucket_id = 'reports' and public.is_admin());

-- one row per uploaded file (what it is, which month, who uploaded it)
create table if not exists public.report_files (
  path        text primary key,                     -- path inside the bucket, e.g. '1 Sales & Return Report/2026/12-2026/sales.xlsx'
  kind        text not null,                        -- sales, ins_returns, wasfaty, invoices_customers, stock, targets, ... or a custom type id
  period      text,                                 -- '2026-12' for monthly files, null for cumulative ones
  size_bytes  bigint,
  uploaded_by text not null,
  uploaded_at timestamptz not null default now()
);

-- report types the company adds later: the admin registers the column names once, the platform recognises them after that
create table if not exists public.report_types (
  id          text primary key,                     -- short id, e.g. 'price_changes'
  name        jsonb not null,                       -- {"en":..,"ar":..}
  folder      text not null,                        -- folder name used in the bucket
  columns     jsonb not null,                       -- header names that identify the file
  roles       jsonb,                                -- {"date":"Col A","pharmacist":"Col B","value":"Col C"}
  header_row  int not null default 1,
  created_by  text, created_at timestamptz default now()
);

-- computed results; audience = 'all' | 'pharm' | 'admin' | 'self:<key>'
create table if not exists public.datasets (
  name        text primary key,                     -- e.g. 'kpi_team', 'me:ahmed', 'urgent_order'
  audience    text not null default 'admin',
  data        jsonb not null,
  as_of       date,                                 -- last day covered by the source reports
  updated_by  text,
  updated_at  timestamptz not null default now()
);

alter table public.report_files enable row level security;
alter table public.report_types enable row level security;
alter table public.datasets     enable row level security;

create policy rf_read   on public.report_files for select to authenticated using (public.is_pharm());
create policy rf_write  on public.report_files for insert to authenticated with check (public.is_pharm() and uploaded_by = public.my_key());
create policy rf_update on public.report_files for update to authenticated using (public.is_pharm()) with check (public.is_pharm());
create policy rf_delete on public.report_files for delete to authenticated using (public.is_admin());

create policy rt_read  on public.report_types for select to authenticated using (public.is_pharm());
create policy rt_admin on public.report_types for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy ds_read on public.datasets for select to authenticated using (
  audience = 'all' and public.my_key() is not null
  or audience = 'pharm' and public.is_pharm()
  or audience = 'admin' and public.is_admin()
  or audience = 'self:' || public.my_key()
  or public.is_admin());
create policy ds_write  on public.datasets for insert to authenticated with check (public.is_pharm());
create policy ds_update on public.datasets for update to authenticated using (public.is_pharm()) with check (public.is_pharm());
create policy ds_delete on public.datasets for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.report_files, public.report_types, public.datasets to authenticated;
revoke all on public.report_files, public.report_types, public.datasets from anon;
