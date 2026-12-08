// Mahalliy server uchun umumiy sozlamalar: yoʻllar, portlar, maxfiy kalitlar, JWT.
// Maxfiy kalitlar MQ_HOME/secrets.json da (loyiha papkasidan tashqarida) saqlanadi.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes, createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOME = process.env.MQ_HOME || 'D:\\mq-server';
export const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BIN = join(HOME, 'bin');
export const PG = join(HOME, 'pgsql', 'bin');
export const DATA = join(HOME, 'data');
export const LOGS = join(HOME, 'logs');
export const AUTH_SRC = join(HOME, 'src', 'auth');
export const BACKUPS = join(HOME, 'backups'); // bazaning zaxira nusxalari (server/backup.mjs)
// Shu server uchun yigʻilgan sayt. `npm run build` ning dist/ papkasidan (GitHub Pages uchun) alohida turadi.
export const SITE = join(APP, 'dist-local');

// Hammasi, shlyuz ham, faqat 127.0.0.1 da tinglaydi: sayt va baza faqat shu kompyuterdan ochiladi
export const PORT = { pg: 54322, auth: 54331, rest: 54330, fn: 54332, gateway: Number(process.env.MQ_PORT || 54380) };

const b64u = b => Buffer.from(b).toString('base64url');
export function signJwt(payload, secret) {
  const h = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' })), p = b64u(JSON.stringify(payload));
  return `${h}.${p}.${createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url')}`;
}

export function secrets() {
  const f = join(HOME, 'secrets.json');
  if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8'));
  mkdirSync(HOME, { recursive: true });
  const rnd = n => randomBytes(n).toString('base64url');
  const jwt = rnd(48), now = Math.floor(Date.now() / 1000), exp = now + 10 * 365 * 24 * 3600;
  const s = {
    pgSuper: rnd(24), authAdmin: rnd(24), authenticator: rnd(24), jwtSecret: jwt,
    anonKey: signJwt({ role: 'anon', iss: 'supabase', iat: now, exp }, jwt),
    serviceKey: signJwt({ role: 'service_role', iss: 'supabase', iat: now, exp }, jwt)
  };
  writeFileSync(f, JSON.stringify(s, null, 2));
  // faqat joriy Windows foydalanuvchisi oʻqiy olsin
  try { execFileSync('icacls', [f, '/inheritance:r', '/grant:r', `${process.env.USERNAME}:F`], { stdio: 'ignore' }); } catch { /* */ }
  return s;
}

export const pgEnv = s => ({ ...process.env, PGPASSWORD: s.pgSuper, PATH: `${PG};${process.env.PATH}` });
export function psql(s, sql, { file, db = 'postgres', user = 'postgres' } = {}) {
  const args = ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', String(PORT.pg), '-U', user, '-d', db];
  if (file) args.push('-f', file); else args.push('-c', sql);
  return execFileSync(join(PG, 'psql.exe'), args, { env: pgEnv(s), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

export function readEnvFile(f) {
  if (!existsSync(f)) return {};
  return Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#') && l.includes('='))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; }));
}

// Saytni SITE ga yigʻadi: API manzili sahifaning oʻz manzili (same-origin), anon kalit secrets.json dan olinadi.
export function buildSite(s) {
  execFileSync(process.execPath, [join(APP, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', SITE], {
    cwd: APP, stdio: 'inherit',
    env: { ...process.env, BASE_PATH: '/', VITE_SUPABASE_URL: 'same-origin', VITE_SUPABASE_ANON_KEY: s.anonKey, VITE_VOICE_PROVIDERS: 'claude,browser' }
  });
}
