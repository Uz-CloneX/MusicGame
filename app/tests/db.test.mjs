// Maʼlumotlar bazasi sxemasi va RLS siyosatlari testi (PGlite — brauzer/Node ichidagi haqiqiy Postgres).
// Supabase muhitining kerakli qismi (auth.users, auth.uid(), auth.jwt(), anon/authenticated rollari) taqlid qilinadi.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { STD_TOPICS } from '../supabase/functions/_shared/learn-std.js';

const BOOT = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema extensions;
grant usage on schema public, auth to anon, authenticated;
create table auth.users (
  id uuid primary key, email text, raw_user_meta_data jsonb,
  is_anonymous boolean not null default false, last_sign_in_at timestamptz
);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
grant execute on function auth.uid(), auth.jwt() to anon, authenticated;
`;

let db;
const U = {};

async function asUser(uid, anon, fn) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)`,
    [uid ?? '', uid ? JSON.stringify({ sub: uid, role: 'authenticated', is_anonymous: !!anon }) : '']);
  await db.exec(uid ? 'set role authenticated' : 'set role anon');
  try { return await fn(); } finally { await db.exec('reset role'); }
}
const as = (who, fn) => asUser(U[who], who.startsWith('child'), fn);
const q = (sql, params) => db.query(sql, params);
const rows = async (sql, params) => (await q(sql, params)).rows;
const one = async (sql, params) => (await q(sql, params)).rows[0];

async function signUp(key, email, meta, anon = false) {
  const id = randomUUID();
  await q('insert into auth.users (id, email, raw_user_meta_data, is_anonymous) values ($1, $2, $3, $4)', [id, email, meta ?? {}, anon]);
  U[key] = id;
  return id;
}

before(async () => {
  db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(BOOT);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(new URL(f, dir), 'utf8'));
  }
  await signUp('admin', 'admin@example.uz', { role: 'teacher', full_name: 'Bosh admin' });
  await q(`select public.bootstrap_admin('ADMIN@example.uz')`);
  await signUp('t1', 't1@example.uz', { role: 'teacher', full_name: 'Pedagog Bir', organization: '12-bogʻcha' });
  await signUp('t2', 't2@example.uz', { role: 'teacher', full_name: 'Pedagog Ikki' });
  await signUp('sneaky', 'x@example.uz', { role: 'admin', full_name: 'Admin boʻlmoqchi' });
  await signUp('p1', 'p1@example.uz', { role: 'parent', full_name: 'Ota-ona Bir' });
  await signUp('p2', 'p2@example.uz', { role: 'parent', full_name: 'Ota-ona Ikki' });
  await signUp('child1', null, {}, true);
  await signUp('child2', null, {}, true);
});

test('roʻyxatdan oʻtish: pedagog kutishda, ota-ona faol, anonimga profil yoʻq, admin rolini soʻrab boʻlmaydi', async () => {
  const p = Object.fromEntries((await rows('select id, role, status from public.profiles')).map(r => [r.id, r]));
  assert.equal(p[U.admin].role, 'admin'); assert.equal(p[U.admin].status, 'active');
  assert.equal(p[U.t1].role, 'teacher'); assert.equal(p[U.t1].status, 'pending');
  assert.equal(p[U.sneaky].role, 'teacher'); assert.equal(p[U.sneaky].status, 'pending');
  assert.equal(p[U.p1].role, 'parent'); assert.equal(p[U.p1].status, 'active');
  assert.equal(p[U.child1], undefined);
});

test('tasdiqlanmagan pedagog guruh yarata olmaydi', async () => {
  await as('t1', async () => {
    await assert.rejects(q(`insert into public.groups (teacher_id, name) values ($1, 'A')`, [U.t1]), /row-level security/);
  });
});

test('foydalanuvchi oʻz rolini yoki holatini oʻzgartira olmaydi', async () => {
  await as('t1', async () => {
    await assert.rejects(q(`update public.profiles set status = 'active' where id = $1`, [U.t1]), /permission denied/);
    await assert.rejects(q(`update public.profiles set role = 'admin' where id = $1`, [U.t1]), /permission denied/);
    await q(`update public.profiles set full_name = 'Pedagog Birinchi' where id = $1`, [U.t1]);
  });
  assert.equal((await one('select full_name from public.profiles where id = $1', [U.t1])).full_name, 'Pedagog Birinchi');
});

