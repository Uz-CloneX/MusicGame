// Claude promptlari, javobni tekshirish va kontent testi (tarmoqsiz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEF, cleanTask, SND, taskCrit } from '../supabase/functions/_shared/content.js';
import { evalAnswer, tipPrompt, kidPrompt, groupPrompt, genPrompt, parseTasks, stationPrompt, parseStation, chatPrompt, parseChat, cleanKidText, reportPrompt } from '../supabase/functions/_shared/prompts.js';
import { coachSummary, kidMessage, alertsFor } from '../supabase/functions/_shared/coach.js';
import { aiConfig, openaiChat, chatWithFallback, LlmError, PRESETS } from '../supabase/functions/_shared/llm.js';

const zumrad = DEF.find(s => s.id === 'zumrad'), xazina = DEF.find(s => s.id === 'xazina'), tarvuz = DEF.find(s => s.id === 'tarvuz');

test('javob serverda qayta tekshiriladi', () => {
  assert.equal(evalAnswer(zumrad.tasks[0], { ans: 1 }).score, 1);
  assert.equal(evalAnswer(zumrad.tasks[0], { ans: 0 }).score, 0);
  assert.equal(evalAnswer(zumrad.tasks[0], { ans: 99 }).score, 0, 'diapazondan tashqari javob hisoblanmaydi');
  assert.match(evalAnswer(zumrad.tasks[0], { ans: 99 }).text, /tanlanmagan/);
  assert.equal(evalAnswer(xazina.tasks[0], { sel: [0, 2, 4, 6] }).score, 1);
  assert.equal(evalAnswer(xazina.tasks[0], { sel: [0, 1, 1, 'x', -3, 100] }).score, 0.5);
  assert.equal(evalAnswer(tarvuz.tasks[0], { seq: ['q', 'q', 'Q'] }).score, 1);
  assert.equal(evalAnswer(tarvuz.tasks[0], { seq: ['q', '<script>'] }).score, 0);
});

test('ertakchi prompti qahramon nomidan va bola javobi bilan', () => {
  const p = tipPrompt(zumrad, zumrad.tasks[0], { ans: 0 });
  assert.match(p.system, /Zumrad/);
  assert.match(p.user, /Bola tanlagan javob: Quvnoq, oʻynoqi/);
  assert.match(p.user, /notoʻgʻri/);
});

test('tahlil promptlarida ism yoʻq, faqat raqamlar', () => {
  const results = [{ student: 's1', station: 'zumrad', score: 80, best: 80, tries: 2, ts: [1, 1, 0, 1, 1] }];
  const k = kidPrompt(DEF, results, { c1: 3, c9: 2 });
  assert.match(k.user, /«Zumrad va Qimmat»: eng yaxshi natija 80%, 2 marta urinish/);
  assert.match(k.user, /Milliy cholgʻularni ovozidan taniydi: Yuqori/);
  assert.match(k.user, /«Xazina»: hali oʻtilmagan/);
  const g = groupPrompt({ stations: DEF, students: [{ id: 's1', name: 'Bekzod', assess: { c1: 2 } }, { id: 's2', name: 'Laylo' }], results, label: 'Lola' });
  assert.doesNotMatch(g.user + k.user, /Bekzod|Laylo/);
  assert.match(g.user, /Roʻyxatda 2 bola, oʻynagan: 1/);
  assert.match(g.user, /«Lola» guruhi/);
});

test('generator javobi tozalanadi: notoʻgʻri topshiriqlar tashlab yuboriladi', () => {
  const text = 'Mana: [{"type":"quiz","q":"Dutor qanday cholgʻu?","opts":["Torli","Zarbli"],"a":0,"s":"dutor"},{"type":"quiz","q":"Yomon","opts":["bitta"],"a":0},{"type":"quiz","q":"a notoʻgʻri","opts":["x","y"],"a":5},{"type":"quiz","q":"Tovushi begona","opts":["x","y"],"a":1,"s":"<img>"}]';
  const t = parseTasks(text, 'quiz', 5);
  assert.equal(t.length, 2);
  assert.deepEqual(t[0], { type: 'quiz', q: 'Dutor qanday cholgʻu?', opts: ['Torli', 'Zarbli'], a: 0, s: 'dutor' });
  assert.equal(t[1].s, undefined);
  assert.deepEqual(parseTasks('javob yoʻq', 'quiz'), []);
  assert.deepEqual(parseTasks('[{"type":"rhythm","q":"R","p":"q x Q"}]', 'rhythm'), [{ type: 'rhythm', q: 'R', p: 'q Q' }]);
  assert.match(genPrompt('Navroʻz', 'sort', 3).user, /3 ta yangi topshiriq/);
});

