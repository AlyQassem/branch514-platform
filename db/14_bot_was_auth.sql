-- 14: the bot may also read dataset «was_auth» (the whole Wasfaty Authorizations file, written by «Update numbers»).
-- Run once in the Supabase SQL Editor, after 11. Read only: the bot still cannot write datasets.
drop policy if exists ds_bot_read on public.datasets;
create policy ds_bot_read on public.datasets for select to authenticated using (public.is_bot() and name in ('trk_was', 'was_auth'));
