-- =====================================================================
-- AI agentlar: murabbiy (urinishlar jurnali), gapiradigan agent (suhbat jurnali),
-- ota-onaga AI hisobot, yangi oʻyin turlari bilan namunaviy bekat.
-- =====================================================================

-- ---------- urinishlar jurnali: har bir topshiriq natijasi va vaqti ----------
create table public.activity (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students (id) on delete cascade,
  station_id text not null references public.stations (id) on delete cascade,
  task_idx int not null check (task_idx between 0 and 49),
  task_type text not null check (task_type in ('quiz', 'sort', 'rhythm', 'match', 'seq', 'tf')),
  score numeric(3, 2) not null check (score between 0 and 1),
  ms int not null default 0 check (ms between 0 and 3600000),
  at timestamptz not null default now()
);
create index activity_student_idx on public.activity (student_id, at desc);
create index activity_station_idx on public.activity (station_id);

-- ---------- suhbat jurnali: bola ↔ ertak qahramoni ----------
create table public.chat_log (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students (id) on delete cascade,
  hero text not null default 'aziza' check (char_length(hero) <= 20),
  kid_text text not null check (char_length(kid_text) <= 400),
  hero_text text not null check (char_length(hero_text) <= 1500),
  at timestamptz not null default now()
);
create index chat_log_student_idx on public.chat_log (student_id, at desc);

alter table public.activity enable row level security;
alter table public.chat_log enable row level security;

-- oʻqish: pedagog (oʻz bolasi), admin, bogʻlangan ota-ona, bolaning oʻz sessiyasi; yozish faqat RPC orqali
grant select on public.activity, public.chat_log to authenticated;
create policy activity_select on public.activity for select to authenticated
  using (public.can_see_student(student_id));
create policy chat_log_select on public.chat_log for select to authenticated
  using (public.can_see_student(student_id));

-- ---------- RPC: bekat oxirida topshiriqlar natijasini yozish ----------
-- items: [{"i": 0, "type": "quiz", "score": 1, "ms": 5400}, ...]
create or replace function public.log_activity(station text, items jsonb)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  sid uuid := public.session_student();
  n int;
begin
  if sid is null then raise exception 'no_child_session' using errcode = '42501'; end if;
  if not exists (select 1 from public.stations where id = station) then raise exception 'bad_station' using errcode = '22023'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 50 then
    raise exception 'bad_items' using errcode = '22023';
  end if;
  -- haddan tashqari koʻp yozuvdan himoya
  if (select count(*) from public.activity where student_id = sid and at > now() - interval '1 hour') > 600 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  insert into public.activity (student_id, station_id, task_idx, task_type, score, ms)
  select sid, station, (e ->> 'i')::int, e ->> 'type',
         round(least(1, greatest(0, (e ->> 'score')::numeric)), 2),
         least(3600000, greatest(0, coalesce((e ->> 'ms')::numeric, 0)))::int
  from jsonb_array_elements(items) e
  where jsonb_typeof(e) = 'object'
    and coalesce(e ->> 'i', '') ~ '^([0-9]|[1-4][0-9])$'
    and e ->> 'type' in ('quiz', 'sort', 'rhythm', 'match', 'seq', 'tf')
    and jsonb_typeof(e -> 'score') = 'number'
    and (e -> 'ms' is null or jsonb_typeof(e -> 'ms') = 'number');
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ---------- RPC: suhbatni jurnalga yozish (Edge Function bolaning JWT si bilan chaqiradi) ----------
create or replace function public.chat_log_add(hero text, kid_text text, hero_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare sid uuid := public.session_student();
begin
  if sid is null then return; end if;
  insert into public.chat_log (student_id, hero, kid_text, hero_text)
  values (sid, left(coalesce(hero, 'aziza'), 20), left(coalesce(kid_text, ''), 400), left(coalesce(hero_text, ''), 1500));
  delete from public.chat_log where student_id = sid and at < now() - interval '60 days';
end;
$$;

-- ---------- AI limiti: ota-ona ham hisobot soʻray oladi ----------
create or replace function public.ai_consume()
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
  if r in ('teacher', 'admin') then lim := 200;
  elsif sid is not null then lim := 40;
  elsif r = 'parent' then lim := 20;
  else return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  insert into public.ai_usage (user_id, day, count) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count into used;
  if used > lim then return jsonb_build_object('ok', false, 'error', 'daily_limit', 'limit', lim); end if;
  return jsonb_build_object('ok', true, 'role', coalesce(r::text, 'child'), 'student', sid, 'used', used, 'limit', lim);
end;
$$;

revoke execute on function public.log_activity(text, jsonb), public.chat_log_add(text, text, text) from public, anon;
grant execute on function public.log_activity(text, jsonb), public.chat_log_add(text, text, text) to authenticated;

-- ---------- namunaviy bekat: yangi oʻyin turlari (xotira, ketma-ketlik, toʻgʻri/notoʻgʻri) ----------
-- Manba: supabase/functions/_shared/content.js (DEF, id = 'xotira'). Mavjud boʻlsa oʻzgartirilmaydi.
insert into public.stations (id, ord, title, hero, icon, color, active, speech, tasks) values
  ('xotira', 6, 'Xotira bogʻi', 'aziza', 'qongiroq', '#e94f8a', true, $j$["Salom! Men yana Azizaman. Bu sehrli bogʻda cholgʻular yashirinib olgan.","Ularning ovozini yaxshi eslab qolsangiz, hammasini topamiz!"]$j$::jsonb, $j$[{"type":"match","q":"Ovozi bir xil kartochkalarni top","items":["dutor","doira","nay"]},{"type":"seq","q":"Cholgʻular qaysi tartibda chaldi?","items":["doira","nay","dutor"]},{"type":"tf","q":"Tinglang! Bu karnay ovozi.","a":true,"s":"karnay"},{"type":"tf","q":"Alla — bu quvnoq raqs kuyi.","a":false,"c":"c3"},{"type":"match","q":"Endi toʻrtta juftni top","items":["rubob","karnay","qongiroq","doira"]}]$j$::jsonb)
on conflict (id) do nothing;
