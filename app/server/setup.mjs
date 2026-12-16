// Bir martalik oʻrnatish (qayta ishga tushirish xavfsiz): Postgres klasteri, Supabase rollari,
// Auth migratsiyalari, ilova migratsiyalari va saytni yigʻish.  Ishlatish: node server/setup.mjs
import { existsSync, mkdirSync, writeFileSync, appendFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { HOME, APP, BIN, PG, DATA, LOGS, AUTH_SRC, PORT, secrets, pgEnv, psql, buildSite } from './lib.mjs';

const s = secrets();
mkdirSync(LOGS, { recursive: true });
const run = (exe, args, opts = {}) => execFileSync(exe, args, { stdio: 'inherit', ...opts });
const step = t => console.log(`\n== ${t}`);

if (!existsSync(join(DATA, 'PG_VERSION'))) {
  step('Postgres klasteri yaratilmoqda');
  const pw = join(HOME, '.pw.tmp');
  writeFileSync(pw, s.pgSuper);
  try {
    run(join(PG, 'initdb.exe'), ['-D', DATA, '-U', 'postgres', '--pwfile', pw, '-E', 'UTF8', '--locale=C', '-A', 'scram-sha-256'], { env: pgEnv(s) });
  } finally { rmSync(pw, { force: true }); }
  appendFileSync(join(DATA, 'postgresql.conf'), `\n# musiqiy-kvest\nlisten_addresses = '127.0.0.1'\nport = ${PORT.pg}\nmax_connections = 100\nshared_buffers = 256MB\ntimezone = 'Asia/Tashkent'\n`);
}

step('Postgres ishga tushirilmoqda');
let started = false;
try { execFileSync(join(PG, 'pg_ctl.exe'), ['-D', DATA, 'status'], { stdio: 'ignore' }); } catch {
  run(join(PG, 'pg_ctl.exe'), ['-D', DATA, '-l', join(LOGS, 'postgres.log'), '-w', 'start'], { env: pgEnv(s) });
  started = true;
}

try {
  step('Supabase rollari va sxemalari');
  psql(s, `
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin noinherit; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin noinherit bypassrls; end if;
  if not exists (select from pg_roles where rolname = 'authenticator') then create role authenticator login noinherit; end if;
  if not exists (select from pg_roles where rolname = 'supabase_admin') then create role supabase_admin login createrole createdb replication bypassrls; end if;
  if not exists (select from pg_roles where rolname = 'supabase_auth_admin') then create role supabase_auth_admin login noinherit createrole noreplication; end if;
end $$;
alter role authenticator password '${s.authenticator}';
alter role supabase_auth_admin password '${s.authAdmin}';
alter role supabase_auth_admin set search_path = 'auth';
grant anon, authenticated, service_role to authenticator;
create schema if not exists auth authorization supabase_auth_admin;
grant create on database postgres to supabase_auth_admin;
create schema if not exists extensions;
grant usage on schema extensions to anon, authenticated, service_role;
create schema if not exists mq_meta;
create table if not exists mq_meta.migrations (name text primary key, applied_at timestamptz not null default now());
revoke all on schema mq_meta from public;`);

  step('Auth migratsiyalari');
  run(join(BIN, 'auth.exe'), ['migrate'], {
    cwd: AUTH_SRC,
    env: { ...process.env, GOTRUE_DB_DRIVER: 'postgres', DB_NAMESPACE: 'auth', DATABASE_URL: `postgres://supabase_auth_admin:${s.authAdmin}@127.0.0.1:${PORT.pg}/postgres?sslmode=disable`, GOTRUE_JWT_SECRET: s.jwtSecret, GOTRUE_SITE_URL: 'http://localhost', API_EXTERNAL_URL: 'http://localhost', GOTRUE_LOG_LEVEL: 'warn' }
  });
  psql(s, `grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;`);

  step('Ilova migratsiyalari');
  const dir = join(APP, 'supabase', 'migrations');
  const done = new Set(psql(s, 'select name from mq_meta.migrations').split(/\r?\n/).map(x => x.trim()).filter(Boolean));
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(f)) { console.log('  bor:', f); continue; }
    console.log('  qoʻllanmoqda:', f);
    run(join(PG, 'psql.exe'), ['-X', '-q', '-1', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', String(PORT.pg), '-U', 'postgres', '-f', join(dir, f)], { env: pgEnv(s) });
    psql(s, `insert into mq_meta.migrations (name) values ('${f.replace(/'/g, "''")}')`);
  }
  // server ishlab turgan boʻlsa, PostgREST yangi ustun va funksiyalarni darhol koʻrsin
  psql(s, "notify pgrst, 'reload schema'");
} finally {
  if (started) { step('Postgres toʻxtatilmoqda'); run(join(PG, 'pg_ctl.exe'), ['-D', DATA, '-w', 'stop'], { env: pgEnv(s) }); }
}

step('Sayt yigʻilmoqda (dist-local)');
buildSite(s);
console.log('\nTayyor. Ishga tushirish: npm run server:start');
