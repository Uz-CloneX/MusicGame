// DJ uskunalari: zarb/tempo hisoblari, SYNC, krossfeyder, EQ/filtr, halqalar, garmonik kalitlar, sekvenser vaqti
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/lib/dj/math.js';
import * as X from '../src/lib/dj/midimsg.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`);

test('zarb hisobi va kvantlash', () => {
  near(M.spb(120), 0.5);
  near(M.beatAt(2, 120), 4);
  near(M.beatAt(2.25, 120, 0.25), 4);
  near(M.quantize(1.12, 120), 1);
  near(M.quantize(1.3, 120), 1.5);
  near(M.quantize(1.3, 120, 0, 4), 2); // 4 zarblik toʻr (takt)
  near(M.quantizeDown(1.49, 120), 1);
  near(M.quantizeDown(1.5, 120), 1.5);
  near(M.liveBpm(124, 1.05), 130.2);
});

test('SYNC: tempo tenglashtiriladi, yarim/qoʻsh tempo ham tanladi', () => {
  near(M.syncTempo(124, 128), 128 / 124);
  near(M.syncTempo(90, 128) * 90, 128); // 90 → 128 (1.42×) hali 1.5 dan kichik
  near(M.syncTempo(124, 64) * 124, 128); // 64 BPM trek bilan — qoʻsh tempo
  near(M.syncTempo(70, 140) * 70, 70); // 140 — ikki barobar: 1.0 (yarim tempo)
});

test('faza: ikki trek zarbini bir xil qilish', () => {
  near(M.phase(1.25, 120), 0.5);
  // master 0.1 zarb oldinda — siljish musbat
  near(M.phaseShift(0, 120, 0, 0.05, 120, 0), 0.05);
  // eng qisqa yoʻl: 0.9 zarb farqi oʻrniga −0.1
  near(M.phaseShift(0.45, 120, 0, 0, 120, 0), 0.05);
  const d = M.phaseShift(0.3, 124, 0, 7.7, 128, 0.02);
  assert.ok(Math.abs(d) <= M.spb(124) / 2 + 1e-9);
});

test('krossfeyder: doimiy quvvat va keskin (scratch) egri', () => {
  const [a0, b0] = M.xfade(0), [a1, b1] = M.xfade(1), [am, bm] = M.xfade(0.5);
  near(a0, 1); near(b0, 0); near(a1, 0, 1e-12); near(b1, 1);
  near(am * am + bm * bm, 1); // markazda quvvat oʻzgarmaydi
  assert.deepEqual(M.xfade(0.5, 'sharp'), [1, 1]);
  assert.deepEqual(M.xfade(0, 'sharp'), [1, 0]);
  assert.deepEqual(M.xfade(1, 'sharp'), [0, 1]);
  near(M.xfade(0.03, 'sharp')[1], 0.5, 1e-12);
  near(M.xfade(-1)[0], 1); // chegaradan chiqmaydi
});

test('EQ, filtr, trim va feyder', () => {
  assert.equal(M.eqDb(0), 0);
  assert.equal(M.eqDb(1), 6);
  assert.equal(M.eqDb(-0.5), -13);
  assert.equal(M.eqDb(-1), -60); // kill
  assert.deepEqual(M.filterHz(0), { lp: 20000, hp: 20 });
  assert.deepEqual(M.filterHz(0.03), { lp: 20000, hp: 20 }); // markazdagi oʻlik zona
  near(M.filterHz(-1).lp, 100, 1e-6);
  near(M.filterHz(1).hp, 9000, 1e-6);
  assert.ok(M.filterHz(-0.5).lp < 20000 && M.filterHz(-0.5).lp > 100);
  assert.equal(M.trimDb(1), 12);
  assert.equal(M.dbToGain(0), 1);
  assert.equal(M.dbToGain(-60), 0);
  assert.equal(M.faderGain(0), 0);
  assert.equal(M.faderGain(1), 1);
  assert.ok(M.faderGain(0.5) < 0.5);
});

test('tempo feyderi: pastga — tezroq (haqiqiy pultdagidek), diapazonlar', () => {
  assert.deepEqual(M.TEMPO_RANGES, [6, 10, 16, 50]);
  near(M.tempoFromFader(0, 10), 1);
  near(M.tempoFromFader(1, 10), 0.9); // tepada — sekinroq
  near(M.tempoFromFader(-1, 10), 1.1); // pastda — tezroq
  near(M.tempoFromFader(-1, 50), 1.5);
  for (const r of M.TEMPO_RANGES) for (const v of [-1, -0.3, 0, 0.7]) near(M.faderFromTempo(M.tempoFromFader(v, r), r), v, 1e-12);
});

