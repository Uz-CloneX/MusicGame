// 9-bosqich: qoʻshimcha sayohatlar (xaritalar) va yangi oʻyin turlari (inst, echo, note)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, MAP, mapOf, DEF, DEF_MAPS, TYPES, HER, INST_NAME, ECHO_INST, NOTE_NAME, cleanTask, taskCrit, taskSpeech } from '../supabase/functions/_shared/content.js';
import { evalAnswer } from '../supabase/functions/_shared/prompts.js';
import { INST } from '../src/lib/instruments.js';

test('MAPS: asosiy + 5 ta sayohat, har biri toʻliq', () => {
  assert.equal(MAPS[0].id, 'asosiy');
  assert.equal(MAPS.length, 6);
  for (const m of MAPS) {
    assert.ok(HER[m.hero], m.id + ' qahramoni');
    assert.match(m.color, /^#[0-9a-f]{6}$/i);
    assert.ok(m.n && m.d && m.scene);
    if (m.id !== 'asosiy') { assert.equal(m.sky.length, 2); assert.equal(m.hill.length, 2); assert.ok(m.w); }
    assert.match(m.id, /^[a-z0-9_-]{1,20}$/);
  }
});

test('mapOf: nomaʼlum yoki yoʻq xarita — asosiy', () => {
  assert.equal(mapOf({ map: 'maqom' }), 'maqom');
  assert.equal(mapOf({ map: 'yoq' }), 'asosiy');
  assert.equal(mapOf({}), 'asosiy');
  assert.equal(mapOf(null), 'asosiy');
  assert.equal(MAP.raqs.hero, 'chol');
});

test('DEF_MAPS: har sayohatda 5 ta bekat, idlar noyob, topshiriqlar cleanTask dan oʻtadi', () => {
  const ids = new Set([...DEF, ...DEF_MAPS].map(s => s.id));
  assert.equal(ids.size, DEF.length + DEF_MAPS.length);
  for (const m of MAPS.filter(x => x.id !== 'asosiy')) {
    const L = DEF_MAPS.filter(s => s.map === m.id);
    assert.equal(L.length, 5, m.id);
    assert.deepEqual(L.map(s => s.ord).sort(), [1, 2, 3, 4, 5]);
  }
  const used = new Set();
  for (const s of DEF_MAPS) {
    assert.ok(HER[s.hero], s.id);
    assert.ok(s.speech.length >= 1 && s.tasks.length >= 3, s.id);
    for (const t of s.tasks) {
      used.add(t.type);
      assert.deepEqual(cleanTask(t, t.type), t, `${s.id}: ${t.q}`);
    }
  }
  for (const k of ['inst', 'echo', 'note']) assert.ok(used.has(k), k + ' ishlatilgan');
});

test('TYPES va cholgʻular: yangi turlar va 11 ta cholgʻu', () => {
  for (const k of ['inst', 'echo', 'note']) assert.ok(TYPES[k]);
  assert.equal(Object.keys(INST_NAME).length, 11);
  for (const k of Object.keys(INST_NAME)) assert.ok(INST[k], k + ' instruments.js da bor');
  for (const k of ECHO_INST) assert.ok(INST_NAME[k] && !INST[k].hits, k + ' kuy chala oladi');
  assert.equal(NOTE_NAME.length, 8);
});

test('cleanTask inst: notoʻgʻri kalitlar tashlanadi, toʻgʻri javob qoʻshiladi', () => {
  assert.equal(cleanTask({ type: 'inst', q: 'Bu?', s: 'gitara', opts: ['dutor', 'nay'] }, 'inst'), null);
  const t = cleanTask({ type: 'inst', q: 'Bu?', s: 'nay', opts: ['dutor', 'dutor', 'x', 'rubob', 'chang', 'tanbur'] }, 'inst');
  assert.equal(t.opts.length, 4);
  assert.ok(t.opts.includes('nay'));
  assert.equal(new Set(t.opts).size, 4);
  assert.equal(cleanTask({ type: 'inst', q: 'Bu?', s: 'nay', opts: [] }, 'inst'), null);
});

test('cleanTask echo / note: pogʻonalar 0..7, uzunlik chegarasi', () => {
  const e = cleanTask({ type: 'echo', q: 'Takrorla', inst: 'doira', notes: [0, 2, 9, -1, 4, 1.5, 7, 3, 5, 6] }, 'echo');
  assert.equal(e.inst, 'dutor'); // doira kuy chala olmaydi
  assert.ok(e.notes.length >= 2 && e.notes.length <= 6);
  assert.ok(e.notes.every(d => Number.isInteger(d) && d >= 0 && d <= 7));
  assert.equal(cleanTask({ type: 'echo', q: 'x', notes: [3] }, 'echo'), null);
  const n = cleanTask({ type: 'note', q: 'Qaysi?', notes: [0, 1, 2, 3, 4, 5, 6] }, 'note');
  assert.equal(n.notes.length, 5);
  assert.equal(cleanTask({ type: 'note', q: 'Qaysi?', notes: [] }, 'note'), null);
});

test('taskCrit va taskSpeech yangi turlar uchun', () => {
  assert.equal(taskCrit({ type: 'inst' }), 'c1');
  assert.equal(taskCrit({ type: 'echo' }), 'c4');
  assert.equal(taskCrit({ type: 'note' }), 'c5');
  assert.match(taskSpeech({ type: 'inst', q: 'Qaysi cholgʻu?', s: 'nay', opts: ['dutor', 'nay'] }), /Nay/);
  assert.ok(taskSpeech({ type: 'echo', q: 'Takrorla', inst: 'dutor', notes: [0, 1] }).length > 10);
});

test('evalAnswer: inst, echo, note', () => {
  const inst = { type: 'inst', q: 'Bu?', s: 'nay', opts: ['dutor', 'nay'] };
  assert.equal(evalAnswer(inst, { ans: 1 }).score, 1);
  assert.equal(evalAnswer(inst, { ans: 0 }).score, 0);
  assert.equal(evalAnswer(inst, { ans: 7 }).score, 0);
  const echo = { type: 'echo', q: 'T', inst: 'dutor', notes: [0, 2, 4, 2] };
  assert.equal(evalAnswer(echo, { seq: [0, 2, 4, 2] }).score, 1);
  assert.equal(evalAnswer(echo, { seq: [0, 1, 4, 'x'] }).score, 0.5);
  const note = { type: 'note', q: 'N', notes: [0, 4] };
  assert.equal(evalAnswer(note, { picks: [0, 3] }).score, 0.5);
  assert.match(evalAnswer(note, { picks: [0, 4] }).text, /Sol/);
});
