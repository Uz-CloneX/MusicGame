// Ishlab turgan server ustida toʻliq zanjir sinovi (vaqtinchalik hisoblar bilan, oxirida oʻchiriladi).
// Ishlatish: npm run server:test   (yoki: node server/smoke-test.mjs [manzil], standart: http://localhost:54380)
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
import { PORT, secrets, psql } from './lib.mjs';

const s = secrets();
const URL_ = (process.argv[2] || `http://localhost:${PORT.gateway}`).replace(/\/$/, '');
const tag = 'smoke-' + randomBytes(4).toString('hex');
const mk = () => createClient(URL_, s.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const ok = (c, m) => { if (!c) throw new Error('XATO: ' + m); console.log('  ✓', m); };
const must = ({ data, error }, m) => { if (error) throw new Error(`XATO: ${m}: ${error.message}`); return data; };
const emails = [];
async function signUp(cli, role, name) {
  const email = `${tag}-${role}${emails.length}@example.com`; emails.push(email);
  const d = must(await cli.auth.signUp({ email, password: 'Sinov-' + randomBytes(6).toString('hex'), options: { data: { role, full_name: name } } }), 'signUp ' + role);
  return { email, id: d.user.id, session: d.session };
}

console.log('Manzil:', URL_);
try {
  const page = await fetch(URL_ + '/admin.html'); ok(page.ok, 'admin.html ochiladi');
  // Sayt shu server uchun yigʻilganmi (npm run server:build): JS fayllardan birida shu serverning anon kaliti boʻlishi kerak
  const scripts = [...(await page.text()).matchAll(/(?:src|href)="([^"]+\.js)"/g)].map(m => new URL(m[1], URL_ + '/').href);
  let keyed = false;
  for (const u of scripts) if ((await (await fetch(u)).text()).includes(s.anonKey)) { keyed = true; break; }
  ok(keyed, 'sayt shu server uchun yigʻilgan (anon kalit joyida)');
  ok((await fetch(URL_ + '/administrator.html')).ok, 'administrator.html ochiladi');
  const adm = await fetch(URL_ + '/auth/v1/admin/users'); ok(adm.status === 403, 'Auth admin API tashqaridan yopiq');

  const A = mk(), T = mk(), C = mk(), P = mk(), X = mk();
  const admin = await signUp(A, 'teacher', 'Sinov admin');
  psql(s, `select public.bootstrap_admin('${admin.email}')`);
  const teacher = await signUp(T, 'teacher', 'Sinov pedagog');
  ok(teacher.session, 'roʻyxatdan oʻtish darhol sessiya beradi (email tasdiqlash oʻchiq)');
  ok(must(await T.from('profiles').select('status').eq('id', teacher.id).single(), 'profil').status === 'pending', 'yangi pedagog tasdiq kutadi');
  ok(!!(await T.from('groups').insert({ teacher_id: teacher.id, name: 'X' })).error, 'tasdiqlanmagan pedagog guruh ocha olmaydi');
  must(await A.rpc('admin_set_user', { target: teacher.id, new_status: 'active' }), 'admin tasdiqlaydi'); ok(true, 'admin pedagogni tasdiqladi');

  const g = must(await T.from('groups').insert({ teacher_id: teacher.id, name: tag }).select('id, join_code').single(), 'guruh');
  const kid = must(await T.from('students').insert({ group_id: g.id, name: 'Sinov bola', avatar: 'doira' }).select('id').single(), 'bola');
  must(await T.rpc('set_student_pin', { student: kid.id, pin: '0123' }), 'PIN'); ok(true, `guruh (${g.join_code}), bola va rasmli parol yaratildi`);

  must(await C.auth.signInAnonymously(), 'anonim kirish'); ok(true, 'bola anonim sessiya oldi');
  const roster = must(await C.rpc('group_roster', { code: g.join_code.toLowerCase() }), 'roster');
  ok(roster.length === 1 && roster[0].has_pin, 'guruh kodi boʻyicha bolalar roʻyxati');
  ok(must(await C.rpc('child_login', { code: g.join_code, student: kid.id, pin: '5555' }), 'xato pin').error === 'wrong_pin', 'xato parol rad etiladi');
  ok(must(await C.rpc('child_login', { code: g.join_code, student: kid.id, pin: '0123' }), 'pin').ok, 'toʻgʻri parol bilan kirdi');
  const r = must(await C.rpc('submit_result', { station: 'zumrad', score: 80, task_scores: [1, 1, 0, 1, 1] }), 'natija');
  ok(r.best === 80, 'natija saqlandi');
  const la = must(await C.rpc('log_activity', { station: 'xotira', items: [{ i: 0, type: 'match', score: 1, ms: 4200 }, { i: 1, type: 'seq', score: 0.5, ms: 9000 }] }), 'urinishlar jurnali');
  ok(la === 2, 'murabbiy: urinishlar jurnaliga 2 ta yozuv tushdi');
  ok(must(await C.from('stations').select('id').eq('id', 'xotira'), 'bekat').length === 1, 'yangi "Xotira bogʻi" bekati bor');
  ok(!!(await C.from('results').insert({ student_id: kid.id, station_id: 'xazina', score: 100, best: 100 })).error, 'bola natijani toʻgʻridan-toʻgʻri yoza olmaydi');

  const parent = await signUp(P, 'parent', 'Sinov ota-ona');
  const code = must(await T.rpc('student_parent_code', { student: kid.id }), 'ota-ona kodi');
  ok(must(await P.rpc('link_parent', { code }), 'link').ok, 'ota-ona kod bilan ulandi');
  const pr = must(await P.from('results').select('station_id, best'), 'ota-ona natijalari');
  ok(pr.length === 1 && pr[0].best === 80, 'ota-ona farzand natijasini koʻradi');
  ok(must(await P.from('activity').select('task_type'), 'ota-ona faolligi').length === 2, 'ota-ona farzand faolligini koʻradi');

  must(await T.from('groups').update({ cohort: 'exp' }).eq('id', g.id), 'tajriba guruhi');
  must(await T.from('assessments').insert({ student_id: kid.id, phase: 'pre', scores: { c1: 1, c2: 2 } }), 'diagnostika');
  const as = must(await T.from('assessments').select('phase, scores, assessed_by'), 'diagnostika oʻqish');
  ok(as.length === 1 && as[0].scores.c2 === 2 && as[0].assessed_by === teacher.id, 'tadqiqot: pedagog diagnostika yozadi (kim baholagani bazada)');
  ok(!!(await T.from('assessments').insert({ student_id: kid.id, phase: 'post', scores: { c1: 9 } })).error, 'tadqiqot: notoʻgʻri baho rad etiladi');
  ok(must(await P.from('assessments').select('*'), 'ota-ona').length === 0, 'tadqiqot: ota-ona diagnostikani koʻrmaydi');

  await signUp(X, 'parent', 'Begona');
  ok(must(await X.from('students').select('id'), 'begona').length === 0, 'begona ota-ona hech kimni koʻrmaydi');
  ok(must(await X.from('results').select('*'), 'begona').length === 0, 'begona natijalarni koʻrmaydi');
  ok(must(await X.from('activity').select('*'), 'begona').length === 0, 'begona faollikni koʻrmaydi');
  ok(!!(await X.from('students').select('pin_hash')).error, 'PIN xeshi hech kimga koʻrinmaydi');

  const ai = await T.functions.invoke('ai', { body: { kind: 'group' } });
  let code2 = ''; try { code2 = (await ai.error?.context?.json())?.error; } catch { /* */ }
  ok(ai.data?.text || code2 === 'ai_not_configured', `AI funksiyasi javob beradi (${ai.data?.text ? 'matn keldi' : code2})`);
  const ch = await C.functions.invoke('ai', { body: { kind: 'chat', hero: 'aziza', message: 'Salom!' } });
  let code3 = ''; try { code3 = (await ch.error?.context?.json())?.error; } catch { /* */ }
  ok(ch.data?.text || code3 === 'ai_not_configured', `suhbat agenti javob beradi (${ch.data?.text ? 'matn keldi' : code3})`);
  console.log('\nHAMMASI ISHLAYAPTI');
} finally {
  if (emails.length) {
    psql(s, `delete from public.groups where name = '${tag}'; delete from auth.users where email like '${tag}-%@example.com';`);
    console.log('Sinov hisoblari oʻchirildi.');
  }
}