test('namunaviy bekatlar toʻgʻri tuzilgan va seed migratsiyasi yangilangan', () => {
  const seed = readFileSync(new URL('../supabase/migrations/20261208000100_seed_stations.sql', import.meta.url), 'utf8');
  const agents = readFileSync(new URL('../supabase/migrations/20261213000000_agents.sql', import.meta.url), 'utf8');
  for (const s of DEF) {
    assert.match(s.id, /^[a-z0-9_-]{1,40}$/);
    for (const t of s.tasks) {
      assert.deepEqual(cleanTask(t, t.type), t, `${s.id}: ${t.q}`);
      if (t.s) assert.ok(SND[t.s]);
    }
    assert.ok(seed.includes(JSON.stringify(s.tasks)), `${s.id} seed eskirgan: node scripts/gen-seed.mjs`);
  }
  // mavjud bazalar uchun yangi bekat agentlar migratsiyasida ham bor
  assert.ok(agents.includes(JSON.stringify(DEF.find(s => s.id === 'xotira').tasks)), 'xotira bekati agentlar migratsiyasida eskirgan');
});

test('yangi oʻyin turlari: xotira, ketma-ketlik, toʻgʻri/notoʻgʻri', () => {
  assert.deepEqual(cleanTask({ type: 'match', q: 'Juft', items: ['dutor', 'dutor', 'ari', 'nay', '<x>'] }), { type: 'match', q: 'Juft', items: ['dutor', 'nay'] });
  assert.equal(cleanTask({ type: 'match', q: 'Juft', items: ['dutor'] }), null, 'bitta cholgʻu bilan juft boʻlmaydi');
  assert.deepEqual(cleanTask({ type: 'seq', q: 'T', items: ['nay', 'doira', 'nay'] }), { type: 'seq', q: 'T', items: ['nay', 'doira'] });
  assert.deepEqual(cleanTask({ type: 'tf', q: 'Doira zarbli', a: true, s: 'doira', c: 'c1' }), { type: 'tf', q: 'Doira zarbli', a: true, s: 'doira', c: 'c1' });
  assert.equal(cleanTask({ type: 'tf', q: 'X', a: 'true' }), null, 'javob mantiqiy qiymat boʻlishi shart');
  const m = { type: 'match', q: 'J', items: ['dutor', 'nay', 'doira'] };
  assert.equal(evalAnswer(m, { moves: 3 }).score, 1);
  assert.equal(evalAnswer(m, { moves: 6 }).score, 0.5);
  assert.equal(evalAnswer(m, { moves: 1 }).score, 0, 'juftlar sonidan kam urinish — firibgarlik');
  const sq = { type: 'seq', q: 'S', items: ['nay', 'doira', 'dutor'] };
  assert.equal(evalAnswer(sq, { seq: ['nay', 'doira', 'dutor'] }).score, 1);
  assert.equal(Math.round(evalAnswer(sq, { seq: ['nay', 'dutor', 'doira'] }).score * 100), 33);
  assert.equal(evalAnswer({ type: 'tf', q: 'X', a: false }, { ans: false }).score, 1);
  assert.equal(evalAnswer({ type: 'tf', q: 'X', a: false }, { ans: 'false' }).score, 0);
  assert.equal(taskCrit({ type: 'quiz', s: 'alla' }), 'c3');
  assert.equal(taskCrit({ type: 'quiz', s: 'xalq' }), 'c2');
  assert.equal(taskCrit({ type: 'quiz' }), 'c5');
  assert.equal(taskCrit({ type: 'rhythm' }), 'c4');
  assert.equal(taskCrit({ type: 'tf', c: 'c3' }), 'c3');
});

test('kontent agenti: aralash topshiriqli bekat ajratiladi va tozalanadi', () => {
  const p = stationPrompt('Navroʻz', 4, ['quiz', 'match']);
  assert.match(p.user, /Navroʻz/); assert.match(p.user, /4 ta topshiriq/); assert.match(p.user, /Xotira oʻyini/);
  assert.doesNotMatch(p.user, /Ritm/, 'tanlanmagan tur promptda boʻlmaydi');
  const txt = '```json\n{"title":"Navroʻz","hero":"yoq","icon":"x","color":"red","speech":["Salom!"],"tasks":[{"type":"quiz","q":"Savol?","opts":["A","B"],"a":1},{"type":"match","q":"Juft","items":["dutor","nay"]},{"type":"tf","q":"X","a":"ha"}]}\n```';
  const st = parseStation(txt, 8);
  assert.equal(st.title, 'Navroʻz'); assert.equal(st.hero, 'aziza'); assert.equal(st.icon, 'nota'); assert.equal(st.color, '#e0a419');
  assert.equal(st.tasks.length, 2, 'notoʻgʻri topshiriq tashlab yuborildi');
  assert.equal(parseStation('{"title":"Boʻsh","tasks":[]}'), null);
  assert.deepEqual(parseTasks('[{"type":"seq","q":"T","items":["nay","doira"]}]', null), [{ type: 'seq', q: 'T', items: ['nay', 'doira'] }]);
});

