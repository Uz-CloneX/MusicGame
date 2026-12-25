-- Qahramonlarning ovozi (Gemini TTS, Edge Function «tts»):
--  · tts_usage + tts_consume() — ovoz uchun alohida kunlik limit (AI suhbat limitini band qilmaydi);
--  · «tts» ombori — yaratilgan ovozlar umumiy keshi: bir gap bir marta yaratiladi, keyin hamma
--    (kirmagan mehmon ham) ochiq havola orqali eshitadi. Faylni faqat Edge Function (service role) yozadi.

create table if not exists public.tts_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);
alter table public.tts_usage enable row level security;
-- toʻgʻridan-toʻgʻri kirish yoʻq (faqat tts_consume orqali)

create or replace function public.tts_consume()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.user_role := public.current_role_active();
  sid uuid := public.session_student();
  lim int;
  used int;
begin
  if r in ('teacher', 'admin') then lim := 600;
  elsif sid is not null then lim := 250;
  elsif r = 'parent' then lim := 100;
  else return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  insert into public.tts_usage (user_id, day, count) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set count = public.tts_usage.count + 1
  returning count into used;
  if used > lim then return jsonb_build_object('ok', false, 'error', 'daily_limit', 'limit', lim); end if;
  return jsonb_build_object('ok', true, 'used', used, 'limit', lim);
end;
$$;
revoke all on function public.tts_consume() from public, anon;
grant execute on function public.tts_consume() to authenticated;

-- Ovozlar keshi (faqat Supabase bulutida; mahalliy serverda storage sxemasi yoʻq)
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('tts', 'tts', true, 2097152, array['audio/mpeg'])
    on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  end if;
end $$;
