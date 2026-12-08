// Bazaning zaxira nusxasi: MQ_HOME\backups\mq-YYYY-MM-DD_HHMM.dump (pg_dump, siqilgan format), oxirgi 30 tasi saqlanadi.
// Server ishlamayotgan boʻlsa, Postgres vaqtincha ishga tushiriladi va keyin toʻxtatiladi. Natijalar: MQ_HOME\logs\backup.log
// Ishlatish:
//   npm run server:backup                           nusxa olish
//   npm run server:backup -- --copy-to E:\zaxira    bundan buyon har nusxani shu papkaga ham yozish (fleshka, tashqi disk)
//   npm run server:backup -- --copy-to off          ikkinchi joyni oʻchirish
// Har kuni avtomatik: npm run server:backup-schedule. Tiklash: npm run server:restore
import { existsSync, mkdirSync, readdirSync, statSync, rmSync, copyFileSync, appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { HOME, PG, DATA, LOGS, PORT, BACKUPS, secrets, pgEnv } from './lib.mjs';

const KEEP = 30;
const CFG = join(HOME, 'backup.json');
const s = secrets(), env = pgEnv(s);
const conn = ['-h', '127.0.0.1', '-p', String(PORT.pg), '-U', 'postgres'];
const pg = (exe, args, stdio = ['ignore', 'pipe', 'pipe']) => execFileSync(join(PG, exe), args, { env, stdio, encoding: 'utf8' });

function log(msg) {
  console.log(msg);
  try { mkdirSync(LOGS, { recursive: true }); appendFileSync(join(LOGS, 'backup.log'), `[${new Date().toISOString()}] ${msg}\n`); } catch { /* */ }
}
function rotate(dir) {
  const all = readdirSync(dir).filter(f => /^mq-\d{4}-\d{2}-\d{2}_\d{4}\.dump$/.test(f)).sort();
  for (const f of all.slice(0, Math.max(0, all.length - KEEP))) rmSync(join(dir, f), { force: true });
}

// --copy-to <papka|off>: ikkinchi joyni eslab qoladi
const ai = process.argv.indexOf('--copy-to');
if (ai > 1) {
  const v = process.argv[ai + 1] || '';
  if (!v) { console.error('Papkani koʻrsating, masalan: npm run server:backup -- --copy-to E:\\mq-zaxira'); process.exit(1); }
  writeFileSync(CFG, JSON.stringify({ copyTo: v === 'off' ? '' : resolve(v) }, null, 2));
  console.log(v === 'off' ? 'Ikkinchi joy oʻchirildi.' : `Bundan buyon nusxalar ${resolve(v)} papkasiga ham yoziladi.`);
}
const copyTo = existsSync(CFG) ? (JSON.parse(readFileSync(CFG, 'utf8')).copyTo || '') : '';

let started = false;
try {
  if (!existsSync(BACKUPS)) {
    mkdirSync(BACKUPS, { recursive: true });
    // nusxalarda bolalar maʼlumoti bor: papkani faqat joriy Windows foydalanuvchisi oʻqisin
    try { execFileSync('icacls', [BACKUPS, '/inheritance:r', '/grant:r', `${process.env.USERNAME}:(OI)(CI)F`], { stdio: 'ignore' }); } catch { /* */ }
  }
  try { pg('pg_isready.exe', ['-h', '127.0.0.1', '-p', String(PORT.pg)]); } catch {
    pg('pg_ctl.exe', ['-D', DATA, '-l', join(LOGS, 'postgres.log'), '-w', 'start'], 'ignore');
    started = true;
  }
  const t = new Date(), p2 = n => String(n).padStart(2, '0');
  const name = `mq-${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}_${p2(t.getHours())}${p2(t.getMinutes())}.dump`;
  const file = join(BACKUPS, name);
  pg('pg_dump.exe', [...conn, '-d', 'postgres', '-Fc', '-f', file]);
  pg('pg_restore.exe', ['--list', file]); // fayl butun va oʻqiladi
  rotate(BACKUPS);
  let extra = '';
  if (copyTo) {
    try { mkdirSync(copyTo, { recursive: true }); copyFileSync(file, join(copyTo, name)); rotate(copyTo); extra = `; nusxasi: ${copyTo}`; }
    catch (e) { extra = `; OGOHLANTIRISH: ${copyTo} ga yozilmadi (${e.code || e.message})`; }
  }
  log(`OK ${name} (${Math.max(1, Math.round(statSync(file).size / 1024))} KB)${extra}`);
} catch (e) {
  log(`XATO: ${String(e.stderr || e.message).trim()}`);
  process.exitCode = 1;
} finally {
  if (started) try { pg('pg_ctl.exe', ['-D', DATA, '-m', 'fast', '-w', 'stop'], 'ignore'); } catch { /* */ }
}
