-- 12: details the bot sends with OPEN prescriptions (for Rx that are not in the trk_was list). Run once, after 11.
-- Same protection as the rest of tracking_actions (RLS: admin + pharmacists read; the bot inserts Wasfaty rows only).
alter table public.tracking_actions add column if not exists extra jsonb not null default '{}'::jsonb;
-- {"name": "...", "phone": "05…", "value": 412.5, "items": "Lantus Solostar × 2 | …", "last_dispense": "2026-11-20 14:05", "source": "auth"}