test('admin_list_users va admin_set_user faqat admin uchun', async () => {
  await as('t1', async () => {
    await assert.rejects(q('select * from public.admin_list_users()'), /forbidden/);
    await assert.rejects(q(`select public.admin_set_user($1, 'active')`, [U.t1]), /forbidden/);
  });
  await as('admin', async () => {
    const list = await rows('select * from public.admin_list_users()');
    assert.equal(list.length, 6);
    assert.equal(list[0].status, 'pending');
    assert.ok(list.some(u => u.email === 't1@example.uz'));
    await q(`select public.admin_set_user($1, 'active')`, [U.t1]);
    await q(`select public.admin_set_user($1, 'active')`, [U.t2]);
    await q(`select public.admin_set_user($1, 'blocked')`, [U.sneaky]);
    await assert.rejects(q(`select public.admin_set_user($1, 'blocked')`, [U.admin]), /cannot_demote_self/);
  });
});

test('bootstrap_admin ni oddiy foydalanuvchi chaqira olmaydi', async () => {
  await as('t1', async () => {
    await assert.rejects(q(`select public.bootstrap_admin('t1@example.uz')`), /permission denied/);
  });
});

let G1, G1code, S1, S2, S3;
test('pedagog guruh va bola qoʻshadi; boshqa pedagog koʻrmaydi', async () => {
  await as('t1', async () => {
    const g = await one(`insert into public.groups (teacher_id, name) values ($1, 'Tayyorlov') returning id, join_code`, [U.t1]);
    G1 = g.id; G1code = g.join_code;
    assert.match(G1code, /^[A-HJ-NP-Z2-9]{6}$/);
    S1 = (await one(`insert into public.students (group_id, name, avatar) values ($1, 'Ali', 'doira') returning id`, [G1])).id;
    S2 = (await one(`insert into public.students (group_id, name, avatar) values ($1, 'Laylo', 'nay') returning id`, [G1])).id;
    await assert.rejects(q(`insert into public.groups (teacher_id, name) values ($1, 'Oʻgʻirlangan')`, [U.t2]), /row-level security/);
  });
  await as('t2', async () => {
    assert.equal((await rows('select id from public.groups')).length, 0);
    assert.equal((await rows('select id from public.students')).length, 0);
    await assert.rejects(q(`insert into public.students (group_id, name) values ($1, 'Begona')`, [G1]), /row-level security/);
    const g2 = await one(`insert into public.groups (teacher_id, name) values ($1, 'Katta') returning id`, [U.t2]);
    S3 = (await one(`insert into public.students (group_id, name) values ($1, 'Bekzod') returning id`, [g2.id])).id;
    await assert.rejects(q(`select public.set_student_pin($1, '0123')`, [S1]), /forbidden/);
    const upd = await q(`update public.students set note = 'buzish' where id = $1`, [S1]);
    assert.equal(upd.affectedRows, 0);
  });
  await as('admin', async () => {
    assert.equal((await rows('select id from public.students')).length, 3);
  });
});

test('PIN xeshi va ota-ona kodi toʻgʻridan-toʻgʻri oʻqilmaydi', async () => {
  await as('t1', async () => {
    await assert.rejects(q('select pin_hash from public.students'), /permission denied/);
    await assert.rejects(q('select parent_code from public.students'), /permission denied/);
    await assert.rejects(q('select * from public.students'), /permission denied/);
    await q(`select public.set_student_pin($1, '0123')`, [S1]);
    assert.deepEqual((await rows('select name, has_pin from public.students order by name')).map(r => [r.name, r.has_pin]), [['Ali', true], ['Laylo', false]]);
    await assert.rejects(q(`select public.set_student_pin($1, '9999')`, [S1]), /bad_pin/);
    const code = (await one('select public.student_parent_code($1) c', [S1])).c;
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);
  });
});

