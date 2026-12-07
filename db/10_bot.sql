-- 10: a login for the Wasfaty tracking bot (Dr Ali's «Automation» project) + the new style names. Run once in the Supabase SQL Editor.
-- The bot signs in like a person (email + password) with the PUBLIC publishable key, so Row Level Security applies to it.
-- It never needs the service_role key.

-- 1) the bot's person row (hidden from the platform screens; its results show as «🤖 البوت»)
insert into public.people (key, role, name_en, name_ar, lang, pal, active)
values ('wasbot', 'pharmacist', 'Wasfaty Bot', 'بوت وصفتي', 'ar', 'midnight', true)
on conflict (key) do nothing;

-- 2) then in Authentication → Users → Add user: email  wasbot@branch514.app , a long password, tick «Auto Confirm User».
--    The trigger links that login to the row above. Put the email + password in the bot's config on the laptop only.

-- 3) styles added on 7 Dec (so saving them no longer fails with people_pal_check)
alter table public.people drop constraint if exists people_pal_check;
alter table public.people add constraint people_pal_check
  check (pal in ('midnight','ivory','ocean','saffron','slate','mint','oceanday','saffronnight'));
