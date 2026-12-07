-- 09 · Per-user permissions (run once in Supabase → SQL Editor)
-- Adds a perms column to people. Only admins can update people (existing RLS),
-- so nobody can grant themselves extra permissions.
alter table public.people add column if not exists perms jsonb not null default '{}'::jsonb;
