// Claude promptlari, javobni tekshirish va kontent testi (tarmoqsiz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEF, cleanTask, SND } from '../supabase/functions/_shared/content.js';
import { evalAnswer, tipPrompt, kidPrompt, groupPrompt, genPrompt, parseTasks } from '../supabase/functions/_shared/prompts.js';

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
  for (const s of DEF) {
    assert.match(s.id, /^[a-z0-9_-]{1,40}$/);
    for (const t of s.tasks) {
      assert.deepEqual(cleanTask(t, t.type), t, `${s.id}: ${t.q}`);
      if (t.s) assert.ok(SND[t.s]);
    }
    assert.ok(seed.includes(JSON.stringify(s.tasks)), `${s.id} seed eskirgan: node scripts/gen-seed.mjs`);
  }
});
