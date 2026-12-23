// «Yangi kuy yaratishni oʻrganamiz»: darslar qoidalari, naqsh, ritm va Bastakorga mos kuy
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, KY_N, KY_INST, RHY, USUL, isHill, motifTune, tuneEvents } from '../src/game/kuyyarat.js';
import { validSong } from '../src/lib/staff.js';
import { INST } from '../src/lib/instruments.js';
import { RHYTHMS_M } from '../src/lib/songs.js';
import { COMPOSER_INST } from '../src/game/studio.js';

test('Darslar tuzilishi: namunalar oʻz qoidasidan oʻtadi', () => {
  assert.equal(KY_N, 8);
  for (const L of LESSONS) {
    assert.ok(L.n && L.d && L.say && L.learn, L.n);
    assert.equal(L.demo.length, L.slots, L.n);
    assert.ok(L.demo.every(d => L.allow.includes(d) || (L.fixed || []).includes(d)), L.n + ': namuna ruxsat etilgan notalarda');
    (L.fixed || []).forEach((d, i) => assert.equal(L.demo[i], d, L.n + ': namuna savolni saqlaydi'));
    const s = { rhy: L.rhy ? 'ot' : '', usul: L.usul ? 'lapar' : '' };
    assert.equal(L.rule(L.demo, s), '', L.n + ': namuna qoidadan oʻtsin');
    assert.notEqual(L.rule(Array(L.slots).fill(null), s), '', L.n + ': boʻsh kuy oʻtmasin');
  }
});

test('Qoidalar: uy notasi, tepalik, ritm va usul talab qilinadi', () => {
  const [, home, qa, hill, , rhy, usul, fin] = LESSONS;
  assert.notEqual(home.rule([0, 1, 2, 4, 5, 4, 2, 1]), '');
  assert.equal(home.rule([4, 5, 4, 2, 1, 2, 1, 0]), '');
  assert.notEqual(qa.rule([0, 2, 1, 4, 5, 5, 4, 2]), '');
  assert.ok(isHill([0, 1, 2, 4, 5, 4, 2, 0]));
  assert.ok(isHill([0, 2, 2, 5, 7, 5, 5, 1]));
  assert.ok(!isHill([5, 4, 2, 0, 1, 2, 4, 5]));
  assert.ok(!isHill([0, 1, 2, 4, 5, 6, 7, 7]));
  assert.notEqual(hill.rule([0, 1, 2, 3, 4, 5, 6, 7]), '');
  assert.notEqual(rhy.rule([0, 0, 2, 4, 4, 2, 1, 0], { rhy: '' }), '');
  assert.notEqual(usul.rule([4, 5, 4, 3, 2, 1, 2, 0], { usul: '' }), '');
  assert.notEqual(fin.rule(Array(16).fill(0)), '', 'bir xil nota yetmaydi');
  assert.ok(validSong(fin.demo), 'oxirgi dars kuyi Bastakorga mos');
});

test('Naqsh A A B A va chalish hodisalari', () => {
  const t = motifTune([4, 2, 4, 5]);
  assert.equal(t.length, 16);
  assert.deepEqual(t.slice(8, 12), [5, 3, 5, 6]);
  assert.equal(t[15], 0);
  const ev = tuneEvents(LESSONS[4], [4, 2, 4, 5]);
  assert.equal(ev.length, 16); assert.ok(ev.every(e => e[3] >= 0 && e[3] < 4));
  for (const [, , d] of RHY) assert.equal(d.length, 8);
  const r = tuneEvents(LESSONS[5], [0, 0, 2, 4, 4, 2, 1, 0], { rhy: 'ot' });
  assert.equal(r.at(-1)[1] + r.at(-1)[2], RHY.find(x => x[0] === 'ot')[2].reduce((a, b) => a + b, 0));
  assert.equal(tuneEvents(LESSONS[6], [4, 5, 4, 3, 2, 1, 2, 0]).length, 16, 'usul darsida kuy ikki marta');
});

test('Cholgʻular va usullar mavjud', () => {
  for (const i of KY_INST) { assert.ok(INST[i] && !INST[i].hits, i); assert.ok(COMPOSER_INST.includes(i), i + ' Bastakorda ham boʻlsin'); }
  for (const u of USUL) assert.ok(RHYTHMS_M.find(r => r.id === u), u);
});
