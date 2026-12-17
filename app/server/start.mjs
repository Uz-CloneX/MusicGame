// Barcha xizmatlarni ishga tushiradi va kuzatib turadi (biri yiqilsa, qayta ishga tushiradi):
// Postgres → Auth → PostgREST → Deno funksiyalari → shlyuz (http://localhost:54380, faqat shu kompyuter).
// Ishlatish: node server/start.mjs     (boshqa port: set MQ_PORT=...)
// AI kaliti: MQ_HOME\functions.env  (ANTHROPIC_API_KEY=... yoki AI_PROVIDER/AI_API_KEY/AI_MODEL — app/README.md, 2-boʻlim)
import { spawn, execFileSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { HOME, APP, BIN, PG, DATA, LOGS, AUTH_SRC, SITE, PORT, secrets, pgEnv, readEnvFile, buildSite } from './lib.mjs';
import { startGateway } from './gateway.mjs';

const s = secrets();
mkdirSync(LOGS, { recursive: true });
if (!existsSync(join(SITE, 'index.html'))) { console.log('Sayt hali yigʻilmagan, yigʻilmoqda…'); buildSite(s); }
const fnEnv = readEnvFile(join(HOME, 'functions.env'));
const PATHX = `${PG};${process.env.PATH}`;
let stopping = false;
const procs = {};

function svc(name, exe, args, env, { cwd, onLine } = {}) {
  let delay = 1000;
  const log = createWriteStream(join(LOGS, name + '.log'), { flags: 'a' });
  const startOne = () => {
    if (stopping) return;
    const p = spawn(exe, args, { cwd, env: { ...process.env, PATH: PATHX, ...env }, windowsHide: true });
    procs[name] = p;
    const t0 = Date.now();
    const feed = d => { log.write(d); if (onLine) String(d).split(/\r?\n/).forEach(onLine); };
    p.stdout.on('data', feed); p.stderr.on('data', feed);
    p.on('exit', code => {
      if (stopping) return;
      log.write(`\n[${new Date().toISOString()}] ${name} toʻxtadi (kod ${code}), qayta ishga tushiriladi\n`);
      console.log(`! ${name} toʻxtadi (kod ${code}); ${Math.round(delay / 1000)} s dan soʻng qayta ishga tushadi. Log: ${join(LOGS, name + '.log')}`);
      delay = Date.now() - t0 > 60000 ? 1000 : Math.min(delay * 2, 60000);
      setTimeout(startOne, delay);
    });
  };
  startOne();
}

async function waitFor(check, what, ms = 60000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if (await check()) return; } catch { /* */ } await new Promise(r => setTimeout(r, 500)); }
  throw new Error(what + ' ishga tushmadi');
}
const httpOk = port => fetch(`http://127.0.0.1:${port}/`).then(() => true);

// 1. Postgres
svc('postgres', join(PG, 'postgres.exe'), ['-D', DATA], {});
await waitFor(() => { execFileSync(join(PG, 'pg_isready.exe'), ['-h', '127.0.0.1', '-p', String(PORT.pg)], { stdio: 'ignore' }); return true; }, 'Postgres');
console.log('✓ Postgres      127.0.0.1:' + PORT.pg);

// 2. Auth (GoTrue)
svc('auth', join(BIN, 'auth.exe'), ['serve'], {
  GOTRUE_API_HOST: '127.0.0.1', PORT: String(PORT.auth), API_EXTERNAL_URL: `http://localhost:${PORT.gateway}/auth/v1`,
  GOTRUE_DB_DRIVER: 'postgres', DB_NAMESPACE: 'auth', DATABASE_URL: `postgres://supabase_auth_admin:${s.authAdmin}@127.0.0.1:${PORT.pg}/postgres?sslmode=disable`,
  GOTRUE_JWT_SECRET: s.jwtSecret, GOTRUE_JWT_EXP: '3600', GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated', GOTRUE_JWT_ADMIN_ROLES: 'service_role',
  GOTRUE_SITE_URL: `http://localhost:${PORT.gateway}`, GOTRUE_URI_ALLOW_LIST: `http://localhost:${PORT.gateway}/**`,
  GOTRUE_DISABLE_SIGNUP: 'false', GOTRUE_EXTERNAL_EMAIL_ENABLED: 'true', GOTRUE_MAILER_AUTOCONFIRM: 'true', GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED: 'true',
  GOTRUE_PASSWORD_MIN_LENGTH: '8', GOTRUE_RATE_LIMIT_HEADER: 'X-MQ-Client-IP', GOTRUE_RATE_LIMIT_ANONYMOUS_USERS: '200', GOTRUE_RATE_LIMIT_TOKEN_REFRESH: '150',
  GOTRUE_SECURITY_REFRESH_TOKEN_ROTATION_ENABLED: 'true', GOTRUE_LOG_LEVEL: 'info'
}, { cwd: AUTH_SRC });
await waitFor(() => fetch(`http://127.0.0.1:${PORT.auth}/health`).then(r => r.ok), 'Auth');
console.log('✓ Auth          127.0.0.1:' + PORT.auth);

