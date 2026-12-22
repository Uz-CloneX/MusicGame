// 5-bosqich: shartli oʻyinlar (cmp, beat, play, blitz), zamonaviy sayohatlar va darslarga bogʻlanish
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEF_MAPS, TYPES, INST_ALL, PLAY_INST, BEAT_INST, CMP_K, LEARN_RE, cleanTask, taskCrit, taskSpeech, taskGoal, learnOf, beatNeed } from '../supabase/functions/_shared/content.js';
import { evalAnswer } from '../supabase/functions/_shared/prompts.js';
import { INST } from '../src/lib/instruments.js';
import { RANGES } from '../src/lib/ranges.js';
import { lessonsFor } from '../src/lib/songs.js';

const NEW = ['kosmos', 'orkestr', 'sahna'];
const NEWST = DEF_MAPS.filter(s => NEW.includes(s.map));

test('cholgʻu roʻyxatlari instruments.js / ranges.js bilan mos', () => {
  assert.deepEqual(Object.keys(INST_ALL).sort(), Object.keys(INST).sort());
  for (const k of PLAY_INST) assert.ok(RANGES[k], k + ' diapazoni bor');
  for (const k of BEAT_INST) assert.ok(INST[k].hits?.length, k + ' zarblari bor');
  for (const k of ['cmp', 'beat', 'play', 'blitz']) assert.ok(TYPES[k]);
});

test('yangi sayohatlar: 3 × 5 bekat, har bekatda yangi turdagi oʻyin, «Kuyni chal» darsi mavjud', () => {
  for (const m of NEW) assert.equal(NEWST.filter(s => s.map === m).length, 5, m);
  const used = new Set();
  for (const s of NEWST) {
    assert.ok(s.tasks.some(t => ['cmp', 'beat', 'play', 'blitz'].includes(t.type)), s.id + ' shartli oʻyin');
    for (const t of s.tasks) {
      used.add(t.type);
      assert.deepEqual(cleanTask(t, t.type), t, `${s.id}: ${t.q}`);
      if (t.type === 'play') assert.ok(lessonsFor(t.inst).some(l => l.id === t.song), `${t.inst}/${t.song} — darsda bor`);
      if (learnOf(t)) assert.match(learnOf(t), LEARN_RE);
    }
  }
  for (const k of ['cmp', 'beat', 'play', 'blitz']) assert.ok(used.has(k), k);
  assert.ok(NEWST.filter(s => s.tasks.some(t => learnOf(t))).length >= 12, 'koʻp bekat darsga bogʻlangan');
});

test('cleanTask: chegaralar va notoʻgʻri qiymatlar', () => {
  assert.equal(cleanTask({ type: 'cmp', q: 'x', k: 'zor' }), null);
  assert.deepEqual(cleanTask({ type: 'cmp', q: 'x', k: 'high', n: 99, need: 0, inst: 'doira' }), { type: 'cmp', q: 'x', k: 'high', n: 6, need: 1, inst: 'fortepiano' });
  assert.deepEqual(cleanTask({ type: 'beat', q: 'x', bpm: 300, n: 2, need: 0.33, inst: 'gitara' }), { type: 'beat', q: 'x', bpm: 140, n: 4, need: 0.5, inst: 'doira' });
  assert.equal(cleanTask({ type: 'play', q: 'x', inst: 'doira', song: 'yulduzcha' }), null);
  assert.equal(cleanTask({ type: 'play', q: 'x', inst: 'fortepiano', song: '<b>' }), null);
  assert.deepEqual(cleanTask({ type: 'play', q: 'x', inst: 'fortepiano', song: 'aka', len: 50, miss: -3 }), { type: 'play', q: 'x', inst: 'fortepiano', song: 'aka', len: 12, miss: 0 });
  assert.equal(cleanTask({ type: 'blitz', q: 'x', items: ['dutor', 'dutor', 'yoq'] }), null);
  const b = cleanTask({ type: 'blitz', q: 'x', items: ['dutor', 'nay', 'gitara', 'gong', 'x'], sec: 1, need: 9 });
  assert.deepEqual(b, { type: 'blitz', q: 'x', items: ['dutor', 'nay', 'gitara', 'gong'], sec: 3, need: 4 });
  // learn: faqat ilova ichidagi oʻrganish sahifalari
  assert.equal(cleanTask({ type: 'tf', q: 'x', a: true, learn: '#chal-fortepiano-aka' }).learn, '#chal-fortepiano-aka');
  assert.equal(cleanTask({ type: 'tf', q: 'x', a: true, learn: 'https://evil.example' }).learn, undefined);
  assert.equal(cleanTask({ type: 'tf', q: 'x', a: true, learn: '#bekat-xazina' }).learn, undefined);
  assert.equal(cleanTask({ type: 'tf', q: 'x', a: true, learn: 'javascript:alert(1)' }).learn, undefined);
});

test('shart matni, beatNeed (kasr xatosiz), mezon va nutq', () => {
  assert.equal(beatNeed({ n: 10, need: 0.7 }), 7);
  assert.equal(beatNeed({ n: 12, need: 0.7 }), 9);
  assert.equal(beatNeed({ n: 16, need: 0.75 }), 12);
  assert.match(taskGoal({ type: 'beat', n: 10, need: 0.7 }), /kamida 7 /);
  assert.match(taskGoal({ type: 'play', miss: 0 }), /xatosiz/);
  assert.equal(taskGoal({ type: 'quiz' }), '');
  assert.equal(learnOf({ type: 'play', inst: 'gitara', song: 'aka' }), '#chal-gitara-aka');
  assert.equal(taskCrit({ type: 'beat' }), 'c4');
  assert.equal(taskCrit({ type: 'blitz' }), 'c1');
  assert.equal(taskCrit({ type: 'cmp' }), 'c5');
  for (const k of Object.keys(CMP_K)) assert.ok(taskSpeech({ type: 'cmp', q: 'Savol', k, n: 4, need: 3 }).includes(CMP_K[k]));
});

test('evalAnswer: shartli oʻyinlar', () => {
  const cmp = { type: 'cmp', q: 'x', k: 'high', n: 4, need: 3, inst: 'fortepiano' };
  assert.equal(evalAnswer(cmp, { right: 3 }).score, 0.75);
  assert.match(evalAnswer(cmp, { right: 3 }).text, /bajarildi/);
  assert.equal(evalAnswer(cmp, { right: 'x' }).score, 0);
  const beat = { type: 'beat', q: 'x', bpm: 90, n: 8, need: 0.75, inst: 'doira' };
  assert.equal(evalAnswer(beat, { hits: 99 }).score, 1);
  assert.match(evalAnswer(beat, { hits: 5 }).text, /bajarilmadi/);
  const play = { type: 'play', q: 'x', inst: 'fortepiano', song: 'aka', len: 8, miss: 2 };
  assert.equal(evalAnswer(play, { mistakes: 2, done: true }).score, 1);
  assert.equal(evalAnswer(play, { mistakes: 6, done: true }).score, 0.5);
  assert.equal(evalAnswer(play, { mistakes: 0 }).score, 0);
  const bz = { type: 'blitz', q: 'x', items: ['dutor', 'nay', 'gong'], sec: 5, need: 2 };
  assert.equal(evalAnswer(bz, { right: 2 }).score, 0.67);
});