test('halqa oʻlchamlari va vaqt koʻrinishi', () => {
  assert.equal(M.loopLabel(0.25), '1/4');
  assert.equal(M.loopLabel(1 / 16), '1/16');
  assert.equal(M.loopLabel(8), '8');
  assert.equal(M.halve(4), 2);
  assert.equal(M.halve(1 / 16), 1 / 16);
  assert.equal(M.double(32), 32);
  assert.equal(M.double(0.5), 1);
  assert.equal(M.fmtTime(83.42), '1:23.4');
  assert.equal(M.fmtTime(5), '0:05.0');
  assert.equal(M.fmtTime(-3), '0:00.0');
});

test('garmonik miks: Camelot kalitlari', () => {
  assert.equal(M.camelot('Am'), '8A');
  assert.equal(M.camelot('C'), '8B');
  assert.equal(M.camelot('X'), '');
  assert.ok(M.harmonic('Am', 'C')); // nisbiy major/minor
  assert.ok(M.harmonic('Am', 'Em')); // qoʻshni raqam
  assert.ok(M.harmonic('Am', 'Dm'));
  assert.ok(M.harmonic('C#m', 'G#m')); // 12A ↔ 1A
  assert.ok(!M.harmonic('Am', 'Fm'));
  assert.ok(!M.harmonic('Am', 'G'));
});

test('sekvenser vaqti va launchpad takt kvantlash', () => {
  near(M.stepTime(0, 120), 0);
  near(M.stepTime(4, 120), 0.5); // 4 ta 1/16 = 1 zarb
  near(M.stepTime(1, 120, 4, 0.5), 0.125 + 0.0625); // juft boʻlmagan qadam kechikadi
  near(M.stepTime(2, 120, 4, 0.5), 0.25);
  near(M.nextBar(0.1, 2), 2);
  near(M.nextBar(2, 2), 2); // aynan chegarada — shu takt
  near(M.nextBar(5.3, 2, 0.5), 6.5);
});

test('MIDI xabarlari: nota, CC, pitch-bend, tizim xabarlari', () => {
  assert.deepEqual(X.parse([0x90, 36, 127]), { type: 'on', ch: 0, n: 36, v: 1, raw: 127 });
  assert.equal(X.parse([0x99, 38, 0]).type, 'off'); // velocity 0 = oʻchirish
  assert.equal(X.parse([0x99, 38, 0]).ch, 9);
  assert.equal(X.parse([0x80, 40, 64]).type, 'off');
  const cc = X.parse([0xb1, 7, 64]); assert.equal(cc.type, 'cc'); assert.equal(cc.ch, 1); near(cc.v, 64 / 127);
  const pb = X.parse([0xe0, 0x7f, 0x7f]); assert.equal(pb.type, 'pb'); near(pb.v, 1);
  near(X.parse([0xe0, 0, 0x40]).v, 8192 / 16383);
  assert.equal(X.parse([0xf8]), null); assert.equal(X.parse([0xfe]), null); assert.equal(X.parse([0x40, 1, 2]), null); assert.equal(X.parse([]), null);
  assert.equal(X.keyOf(X.parse([0x90, 36, 100])), X.keyOf(X.parse([0x80, 36, 0]))); // on va off — bitta tugma
  assert.notEqual(X.keyOf(X.parse([0x90, 36, 100])), X.keyOf(X.parse([0xb0, 36, 100])));
  assert.equal(X.isPress(X.parse([0xb0, 1, 127])), true); assert.equal(X.isPress(X.parse([0xb0, 1, 0])), false);
});

test('jog gʻildiragi nisbiy qiymatlari', () => {
  assert.equal(X.jogMode(65), 'o64'); assert.equal(X.jogMode(63), 'o64'); assert.equal(X.jogMode(1), 'tc'); assert.equal(X.jogMode(127), 'tc');
  assert.equal(X.jogDelta(66, 'o64'), 2); assert.equal(X.jogDelta(61, 'o64'), -3);
  assert.equal(X.jogDelta(3, 'tc'), 3); assert.equal(X.jogDelta(125, 'tc'), -3);
});

test('standart joylashuvlar: MPC padlari, GM baraban, Launchpad', () => {
  assert.equal(X.mpcPadOf(36), 0); assert.equal(X.mpcPadOf(51), 15); assert.equal(X.mpcPadOf(35), -1); assert.equal(X.mpcPadOf(52), -1);
  assert.equal(X.GM_808[36], 'BD'); assert.equal(X.GM_808[38], 'SD'); assert.equal(X.GM_808[42], 'CH'); assert.equal(X.GM_808[46], 'OH');
  assert.deepEqual(X.lpCell(81), { r: 0, c: 0, side: false }); // eng tepa chap
  assert.deepEqual(X.lpCell(18), { r: 7, c: 7, side: false }); // eng past oʻng
  assert.deepEqual(X.lpCell(89), { r: 0, c: 8, side: true }); // tepadagi sahna tugmasi
  assert.equal(X.lpCell(5), null); assert.equal(X.lpCell(90), null); assert.equal(X.lpCell(80), null);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) assert.deepEqual(X.lpCell(X.lpNote(r, c)), { r, c, side: false });
});