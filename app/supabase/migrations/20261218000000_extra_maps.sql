-- Qoʻshimcha sayohatlarni (asosiy xaritadan tashqari) bolalarga koʻrsatish yoki yashirish.
-- Masalan, pilot vaqtida tajriba sharoiti oʻzgarmasligi uchun administrator ularni bitta belgi bilan yopadi.
alter table public.settings add column if not exists extra_maps boolean not null default true;

-- yozish faqat administrator uchun: settings_admin_upd siyosati (init) cheklaydi
grant update (extra_maps) on public.settings to authenticated;