test('bola: guruh kodi, rasmli PIN, bloklash va natija saqlash', async () => {
  await as('child1', async () => {
    assert.equal((await rows(`select * from public.group_roster('XXXXXX')`)).length, 0);
    const roster = await rows('select * from public.group_roster($1)', [G1code.toLowerCase()]);
    assert.deepEqual(roster.map(r => [r.name, r.has_pin]), [['Ali', true], ['Laylo', false]]);
    let r = (await one('select public.child_login($1, $2, $3) r', [G1code, S1, '5555'])).r;
    assert.deepEqual([r.ok, r.error, r.left], [false, 'wrong_pin', 4]);
    r = (await one('select public.child_login($1, $2, $3) r', [G1code, S1, '0123'])).r;
    assert.equal(r.ok, true); assert.equal(r.student.name, 'Ali');
    await assert.rejects(q(`select public.submit_result('yoq', 50)`), /bad_station/);
    await assert.rejects(q(`select public.submit_result('xazina', 150)`), /bad_score/);
    let res = await one(`select * from public.submit_result('xazina', 50, '[1, 0.5, 7, "x"]')`);
    assert.deepEqual([res.score, res.best, res.tries], [50, 50, 1]);
    assert.deepEqual(res.ts.map(Number), [1, 0.5, 1]);
    res = await one(`select * from public.submit_result('xazina', 40, '[]')`);
    assert.deepEqual([res.score, res.best, res.tries, res.hist.length], [40, 50, 2, 2]);
    assert.equal((await rows('select * from public.results')).length, 1);
    assert.equal((await rows('select id from public.students')).length, 0, 'bola oʻz yozuvidagi izohni koʻrmasligi kerak');
    await assert.rejects(q(`select public.set_student_pin($1, null)`, [S1]), /forbidden/);
    await assert.rejects(q(`insert into public.results (student_id, station_id, score, best) values ($1, 'xazina', 100, 100)`, [S1]), /permission denied/);
  });
  await as('child2', async () => {
    for (let i = 0; i < 4; i++) await q('select public.child_login($1, $2, $3)', [G1code, S1, '1111']);
    const r = (await one('select public.child_login($1, $2, $3) r', [G1code, S1, '1111'])).r;
    assert.equal(r.error, 'locked');
    const again = (await one('select public.child_login($1, $2, $3) r', [G1code, S1, '0123'])).r;
    assert.equal(again.error, 'locked', 'bloklangan paytda toʻgʻri PIN ham ishlamaydi');
    assert.equal((await rows('select * from public.results')).length, 0);
    await assert.rejects(q(`select public.submit_result('xazina', 90)`), /no_child_session/);
    const ok = (await one('select public.child_login($1, $2) r', [G1code, S2])).r;
    assert.equal(ok.ok, true, 'PIN qoʻyilmagan bola faqat ism bilan kiradi');
  });
});

test('pedagog child_login dan foydalana olmaydi, lekin play_as bilan oʻz bolasi nomidan oʻynaydi', async () => {
  await as('t1', async () => {
    const r = (await one('select public.child_login($1, $2) r', [G1code, S2])).r;
    assert.equal(r.error, 'anonymous_only');
    const p = (await one('select public.play_as($1) r', [S2])).r;
    assert.equal(p.ok, true);
    const res = await one(`select * from public.submit_result('zumrad', 80, '[1,1,0,1,1]')`);
    assert.equal(res.student_id, S2);
  });
  await as('t2', async () => {
    assert.equal((await one('select public.play_as($1) r', [S1])).r.error, 'forbidden');
  });
});

test('ota-ona kod bilan bogʻlanadi va faqat oʻz farzandini koʻradi', async () => {
  let code;
  await as('t1', async () => { code = (await one('select public.student_parent_code($1) c', [S1])).c; });
  await as('p1', async () => {
    assert.equal((await one(`select public.link_parent('ZZZZZZZZ') r`)).r.error, 'not_found');
    const r = (await one('select public.link_parent($1) r', [code.toLowerCase()])).r;
    assert.equal(r.ok, true); assert.equal(r.student.name, 'Ali');
    const kids = await rows('select id, name, note from public.students');
    assert.deepEqual(kids.map(k => k.name), ['Ali']);
    assert.equal((await rows('select * from public.results')).length, 1);
    assert.equal((await rows('select id from public.groups')).length, 0);
    const upd = await q(`update public.students set note = 'men yozdim' where id = $1`, [S1]);
    assert.equal(upd.affectedRows, 0);
    assert.equal((await one('select public.ai_consume() r')).r.limit, 20, 'ota-ona AI hisobot soʻray oladi (kuniga 20)');
    assert.equal((await one('select public.play_as($1) r', [S1])).r.ok, true, 'ota-ona farzandi nomidan uyda oʻynaydi');
    assert.equal((await one('select public.ai_consume() r')).r.limit, 40);
    const res = await one("select * from public.submit_result('bozor', 75)");
    assert.equal(res.student_id, S1);
  });
  await as('p2', async () => {
    assert.equal((await one('select public.play_as($1) r', [S1])).r.error, 'forbidden');
    assert.equal((await rows('select id from public.students')).length, 0);
    assert.equal((await rows('select * from public.results')).length, 0);
  });
  await as('t1', async () => {
    const parents = await rows('select full_name from public.profiles where role = $1', ['parent']);
    assert.deepEqual(parents.map(p => p.full_name), ['Ota-ona Bir']);
  });
  await as('t1', async () => {
    const link = await q('select public.link_parent($1) r', [code]);
    assert.equal(link.rows[0].r.error, 'parents_only');
  });
});