test('gapiradigan agent: shaxsiy maʼlumot tozalanadi, xavfsizlik qoidalari va javob ajratish', () => {
  assert.equal(cleanKidText('mening raqamim +998 90 123 45 67, pochta ali@mail.uz'), 'mening raqamim …, pochta …');
  assert.equal(cleanKidText('x'.repeat(500)).length, 300);
  const p = chatPrompt({ hero: 'bobo', station: zumrad, task: zumrad.tasks[0], history: [{ role: 'hero', text: 'Salom!' }, { role: 'kid', text: 'Salom' }, { role: 'kid', text: 'qalay' }], message: 'Alla nima?' });
  assert.match(p.system, /Ali bobo/);
  assert.match(p.system, /shaxsiy maʼlumot/);
  assert.match(p.system, /tarbiyachisi yoki ota-onasiga/);
  assert.match(p.system, /Toʻgʻri javobni toʻgʻridan-toʻgʻri aytma/);
  assert.equal(p.messages[0].role, 'user', 'suhbat foydalanuvchi xabari bilan boshlanadi');
  assert.ok(p.messages.every((m, i) => !i || m.role !== p.messages[i - 1].role), 'rollar navbatma-navbat');
  assert.match(p.messages.at(-1).content, /qalay\nAlla nima\?/);
  assert.deepEqual(parseChat('Mana: {"text":"Alla — **mayin** qoʻshiq.","chips":["Yana ayt","Rahmat","3","4"]}'), { text: 'Alla — mayin qoʻshiq.', chips: ['Yana ayt', 'Rahmat', '3'] });
  assert.equal(parseChat('Oddiy matn javob').text, 'Oddiy matn javob');
});

test('murabbiy agenti: seriya, maqsad, koʻnikma, nishon va ogohlantirish', () => {
  const D = 86400000, now = new Date(2026, 11, 13, 12).getTime();
  const st = [zumrad, tarvuz, DEF.find(s => s.id === 'xotira')];
  const results = [
    { station: 'zumrad', score: 40, best: 40, tries: 1, ts: [0, 0, 1, 0, 1], hist: [{ at: now - 2 * D, score: 40 }], at: now - 2 * D },
    { station: 'tarvuz', score: 100, best: 100, tries: 2, ts: [1, 1, 1], hist: [{ at: now - 3 * D, score: 60 }, { at: now - D, score: 100 }], at: now - D }
  ];
  const activity = [0, 1, 2, 3, 4, 5].map(i => ({ station: 'xotira', i: i % 5, type: 'match', score: 1, ms: 60000, at: now - i * 1000 }));
  const c = coachSummary({ stations: st, results, activity, now });
  assert.equal(c.streak, 4, 'bugun, kecha, 2 va 3 kun oldin');
  assert.equal(c.today, 6); assert.equal(c.done, 2); assert.equal(c.total, 3);
  assert.equal(c.skills.c4.v, 100); assert.equal(c.skills.c3.v, 33); assert.equal(c.weak, 'c3');
  for (const b of ['first', 'stars3', 'rhythm', 'memory', 'persist', 'streak3']) assert.ok(c.badges.includes(b), b);
  assert.ok(!c.badges.includes('all'));
  assert.deepEqual(c.next, { station: 'xotira', title: 'Xotira bogʻi', why: 'new' });
  assert.match(kidMessage(c, now), /maqsad|Barakalla|Ofarin/);
  const idle = coachSummary({ stations: st, results: [{ ...results[0], hist: [{ at: now - 5 * D, score: 40 }], at: now - 5 * D }], activity: [], now });
  const al = alertsFor(idle, now);
  assert.ok(al.some(a => a.code === 'inactive' && a.text.startsWith('5 kun')));
  assert.ok(al.some(a => a.code === 'weak_c3'));
  assert.equal(alertsFor(coachSummary({ stations: st, now }), now)[0].code, 'never');
  const r = reportPrompt(c, 'parent', st);
  assert.match(r.user, /Ketma-ket faol kunlar: 4/); assert.match(r.system, /ota-onaga/);
  assert.doesNotMatch(reportPrompt(c, 'teacher', st).user, /Ali|Laylo/);
});

