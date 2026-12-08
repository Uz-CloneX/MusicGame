// supabase/functions/_shared/content.js dagi namunaviy bekatlardan seed migratsiyasini yaratadi.
// Ishlatish: node scripts/gen-seed.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEF } from '../supabase/functions/_shared/content.js';

const lit = s => `'${String(s).replace(/'/g, "''")}'`;
const json = v => {
  const s = JSON.stringify(v);
  if (s.includes('$j$')) throw new Error('JSON ichida $j$ boʻlmasligi kerak');
  return `$j$${s}$j$::jsonb`;
};

const rows = DEF.map(s => `  (${[lit(s.id), s.ord, lit(s.title), lit(s.hero), lit(s.icon), lit(s.color), s.active, json(s.speech), json(s.tasks)].join(', ')})`);
const sql = `-- AVTOMATIK YARATILGAN: node scripts/gen-seed.mjs (manba: supabase/functions/_shared/content.js)
-- Namunaviy 5 ta bekat. Mavjud bekatlar oʻzgartirilmaydi.
insert into public.stations (id, ord, title, hero, icon, color, active, speech, tasks) values
${rows.join(',\n')}
on conflict (id) do nothing;
`;
const out = fileURLToPath(new URL('../supabase/migrations/20261208000100_seed_stations.sql', import.meta.url));
writeFileSync(out, sql);
console.log('yozildi:', out);