test('ota-ona kodini taxmin qilish cheklangan', async () => {
  await as('p2', async () => {
    for (let i = 0; i < 10; i++) await q(`select public.link_parent('AAAAAAA' || $1)`, [String(i)]);
    assert.equal((await one(`select public.link_parent('BBBBBBBB') r`)).r.error, 'too_many_attempts');
  });
});

test('bekatlar: mehmon oʻqiydi, pedagog yoza olmaydi, admin yozadi', async () => {
  await asUser(null, false, async () => {
    assert.equal((await rows('select id from public.stations')).length, 46);
    // asosiy xarita: 6 ta; qoʻshimcha 8 ta sayohat × 5 bekat (5-bosqich: kosmos, orkestr, sahna)
    assert.equal((await rows(`select id from public.stations where map = 'asosiy'`)).length, 6);
    assert.equal((await rows(`select distinct map from public.stations where map <> 'asosiy'`)).length, 8);
    assert.equal((await rows('select welcome from public.settings')).length, 1);
    await assert.rejects(q('select * from public.results'), /permission denied/);
  });
  await as('t1', async () => {
    await assert.rejects(q(`insert into public.stations (id, title) values ('yangi', 'Yangi')`), /row-level security/);
    assert.equal((await q(`update public.settings set lock = true`)).affectedRows, 0);
  });
  await as('admin', async () => {
    await q(`insert into public.stations (id, title, ord) values ('yangi', 'Yangi bekat', 6)`);
    await q(`update public.settings set lock = true`);
    await q(`delete from public.stations where id = 'yangi'`);
  });
  assert.equal((await one('select lock from public.settings')).lock, true);
});

test('xatolar jurnali: hamma yozadi (bir xili yigʻiladi), faqat admin oʻqiydi va tozalaydi, hajm cheklangan', async () => {
  await asUser(null, false, async () => {
    await q(`select public.log_client_error('oyin:bekat', 'TypeError: x is undefined', 'at main.js:1', 'main-abc.js', 'UA')`);
    await q(`select public.log_client_error('oyin:bekat', 'TypeError: x is undefined', null, null, null)`);
    await q(`select public.log_client_error('oyin', '', null, null, null)`); // boʻsh — yozilmaydi
    await assert.rejects(q('select * from public.client_errors'), /permission denied/);
    await assert.rejects(q(`insert into public.client_errors (sig, page, message) values ('x', 'p', 'm')`), /permission denied/);
  });
  await as('t1', async () => {
    await q(`select public.log_client_error('panel', '${'y'.repeat(500)}', null, null, null)`);
    assert.equal((await rows('select * from public.client_errors')).length, 0, 'pedagog koʻrmaydi');
  });
  await as('admin', async () => {
    const r = await rows('select page, message, n, stack, length(message) l from public.client_errors order by id');
    assert.equal(r.length, 2);
    assert.deepEqual([r[0].page, r[0].n, r[0].stack], ['oyin:bekat', 2, 'at main.js:1'], 'stek saqlanib qoladi');
    assert.equal(r[1].l, 300, 'xabar 300 belgigacha qisqartiriladi');
  });
  await as('child1', async () => {
    await q(`select public.log_client_error('oyin', 'e' || g::text, null, null, null) from generate_series(1, 520) g`);
  });
  assert.equal((await one('select count(*)::int n from public.client_errors')).n, 500, '500 qatordan oshmaydi');
  await as('admin', async () => { await q('delete from public.client_errors where id > 0'); });
  assert.equal((await one('select count(*)::int n from public.client_errors')).n, 0);
});

