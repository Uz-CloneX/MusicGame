// «Oʻrganish» boʻlimlari migratsiyasini yaratadi: topics.section ustuni, «link» (mashq havolasi) material turi
// va _shared/learn-std.js dagi tayyor mavzular (seed). Identifikatorlar kalitdan hosil qilinadi — qayta
// ishga tushirilsa takrorlanmaydi (on conflict do nothing), pedagog tahrirlari ustidan yozilmaydi.
// Ishlatish: node scripts/gen-learn.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { SECTIONS, STD_TOPICS, validHref } from '../supabase/functions/_shared/learn-std.js';
import { validSong } from '../supabase/functions/_shared/notes.js';

const lit = s => `'${String(s).replace(/'/g, "''")}'`;
const json = v => {
  const s = JSON.stringify(v);
  if (s.includes('$j$')) throw new Error('JSON ichida $j$ boʻlmasligi kerak');
  return `$j$${s}$j$::jsonb`;
};
/** Kalitdan barqaror UUID (v5 koʻrinishida) */
export const stdId = key => {
  const h = createHash('sha1').update('mq-learn:' + key).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const secIds = new Set(SECTIONS.map(s => s.id));
const keys = new Set();
for (const t of STD_TOPICS) {
  if (keys.has(t.key)) throw new Error('takroriy kalit: ' + t.key);
  keys.add(t.key);
  if (!secIds.has(t.section)) throw new Error(t.key + ': boʻlim yoʻq');
  if (t.title.length > 120 || t.summary.length > 600 || t.body.length > 8000) throw new Error(t.key + ': matn juda uzun');
  for (const it of t.items) {
    if (it.kind === 'notes' && !validSong(it.data.notes)) throw new Error(t.key + ': nota buzilgan');
    if (it.kind === 'link' && !validHref(it.data.href)) throw new Error(t.key + ': havola notoʻgʻri');
    if (it.kind === 'fact' && it.data.text.length > 300) throw new Error(t.key + ': fakt juda uzun');
  }
}

const ordIn = {};
const topics = STD_TOPICS.map(t => {
  ordIn[t.section] = (ordIn[t.section] || 0) + 1;
  return `  (${[lit(stdId(t.key)), lit(t.section), lit(t.title), lit(t.summary), lit(t.body), lit(t.hero), lit(t.icon), lit(t.color), ordIn[t.section], 'true', 'null'].join(', ')})`;
});
const items = STD_TOPICS.flatMap(t => t.items.map((it, i) =>
  `  (${[lit(stdId(t.key + '/' + i)), lit(stdId(t.key)), lit(it.kind), lit(it.title), json(it.data), i + 1].join(', ')})`));

const sql = `-- AVTOMATIK YARATILGAN: node scripts/gen-learn.mjs (manba: supabase/functions/_shared/learn-std.js)
-- «Oʻrganish» boʻlimlari: har bir mavzu bitta boʻlimga tegishli (topics.section). Tayyor mavzular
-- xalqaro standartlar (NCAS, EYFS), Kodály / Orff / Dalcroze yondashuvlari va «Ilk qadam» dasturiga tayanadi.
-- Yangi material turi «link» — oʻyindagi mashqqa havola (faqat ichki #manzil).
-- Mavjud mavzular «umumiy» (tarbiyachi mavzulari) boʻlimiga tushadi. Tayyor mavzularni administrator
-- tahrirlay, yashira yoki oʻchira oladi; migratsiya ularni qayta yozmaydi.

alter table public.topics add column if not exists section text not null default 'umumiy';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'topics_section_check') then
    alter table public.topics add constraint topics_section_check check (section ~ '^[a-z]{2,20}$');
  end if;
end $$;
create index if not exists topics_section_ord on public.topics (section, ord);
grant update (section) on public.topics to authenticated;

alter table public.topic_items drop constraint if exists topic_items_kind_check;
alter table public.topic_items add constraint topic_items_kind_check
  check (kind in ('image', 'pdf', 'audio', 'video', 'notes', 'fact', 'link'));
alter table public.topic_items drop constraint if exists topic_items_link_check;
alter table public.topic_items add constraint topic_items_link_check
  check (kind <> 'link' or coalesce(data ->> 'href', '') ~ '^#[a-z0-9-]{2,40}$');

insert into public.topics (id, section, title, summary, body, hero, icon, color, ord, active, created_by) values
${topics.join(',\n')}
on conflict (id) do nothing;

insert into public.topic_items (id, topic_id, kind, title, data, ord) values
${items.join(',\n')}
on conflict (id) do nothing;
`;
const out = fileURLToPath(new URL('../supabase/migrations/20261221000000_learn_sections.sql', import.meta.url));
writeFileSync(out, sql);
console.log(`${STD_TOPICS.length} ta mavzu, ${items.length} ta material → ${out}`);
