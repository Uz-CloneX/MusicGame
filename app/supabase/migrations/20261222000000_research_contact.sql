-- Tadqiqotchi bilan bogʻlanish (rozilik xatida chiqadi): ism va telefon.
-- settings jadvalini mehmonlar va anonim kirgan bolalar ham oʻqiydi, shuning uchun bu maʼlumot alohida:
-- faqat faol pedagog va administrator oʻqiydi, faqat administrator oʻzgartiradi.
create table if not exists public.research_contact (
  id smallint primary key default 1 check (id = 1),
  researcher text not null default '' check (char_length(researcher) <= 80),
  phone text not null default '' check (char_length(phone) <= 30),
  updated_at timestamptz not null default now()
);
insert into public.research_contact (id) values (1) on conflict (id) do nothing;

alter table public.research_contact enable row level security;
revoke all on public.research_contact from anon, authenticated;
grant select on public.research_contact to authenticated;
grant update (researcher, phone, updated_at) on public.research_contact to authenticated;

drop policy if exists research_contact_read on public.research_contact;
drop policy if exists research_contact_upd on public.research_contact;
create policy research_contact_read on public.research_contact for select to authenticated
  using ((select public.is_teacher()));
create policy research_contact_upd on public.research_contact for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