test('qoʻshimcha sayohatlar: mehmon holatni oʻqiydi, faqat admin yopadi', async () => {
  await asUser(null, false, async () => {
    assert.equal((await one('select extra_maps from public.settings')).extra_maps, true);
  });
  await as('t1', async () => {
    assert.equal((await q(`update public.settings set extra_maps = false`)).affectedRows, 0);
  });
  await as('admin', async () => { await q(`update public.settings set extra_maps = false`); });
  assert.equal((await one('select extra_maps from public.settings')).extra_maps, false);
  await as('admin', async () => { await q(`update public.settings set extra_maps = true`); });
});

test('oʻrganish: boʻlimlar, tayyor mavzular va faqat ichki mashq havolalari', async () => {
  await asUser(null, false, async () => {
    const t = await rows('select section, count(*)::int n from public.topics where active group by section');
    assert.equal(t.reduce((s, r) => s + r.n, 0), STD_TOPICS.length, 'tayyor mavzular mehmonga koʻrinadi');
    assert.deepEqual(new Set(t.map(r => r.section)), new Set(STD_TOPICS.map(x => x.section)));
    assert.ok((await one(`select count(*)::int n from public.topic_items where kind = 'link'`)).n >= STD_TOPICS.length);
  });
  await as('t1', async () => {
    const t = await one(`insert into public.topics (title, created_by) values ('Mening mavzum', $1) returning id, section`, [U.t1]);
    assert.equal(t.section, 'umumiy', 'boʻlim tanlanmasa — tarbiyachi mavzulari');
    await q(`insert into public.topic_items (topic_id, kind, title, data) values ($1, 'link', 'Bastakor', '{"href":"#uskunalar-bastakor"}')`, [t.id]);
    for (const href of ['javascript:alert(1)', 'https://example.com', '#Katta', '']) {
      await assert.rejects(q(`insert into public.topic_items (topic_id, kind, data) values ($1, 'link', $2)`, [t.id, { href }]), /topic_items_link_check/);
    }
    await assert.rejects(q(`update public.topics set section = 'Yomon boʻlim' where id = $1`, [t.id]), /topics_section_check/);
    await q(`update public.topics set section = 'ritm' where id = $1`, [t.id]);
    assert.equal((await q(`update public.topics set title = 'x' where created_by is null`)).affectedRows, 0, 'tayyor mavzuni faqat admin tahrirlaydi');
    await q('delete from public.topics where id = $1', [t.id]);
  });
  await as('admin', async () => {
    const id = (await one('select id from public.topics where created_by is null order by id limit 1')).id;
    assert.equal((await q(`update public.topics set active = active where id = $1`, [id])).affectedRows, 1);
  });
});

test('pilot taqvimi: pedagog oʻqiydi, faqat admin yozadi; shakl cheklangan', async () => {
  const plan = `'{"start":"2027-01-11","end":"2027-03-07","minWeekly":2}'::jsonb`;
  await as('t1', async () => {
    assert.deepEqual((await one('select pilot from public.settings')).pilot, {});
    assert.equal((await q(`update public.settings set pilot = ${plan}`)).affectedRows, 0);
  });
  await as('admin', async () => {
    await q(`update public.settings set pilot = ${plan}`);
    await assert.rejects(q(`update public.settings set pilot = '[1,2]'::jsonb`), /settings_pilot_shape/);
    await assert.rejects(q(`update public.settings set pilot = jsonb_build_object('x', repeat('a', 5000))`), /settings_pilot_shape/);
  });
  await as('t1', async () => assert.equal((await one('select pilot from public.settings')).pilot.start, '2027-01-11'));
});

test('tadqiqotchi telefoni: faqat pedagog/admin oʻqiydi, faqat admin yozadi; bola va mehmon koʻrmaydi', async () => {
  await as('admin', async () => {
    assert.equal((await q(`update public.research_contact set researcher = 'Tadqiqotchi', phone = '+998 90 000 00 00'`)).affectedRows, 1);
    await assert.rejects(q(`update public.research_contact set phone = repeat('1', 31)`), /check constraint/);
    await assert.rejects(q(`insert into public.research_contact (id) values (2)`), /permission denied/);
  });
  await as('t1', async () => {
    assert.equal((await one('select phone from public.research_contact')).phone, '+998 90 000 00 00');
    assert.equal((await q(`update public.research_contact set phone = '1'`)).affectedRows, 0);
  });
  await as('child1', async () => assert.equal((await rows('select * from public.research_contact')).length, 0));
  await as('p1', async () => assert.equal((await rows('select * from public.research_contact')).length, 0));
  await asUser(null, false, async () => await assert.rejects(q('select * from public.research_contact'), /permission denied/));
});

