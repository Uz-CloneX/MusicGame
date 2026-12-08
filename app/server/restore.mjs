// Zaxira nusxadan tiklash.
//   npm run server:restore -- --check [fayl]   nusxani tekshiradi: vaqtinchalik bazaga tiklab, qatorlarni sanaydi (hech narsa oʻzgarmaydi)
//   npm run server:restore [-- fayl]           bazani nusxadagi holatga qaytaradi (avval server oynasini yoping)
// Fayl koʻrsatilmasa, eng oxirgi nusxa olinadi. Joriy baza oʻchirilmaydi: postgres_eski_<vaqt> nomi bilan qoladi.
// Yangi kompyuterda: avval npm run server:setup (rollar va sxema), soʻng shu buyruq.
import { existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, basename } from 'node:path';
import { PG, DATA, LOGS, PORT, BACKUPS, secrets, pgEnv } from './lib.mjs';

const fail = m => { console.error(m); process.exit(1); };
const args = process.argv.slice(2), check = args.includes('--check');
let file = args.find(a => !a.startsWith('--'));
if (!file) {
  const all = existsSync(BACKUPS) ? readdirSync(BACKUPS).filter(f => /^mq-.*\.dump$/.test(f)).sort() : [];
  if (!all.length) fail(`Zaxira nusxa topilmadi (${BACKUPS}). Avval: npm run server:backup`);
  file = join(BACKUPS, all.at(-1));
}
file = resolve(file);
if (!existsSync(file)) fail(`Fayl topilmadi: ${file}`);

const s = secrets(), env = pgEnv(s);
const conn = ['-h', '127.0.0.1', '-p', String(PORT.pg), '-U', 'postgres'];
const pg = (exe, a, stdio = ['ignore', 'pipe', 'pipe']) => execFileSync(join(PG, exe), a, { env, stdio, encoding: 'utf8' });
const sql = (db, q) => pg('psql.exe', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', ...conn, '-d', db, '-c', q]).trim();
const COUNTS = `select 'foydalanuvchilar ' || (select count(*) from auth.users) || ', guruhlar ' || (select count(*) from public.groups)
  || ', bolalar ' || (select count(*) from public.students) || ', natijalar ' || (select count(*) from public.results)
  || ', bekatlar ' || (select count(*) from public.stations)`;

if (!check && await fetch(`http://127.0.0.1:${PORT.gateway}/`).then(() => true, () => false))
  fail('Server ishlab turibdi. Avval server oynasini yoping, soʻng qayta urinib koʻring.');

let started = false;
try { pg('pg_isready.exe', ['-h', '127.0.0.1', '-p', String(PORT.pg)]); } catch {
  pg('pg_ctl.exe', ['-D', DATA, '-l', join(LOGS, 'postgres.log'), '-w', 'start'], 'ignore');
  started = true;
}
const tmp = check ? 'mq_tekshiruv' : 'mq_tiklash';
try {
  sql('template1', `drop database if exists ${tmp}`);
  sql('template1', `create database ${tmp} template template0 encoding 'UTF8'`);
  pg('pg_restore.exe', [...conn, '-d', tmp, '--exit-on-error', file]);
  console.log(`Nusxa ${basename(file)}: ${sql(tmp, COUNTS)}`);
  if (check) {
    sql('template1', `drop database ${tmp}`);
    console.log('Nusxa yaroqli: undan toʻliq tiklash mumkin.');
  } else {
    console.log(`Hozirgi baza: ${sql('postgres', COUNTS)}`);
    const old = 'postgres_eski_' + new Date().toISOString().slice(0, 16).replace(/\D/g, '');
    sql('template1', `select count(pg_terminate_backend(pid)) from pg_stat_activity where datname in ('postgres', '${tmp}') and pid <> pg_backend_pid()`);
    sql('template1', `alter database postgres rename to ${old}`);
    try { sql('template1', `alter database ${tmp} rename to postgres`); }
    catch (e) { sql('template1', `alter database ${old} rename to postgres`); throw e; }
    sql('postgres', 'grant create on database postgres to supabase_auth_admin');
    console.log(`Tiklandi. Oldingi baza «${old}» nomi bilan saqlandi. Endi serverni ishga tushiring: npm run server:start`);
  }
} catch (e) {
  try { sql('template1', `drop database if exists ${tmp}`); } catch { /* */ }
  console.error(`Bajarilmadi: ${String(e.stderr || e.message).trim()}`);
  process.exitCode = 1;
} finally {
  if (started) try { pg('pg_ctl.exe', ['-D', DATA, '-m', 'fast', '-w', 'stop'], 'ignore'); } catch { /* */ }
}
