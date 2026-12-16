// 9-bosqich: sayohatlar (xaritalar) migratsiyasini yaratadi — stations.map ustuni, yangi topshiriq turlari
// (inst, echo, note) uchun log_activity va content.js dagi DEF_MAPS bekatlari (seed).
// Ishlatish: node scripts/gen-maps.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEF_MAPS, TYPES, cleanTask } from '../supabase/functions/_shared/content.js';

const lit = s => `'${String(s).replace(/'/g, "''")}'`;
const json = v => {
  const s = JSON.stringify(v);
  if (s.includes('$j$')) throw new Error('JSON ichida $j$ boʻlmasligi kerak');
  return `$j$${s}$j$::jsonb`;
};
for (const s of DEF_MAPS) s.tasks.forEach((t, i) => { if (!cleanTask(t, t.type)) throw new Error(`${s.id}: ${i + 1}-topshiriq notoʻgʻri`); });
const types = Object.keys(TYPES).map(lit).join(', ');

const rows = DEF_MAPS.map(s => `  (${[lit(s.id), lit(s.map), s.ord, lit(s.title), lit(s.hero), lit(s.icon), lit(s.color), s.active, json(s.speech), json(s.tasks)].join(', ')})`);
const sql = `-- AVTOMATIK YARATILGAN: node scripts/gen-maps.mjs (manba: supabase/functions/_shared/content.js)
-- 9-bosqich: beshta yangi sayohat (xarita). Har bir bekat bitta xaritaga tegishli (stations.map).
-- «asosiy» — pilot tadqiqotidagi birinchi xarita. Mavjud bekatlar oʻzgartirilmaydi.

alter table public.stations add column if not exists map text not null default 'asosiy';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'stations_map_check') then
    alter table public.stations add constraint stations_map_check check (map ~ '^[a-z0-9_-]{1,20}$');
  end if;
end $$;
create index if not exists stations_map_ord on public.stations (map, ord);

-- yangi topshiriq turlari: inst (11 cholgʻu), echo (kuyni takrorlash), note (notani topish)
alter table public.activity drop constraint if exists activity_task_type_check;
alter table public.activity add constraint activity_task_type_check check (task_type in (${types}));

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
    and e ->> 'type' in (${types})
    and jsonb_typeof(e -> 'score') = 'number'
    and (e -> 'ms' is null or jsonb_typeof(e -> 'ms') = 'number');
  get diagnostics n = row_count;
  return n;
end;
$$;

insert into public.stations (id, map, ord, title, hero, icon, color, active, speech, tasks) values
${rows.join(',\n')}
on conflict (id) do nothing;
`;
const out = fileURLToPath(new URL('../supabase/migrations/20261217000000_maps.sql', import.meta.url));
writeFileSync(out, sql);
console.log('yozildi:', out, `(${DEF_MAPS.length} bekat)`);