test('AI limiti: bola 40, pedagog 200 soʻrov/kun; bloklangan foydalanuvchi ruxsatsiz', async () => {
  await as('child1', async () => {
    const r = (await one('select public.ai_consume() r')).r;
    assert.equal(r.ok, true); assert.equal(r.role, 'child'); assert.equal(r.student, S1); assert.equal(r.limit, 40);
  });
  await q('update public.ai_usage set count = 40 where user_id = $1', [U.child1]);
  await as('child1', async () => {
    assert.equal((await one('select public.ai_consume() r')).r.error, 'daily_limit');
  });
  await as('t1', async () => { assert.equal((await one('select public.ai_consume() r')).r.limit, 200); });
  await as('sneaky', async () => { assert.equal((await one('select public.ai_consume() r')).r.error, 'forbidden'); });
});

test('murabbiy: urinishlar jurnali faqat bola sessiyasidan yoziladi va tegishli kattalarga koʻrinadi', async () => {
  await as('child1', async () => {
    const n = (await one(`select public.log_activity('xotira', $1) n`, [JSON.stringify([
      { i: 0, type: 'match', score: 1, ms: 12000.7 },
      { i: 1, type: 'seq', score: 0.67, ms: 9000 },
      { i: 2, type: 'tf', score: 7, ms: 99999999 },
      { i: 3, type: 'hack', score: 1 },
      { i: 'x', type: 'tf', score: 1 },
      { i: 4, type: 'tf', score: '1' },
      'yomon'
    ])])).n;
    assert.equal(n, 3, 'faqat toʻgʻri qatorlar yoziladi');
    const a = await rows('select task_idx, score::float s, ms from public.activity order by task_idx');
    assert.deepEqual(a.map(x => [x.task_idx, x.s, x.ms]), [[0, 1, 12001], [1, 0.67, 9000], [2, 1, 3600000]]);
    await assert.rejects(q(`select public.log_activity('yoq', '[]')`), /bad_station/);
    // 9-bosqich: yangi oʻyin turlari va qoʻshimcha sayohat bekati
    const n2 = (await one(`select public.log_activity('maqom-darvoza', $1) n`, [JSON.stringify([
      { i: 0, type: 'inst', score: 1, ms: 4000 }, { i: 1, type: 'echo', score: 0.5, ms: 9000 }, { i: 2, type: 'note', score: 0.8, ms: 7000 }
    ])])).n;
    assert.equal(n2, 3, 'inst, echo, note qabul qilinadi');
    // 5-bosqich: shartli oʻyinlar va zamonaviy sayohat bekati
    const n3 = (await one(`select public.log_activity('kosmos-yulduz', $1) n`, [JSON.stringify([
      { i: 0, type: 'play', score: 1, ms: 30000 }, { i: 1, type: 'cmp', score: 0.75, ms: 20000 }, { i: 2, type: 'blitz', score: 0.5, ms: 40000 }, { i: 3, type: 'beat', score: 0.9, ms: 15000 }, { i: 4, type: 'yoq', score: 1 }
    ])])).n;
    assert.equal(n3, 4, 'cmp, beat, play, blitz qabul qilinadi; nomaʼlum tur tashlanadi');
    await assert.rejects(q(`insert into public.activity (student_id, station_id, task_idx, task_type, score) values ($1, 'xotira', 0, 'tf', 1)`, [S1]), /permission denied/);
    await q(`select public.chat_log_add('aziza', 'Alla nima?', 'Alla — mayin qoʻshiq.')`);
    assert.equal((await rows('select * from public.chat_log')).length, 1);
  });
  await as('t2', async () => {
    await assert.rejects(q(`select public.log_activity('xotira', '[]')`), /no_child_session/, 'bola sessiyasisiz yozib boʻlmaydi');
  });
  await as('t1', async () => {
    assert.equal((await rows('select * from public.activity where student_id = $1', [S1])).length, 10);
    assert.equal((await rows('select * from public.chat_log')).length, 1, 'pedagog oʻz bolasining suhbatini koʻradi');
  });
  await as('p1', async () => {
    assert.equal((await rows('select * from public.activity')).length, 10, 'bogʻlangan ota-ona koʻradi');
  });
  await as('t2', async () => {
    assert.equal((await rows('select * from public.activity')).length, 0, 'begona pedagog koʻrmaydi');
    assert.equal((await rows('select * from public.chat_log')).length, 0);
  });
  await as('p2', async () => {
    assert.equal((await rows('select * from public.chat_log')).length, 0, 'begona ota-ona koʻrmaydi');
  });
  await asUser(null, false, async () => {
    await assert.rejects(q('select * from public.activity'), /permission denied/);
  });
});

