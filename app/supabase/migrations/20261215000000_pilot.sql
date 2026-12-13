-- =====================================================================
-- Pilot sinov taqvimi: boshlanish/tugash va diagnostika sanalari, tajriba guruhi uchun
-- haftalik oʻyin rejasi. Bitta umumiy reja (settings, id = 1): administrator yozadi,
-- pedagoglar oʻqiydi (sanalar maxfiy emas).
--   pilot = {"start":"2027-01-11","end":"2027-03-07","pre":"...","mid":"...","post":"...","minWeekly":2}
-- =====================================================================

alter table public.settings add column if not exists pilot jsonb not null default '{}'::jsonb;
alter table public.settings add constraint settings_pilot_shape
  check (jsonb_typeof(pilot) = 'object' and octet_length(pilot::text) <= 2000);

-- yozish faqat administrator uchun: settings_admin_upd siyosati (init) cheklaydi
grant update (pilot) on public.settings to authenticated;
