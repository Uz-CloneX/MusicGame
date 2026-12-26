// Jonli sahna: qoʻl kinematikasi, cholgʻu profillari, zarb aniqlash, sahifa rejasi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const { solveArm } = await import('../src/lib/stage/character.js');
const { RIGS, rigOf, artOf, pitchPos } = await import('../src/lib/stage/instrig.js');
const { RIG } = await import('../src/lib/stage/rigdata.js');
const { createOnset, bandLevels, onNote, asOwner } = await import('../src/lib/stage/perf.js');
const { stagePlan } = await import('../src/lib/stage/stageplan.js');
const { INSTRUMENTS } = await import('../src/lib/instruments.js');
const { DEF, DEF_MAPS } = await import('../src/lib/content.js');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('qoʻl (IK): nishonga yetadi, boʻgʻimlar uzunligi saqlanadi, uzoq nishonda uzilib ketmaydi', () => {
  for (const T of [[60, 40], [90, -50], [-30, 80], [5, 8]]) for (const bend of [1, -1]) {
    const r = solveArm([0, 0], T, 50, 64, bend);
    assert.ok(Math.abs(dist([0, 0], r.e) - 50 * r.k) < 0.01 && Math.abs(dist(r.e, r.h) - 64 * r.k) < 0.6, `${T} ${bend}`);
    if (dist([0, 0], T) > 20) assert.ok(dist(r.h, T) < 0.01);
  }
  const far = solveArm([0, 0], [900, 0], 50, 64, 1);
  assert.ok(far.k <= 1.22 && far.h[0] < 145 && !Number.isNaN(far.e[0]));
});

test('har bir cholgʻu uchun profil va rasm bor; rasmda yozuv, kamon va soya yoʻq', () => {
  for (const x of INSTRUMENTS) {
    const P = RIGS[x.id]; assert.ok(P, x.id); assert.ok(P.w >= 50 && P.w <= 380, x.id);
    if (x.hits && P.hits) for (const [k] of x.hits) assert.ok(P.hits[k], `${x.id}: «${k}» zarbi uchun nuqta`);
    const a = artOf(x.id, P.crop || null), s = decodeURIComponent(a.src);
    assert.ok(a.vb.length === 4 && a.vb.every(Number.isFinite) && !/<text|class="bow"|filter="url/.test(s) && s.includes('xmlns='), x.id);
  }
  for (const id of ['djpult', 'vinil', 'mikser', 'sempler', 'drummashina', 'launchpad']) assert.equal(rigOf(id).pose, 'dj');
  assert.equal(rigOf('yoq-cholgu'), null);
  assert.ok(pitchPos('dutor', 40) === 0 && pitchPos('dutor', 90) === 1);
});

test('qahramon qatlamlari va fayllari joyida', () => {
  for (const [g, R] of Object.entries(RIG)) {
    for (const l of ['body', 'head', 'armU', 'armF', 'blink', 'm1', 'm2', 'm3', g === 'barchin' ? 'propArmF' : 'prop']) {
      assert.ok(R.layers[l]?.w > 0, `${g} ${l}`); assert.ok(existsSync(new URL(`../public/heroes/rig/${g}/${l}.webp`, import.meta.url)), `${g}/${l}.webp`);
    }
    assert.ok(R.shoulders[1][0] - R.shoulders[0][0] > 80);
  }
});

test('zarb aniqlash: 120 BPM impulslar topiladi, sokin shovqinda zarb yoʻq', () => {
  const o = createOnset(); let n = 0;
  for (let i = 0; i < 600; i++) { const t = i / 60, p = t % 0.5; if (o.push(p < 0.05 ? 0.9 : 0.12, t)) n++; }
  assert.ok(n >= 17 && n <= 21, `zarblar: ${n}`); assert.ok(Math.abs(o.bpm() - 120) < 4, `bpm ${o.bpm()}`);
  const q = createOnset(); let m = 0; for (let i = 0; i < 300; i++) if (q.push(0.02 + (i % 7) * 0.002, i / 60)) m++; assert.equal(m, 0);
  const bins = new Uint8Array(512); bins[2] = 255; const b = bandLevels(bins, 47); assert.ok(b.bass > 0.2 && b.mid < 0.01 && b.high === 0);
});

test('nota hodisasi: kim chalayotgani belgilanadi', async () => {
  const { emitNote } = await import('../src/lib/stage/perf.js'), got = [], off = onNote(e => got.push(e));
  emitNote({ id: 'dutor', m: 50, t: 1 }); asOwner('barchin', () => emitNote({ id: 'doira', k: 'bum', t: 2 })); off(); emitNote({ id: 'nay', m: 72, t: 3 });
  assert.deepEqual(got.map(e => [e.id, e.owner]), [['dutor', null], ['doira', 'barchin']]);
});

test('sahna javobni aytib qoʻymaydi: topish topshiriqlarida cholgʻu yashirin', () => {
  assert.equal(stagePlan('uskuna-nay').inst, 'nay'); assert.equal(stagePlan('chal-dutor-chertim').inst, 'dutor'); assert.equal(stagePlan('uskunalar-dj-vinil').inst, 'vinil');
  for (const h of ['uskunalar-oyin', 'uskunalar-oyin-z', 'uskunalar-farq']) { assert.equal(stagePlan(h).mystery, true); assert.equal(stagePlan(h).inst, undefined); }
  for (const h of ['xarita', 'organish', 'uskunalar', 'mukofot', 'bekat-zumrad']) assert.equal(stagePlan(h), null, h);
  for (const st of [...DEF, ...DEF_MAPS]) for (const task of st.tasks || []) {
    const p = stagePlan('bekat-' + st.id, { task });
    if (['play', 'beat', 'echo'].includes(task.type)) assert.equal(p.inst, task.inst); else assert.ok(p.mystery && !p.inst, `${st.id}: ${task.type}`);
  }
});