test('tadqiqot: guruh tajriba/nazorat, bosqichli diagnostika faqat pedagog va adminga', async () => {
  await as('t1', async () => {
    await q(`update public.groups set cohort = 'exp' where id = $1`, [G1]);
    await assert.rejects(q(`update public.groups set cohort = 'boshqa' where id = $1`, [G1]), /check constraint/);
    await q(`insert into public.assessments (student_id, phase, scores, assessed_by) values ($1, 'pre', '{"c1":1,"c2":2}', $2)`, [S1, U.t2]);
    const a = await one(`select scores, assessed_by from public.assessments where student_id = $1 and phase = 'pre'`, [S1]);
    assert.deepEqual(a.scores, { c1: 1, c2: 2 });
    assert.equal(a.assessed_by, U.t1, 'kim baholaganini baza yozadi, mijoz emas');
    // bir bosqichga bitta yozuv: qayta saqlash yangilaydi
    await q(`insert into public.assessments (student_id, phase, scores) values ($1, 'pre', '{"c1":2}')
      on conflict (student_id, phase) do update set scores = excluded.scores`, [S1]);
    assert.deepEqual((await one(`select scores from public.assessments where student_id = $1 and phase = 'pre'`, [S1])).scores, { c1: 2 });
    await assert.rejects(q(`insert into public.assessments (student_id, phase, scores) values ($1, 'post', '{"c1":4}')`, [S1]), /check constraint/);
    await assert.rejects(q(`insert into public.assessments (student_id, phase, scores) values ($1, 'post', '{"c9":1}')`, [S1]), /check constraint/);
    await assert.rejects(q(`insert into public.assessments (student_id, phase) values ($1, 'yil')`, [S1]), /check constraint/);
    await assert.rejects(q(`insert into public.assessments (student_id, phase) values ($1, 'pre')`, [S3]), /row-level security/, 'begona bola');
  });
  await as('t2', async () => {
    assert.equal((await rows('select * from public.assessments')).length, 0);
    assert.equal((await q(`update public.groups set cohort = 'ctrl' where id = $1`, [G1])).affectedRows, 0);
  });
  await as('p1', async () => { assert.equal((await rows('select * from public.assessments')).length, 0, 'ota-ona tadqiqot diagnostikasini koʻrmaydi'); });
  await as('child1', async () => { assert.equal((await rows('select * from public.assessments')).length, 0); });
  await as('admin', async () => { assert.equal((await rows('select * from public.assessments')).length, 1); });
  await asUser(null, false, async () => {
    await assert.rejects(q('select * from public.assessments'), /permission denied/);
  });
  assert.equal((await one('select cohort from public.groups where id = $1', [G1])).cohort, 'exp');
});

test('guruh kodini yangilash eski kod bilan kirgan bolalarni chiqaradi', async () => {
  await as('t1', async () => {
    const c = (await one('select public.regenerate_join_code($1) c', [G1])).c;
    assert.notEqual(c, G1code);
  });
  await as('child1', async () => {
    await assert.rejects(q(`select public.submit_result('xazina', 90)`), /no_child_session/);
  });
});

test('bloklangan pedagog oʻz maʼlumotlarini ham koʻrmaydi', async () => {
  await as('admin', async () => { await q(`select public.admin_set_user($1, 'blocked')`, [U.t1]); });
  await as('t1', async () => {
    assert.equal((await rows('select id from public.groups')).length, 0);
    assert.equal((await rows('select id from public.students')).length, 0);
  });
  await as('admin', async () => { await q(`select public.admin_set_user($1, 'active')`, [U.t1]); });
});

test('guruh oʻchirilsa bolalar va natijalari ham oʻchadi', async () => {
  await as('t1', async () => { await q('delete from public.groups where id = $1', [G1]); });
  assert.equal((await one('select count(*)::int n from public.students where group_id = $1', [G1])).n, 0);
  assert.equal((await one('select count(*)::int n from public.results where student_id = any($1)', [[S1, S2]])).n, 0);
  assert.equal((await one('select count(*)::int n from public.student_parents where student_id = $1', [S1])).n, 0);
});