test('universal ulagich: provayder tanlash va OpenAI-mos soʻrov', async () => {
  const env = o => k => o[k];
  assert.equal(aiConfig(env({})), null, 'kalitsiz — AI oʻchiq');
  assert.deepEqual(aiConfig(env({ ANTHROPIC_API_KEY: 'k' })), { provider: 'anthropic', model: 'claude-opus-5-5' });
  assert.equal(aiConfig(env({ AI_PROVIDER: 'gemini', AI_API_KEY: 'k' })), null, 'model koʻrsatilmasa — sozlanmagan');
  const g = aiConfig(env({ AI_PROVIDER: 'gemini', AI_API_KEY: 'k', AI_MODEL: 'm1' }));
  assert.equal(g.baseUrl, PRESETS.gemini);
  assert.equal(aiConfig(env({ AI_PROVIDER: 'ollama', AI_MODEL: 'llama' })).apiKey, '', 'ollama kalitsiz ishlaydi');
  assert.equal(aiConfig(env({ AI_PROVIDER: 'openai', AI_API_KEY: 'k', AI_MODEL: 'm', AI_BASE_URL: 'http://x/v1/' })).baseUrl, 'http://x/v1');

  let seen;
  const ok = async (url, init) => { seen = { url, init: JSON.parse(init.body), auth: init.headers.Authorization }; return new Response(JSON.stringify({ choices: [{ message: { content: ' Salom! ' }, finish_reason: 'stop' }] }), { status: 200 }); };
  assert.equal(await openaiChat(g, { system: 'S', messages: [{ role: 'user', content: 'U' }], maxTokens: 50 }, ok), 'Salom!');
  assert.equal(seen.url, PRESETS.gemini + '/chat/completions');
  assert.equal(seen.auth, 'Bearer k');
  assert.deepEqual(seen.init.messages, [{ role: 'system', content: 'S' }, { role: 'user', content: 'U' }]);
  assert.equal(seen.init.model, 'm1');
  const fail = status => async () => new Response('{}', { status });
  await assert.rejects(openaiChat(g, { messages: [] }, fail(429)), e => e instanceof LlmError && e.code === 'busy');
  await assert.rejects(openaiChat(g, { messages: [] }, fail(401)), e => e.code === 'ai_not_configured');
  await assert.rejects(openaiChat(g, { messages: [] }, fail(400)), e => e.code === 'ai_error');
  await assert.rejects(openaiChat(g, { messages: [] }, async () => { throw new TypeError('net'); }), e => e.code === 'busy');
  const filtered = async () => new Response(JSON.stringify({ choices: [{ message: { content: '' }, finish_reason: 'content_filter' }] }));
  await assert.rejects(openaiChat(g, { messages: [] }, filtered), e => e.code === 'refused');
});

test('zaxira model: band yoki yopilgan model oʻrniga keyingisi javob beradi', async () => {
  const cfg = aiConfig(k => ({ AI_PROVIDER: 'gemini', AI_API_KEY: 'k', AI_MODEL: 'asosiy', AI_FALLBACKS: 'tez1, tez2,asosiy' })[k]);
  assert.deepEqual(cfg.fallbacks, ['tez1', 'tez2']);
  const run = async (plan, o) => {
    const asked = [];
    const fetchFn = async (_u, i) => { const m = JSON.parse(i.body).model; asked.push(m); const s = plan[m]; return s === 'ok' ? new Response(JSON.stringify({ choices: [{ message: { content: 'Salom' } }] })) : new Response('x', { status: s }); };
    try { return { text: await chatWithFallback(cfg, { messages: [] }, { ...o, fetchFn }), asked }; } catch (e) { return { code: e.code, asked }; }
  };
  assert.deepEqual(await run({ asosiy: 503, tez1: 404, tez2: 'ok' }, {}), { text: 'Salom', asked: ['asosiy', 'tez1', 'tez2'] });
  assert.deepEqual(await run({ asosiy: 'ok', tez1: 'ok' }, { fast: true }), { text: 'Salom', asked: ['tez1'] });
  assert.deepEqual(await run({ asosiy: 503, tez1: 429, tez2: 404 }, {}), { code: 'busy', asked: ['asosiy', 'tez1', 'tez2'] });
  assert.deepEqual(await run({ asosiy: 401 }, {}), { code: 'ai_not_configured', asked: ['asosiy'] });
});