// 3. PostgREST
svc('postgrest', join(BIN, 'postgrest.exe'), [], {
  PGRST_DB_URI: `postgres://authenticator:${s.authenticator}@127.0.0.1:${PORT.pg}/postgres`, PGRST_DB_SCHEMAS: 'public', PGRST_DB_ANON_ROLE: 'anon',
  PGRST_JWT_SECRET: s.jwtSecret, PGRST_SERVER_HOST: '127.0.0.1', PGRST_SERVER_PORT: String(PORT.rest), PGRST_OPENAPI_MODE: 'disabled', PGRST_DB_MAX_ROWS: '20000'
});
await waitFor(() => httpOk(PORT.rest), 'PostgREST');
console.log('✓ PostgREST     127.0.0.1:' + PORT.rest);

// 4. Deno funksiyalari (ai, tts). --node-modules-dir=none: npm: paketlari Deno keshidan olinadi —
// aks holda Deno app/node_modules ni oʻqiydi va `npm update` dan keyin versiya mos kelmay qoladi.
svc('functions', join(BIN, 'deno.exe'), ['run', '--node-modules-dir=none', '--allow-net', '--allow-env', '--allow-read', '--allow-sys', join(APP, 'server', 'functions.ts')], {
  DENO_DIR: join(HOME, 'deno'), DENO_NO_UPDATE_CHECK: '1', MQ_FN_PORT: String(PORT.fn),
  SUPABASE_URL: `http://127.0.0.1:${PORT.gateway}`, SUPABASE_ANON_KEY: s.anonKey, ...fnEnv
}, { cwd: APP });
await waitFor(() => httpOk(PORT.fn), 'Deno funksiyalari', 180000);
console.log('✓ Funksiyalar   127.0.0.1:' + PORT.fn + (fnEnv.ANTHROPIC_API_KEY || fnEnv.AI_API_KEY || fnEnv.AI_PROVIDER ? '  (AI ulangan: ' + (fnEnv.AI_PROVIDER || (fnEnv.ANTHROPIC_API_KEY ? 'anthropic' : 'openai')) + ')' : '  (AI kaliti yoʻq: ' + join(HOME, 'functions.env') + ')'));

// 5. Shlyuz
let gw;
try { gw = await startGateway(); } catch (e) {
  console.error(`✗ Shlyuz ${PORT.gateway}-portda ishga tushmadi (${e.code || e.message}). Boshqa port: set MQ_PORT=...`);
  shutdown(1);
}
const site = `http://localhost:${PORT.gateway}`;
console.log(`✓ Sayt          ${site}/\n  Pedagog paneli: ${site}/admin.html\n  Ota-onalar:     ${site}/ota-ona.html\n  Administrator:  ${site}/administrator.html\n  Kod oʻzgarsa: npm run server:build, soʻng sahifani yangilang. Toʻxtatish: Ctrl+C`);

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  console.log('\nToʻxtatilmoqda…');
  gw?.close();
  for (const [n, p] of Object.entries(procs)) if (n !== 'postgres') try { p.kill(); } catch { /* */ }
  try { execFileSync(join(PG, 'pg_ctl.exe'), ['-D', DATA, '-m', 'fast', '-w', 'stop'], { env: pgEnv(s), stdio: 'ignore' }); } catch { try { procs.postgres?.kill(); } catch { /* */ } }
  process.exit(code);
}
process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());
process.on('SIGBREAK', () => shutdown());
process.on('SIGHUP', () => shutdown()); // Windows: konsol oynasi yopilganda, Postgres toza toʻxtashi uchun
