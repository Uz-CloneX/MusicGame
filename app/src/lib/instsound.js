// Cholgʻular ovozi (milliy va zamonaviy).
// Agar public/samples/<cholgʻu>/ papkasida yozib olingan ovoz boʻlsa (roʻyxati samples.json, scripts/samples.mjs yaratadi),
// oʻsha ishlatiladi: eng yaqin nota olinib, tezligi oʻzgartiriladi. Yoʻq boʻlsa — Web Audio sintezi.
import { ac, out, noise, osc, pluck, flute, brass, bum, tak, mf, setBells } from './audio.js';

import { emitNote } from './stage/perf.js';

// Bolalar uchun nota nomlari (solfedjio) va ranglari
export const SOLF = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'Lya', 'Si'];
export const NOTE_COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa'];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
/** Do-majorda i-pogʻona (0 — Do, 7 — yuqori Do) → MIDI, base — Do ning MIDI raqami */
export const degreeMidi = (i, base = 60) => base + 12 * Math.floor(i / 7) + MAJOR[((i % 7) + 7) % 7];
/** Nota nomi: 0 → «Do», 7 → «Do²» */
export const degreeName = i => SOLF[((i % 7) + 7) % 7] + (i >= 7 ? '²' : '');
export const degreeColor = i => NOTE_COLORS[((i % 7) + 7) % 7];

/** «C4», «F#3», «Bb4» → MIDI; xato boʻlsa null */
export function noteMidi(name) {
  const m = /^([A-Ga-g])(#|s|b)?(-?\d)$/.exec(String(name));
  if (!m) return null;
  const pc = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1].toLowerCase()] + (m[2] === '#' || m[2] === 's' ? 1 : m[2] === 'b' ? -1 : 0);
  return 12 * (+m[3] + 1) + pc;
}

// ---------- sintez ----------
function bowed(m, t, dur, p = 0.22) { // gʻijjak: kamon bilan chalinadigan tor
  const c = ac(), f = mf(m), g = c.createGain(), fl = c.createBiquadFilter(), o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + 0.09); g.gain.setValueAtTime(p, t + Math.max(0.1, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
  fl.type = 'lowpass'; fl.frequency.value = 2600; fl.Q.value = 2;
  o.type = 'sawtooth'; o.frequency.value = f; l.frequency.value = 5.6; lg.gain.value = f * 0.01;
  l.connect(lg).connect(o.frequency); o.connect(fl).connect(g).connect(out());
  [o, l].forEach(x => { x.start(t); x.stop(t + dur + 0.2); });
  noise(t, dur, 'bandpass', 3000, 1.5, 0.05, dur, 0.015);
}
function reed(m, t, dur, p = 0.2, bright = 1400, q = 4) { // surnay / qoʻshnay: qamishli puflama
  const c = ac(), f = mf(m), g = c.createGain(), fl = c.createBiquadFilter(), o = c.createOscillator(), o2 = c.createOscillator(), l = c.createOscillator(), lg = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + 0.04); g.gain.setValueAtTime(p, t + Math.max(0.05, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
  fl.type = 'bandpass'; fl.frequency.value = bright; fl.Q.value = q * 0.25;
  o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'square'; o2.frequency.value = f * 1.003;
  l.frequency.value = 6; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  o.connect(fl); o2.connect(fl); fl.connect(g).connect(out());
  [o, o2, l].forEach(x => { x.start(t); x.stop(t + dur + 0.12); });
}
// Rubob: tor modeli (Karplus–Strong, kasr kechikish bilan aniq sozlangan). Mediator koʻprikka yaqin uradi —
// shuning uchun qoʻzgʻatish tarogʻsimon filtrdan oʻtadi; qoʻsh torlar biroz farqli sozlangan; teri qopqoq burunli rezonans beradi.
const RB = new Map();
function ksString(sr, f, len, t60, pick, seed) {
  // halqa kechikishi: N − 0,5 (oʻrtacha olish) + fr (allpass) = sr / f
  const P = sr / f + 0.5, N = Math.max(2, Math.floor(P)), fr = P - N, C = (1 - fr) / (1 + fr);
  const loss = 10 ** (-3 / (t60 * f)), buf = new Float32Array(N), d = new Float32Array(len);
  let r = seed;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 1073741823.5 - 1; };
  const ex = Array.from({ length: N }, rnd), k = Math.max(1, Math.round(N * pick));
  for (let i = 0; i < N; i++) buf[i] = ex[i] - 0.9 * ex[(i + N - k) % N];
  let j = 0, ax = 0, ay = 0;
  for (let i = 0; i < len; i++) {
    const a = buf[j], b = buf[(j + 1) % N], x = 0.5 * (a + b) * loss;
    const y = C * x + ax - C * ay; ax = x; ay = y; // birinchi tartibli allpass: kasr kechikish
    d[i] = a; buf[j] = y; j = (j + 1) % N;
  }
  return d;
}
function rubobBuf(m) {
  if (RB.has(m)) return RB.get(m);
  const c = ac(), sr = c.sampleRate, f = mf(m), len = Math.round(sr * 2.4), t60 = Math.max(0.9, 2.6 - (m - 52) * 0.06);
  const a = ksString(sr, f, len, t60, 0.12, 12345 + m), b = ksString(sr, f * 2 ** (4 / 1200), len, t60 * 0.9, 0.14, 777 + m);
  const buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0);
  let pk = 0;
  for (let i = 0; i < len; i++) { d[i] = a[i] + 0.7 * b[i]; pk = Math.max(pk, Math.abs(d[i])); }
  for (let i = 0; i < len; i++) d[i] /= pk || 1;
  RB.set(m, buf);
  return buf;
}
function rubob(m, t, p = 0.5) {
  const c = ac(), s = c.createBufferSource(), hp = c.createBiquadFilter(), body = c.createBiquadFilter(), nas = c.createBiquadFilter(), g = c.createGain();
  s.buffer = rubobBuf(m);
  hp.type = 'highpass'; hp.frequency.value = 110;
  body.type = 'peaking'; body.frequency.value = 240; body.Q.value = 1.4; body.gain.value = 4; // yogʻoch kosa
  nas.type = 'peaking'; nas.frequency.value = 1250; nas.Q.value = 1.8; nas.gain.value = 6; // teri qopqoq
  g.gain.value = p;
  s.connect(hp).connect(body).connect(nas).connect(g).connect(out());
  s.start(t);
  noise(t, 0.03, 'highpass', 3500, 0.7, 0.001, 0.02, p * 0.35); // mediator chertishi
}
// Qoʻshnay: ikki naycha bir vaqtda chalinadi (qamishli, silindrsimon — toq garmonikalar kuchli).
// Naychalar biroz farqli sozlangani uchun ovoz «tebranadi»; boshida qamish balandlikka sirgʻanib chiqadi.
let QW = null;
const qWave = c => {
  if (QW?.c !== c) {
    const n = 28, re = new Float32Array(n), im = new Float32Array(n);
    for (let h = 1; h < n; h++) im[h] = h % 2 ? 1 / h ** 0.75 : 0.22 / h;
    QW = { c, w: c.createPeriodicWave(re, im) };
  }
  return QW.w;
};
function qoshnay(m, t, dur, p = 0.13) {
  const c = ac(), f = mf(m), end = t + dur, g = c.createGain(), hp = c.createBiquadFilter(), nas = c.createBiquadFilter(), lp = c.createBiquadFilter();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p * 1.25, t + 0.035); g.gain.exponentialRampToValueAtTime(p, t + 0.12);
  g.gain.setValueAtTime(p, Math.max(t + 0.13, end - 0.07)); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.09);
  hp.type = 'highpass'; hp.frequency.value = 180;
  nas.type = 'peaking'; nas.frequency.value = 1600; nas.Q.value = 1.6; nas.gain.value = 7;
  lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.7;
  hp.connect(nas).connect(lp).connect(g).connect(out());
  const vib = c.createOscillator(), vg = c.createGain();
  vib.frequency.value = 5.3; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.005, t + 0.35);
  vib.connect(vg);
  [0, 6].forEach((cents, i) => {
    const o = c.createOscillator(), og = c.createGain();
    o.setPeriodicWave(qWave(c)); o.detune.value = cents;
    o.frequency.setValueAtTime(f * 0.96, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    vg.connect(o.frequency); og.gain.value = i ? 0.8 : 1;
    o.connect(og).connect(hp); o.start(t); o.stop(end + 0.12);
  });
  vib.start(t); vib.stop(end + 0.12);
  noise(t, dur + 0.05, 'bandpass', 2600, 1.2, 0.03, dur, p * 0.18); // nafas
}
function hammer(m, t, p = 0.4) { // chang: tor ustiga choʻpcha bilan uriladi
  pluck(m, t, 0.97, p);
  osc(t, 'triangle', mf(m) * 2, 0.002, 0.25, p * 0.25);
  noise(t, 0.05, 'highpass', 5000, 0.7, 0.001, 0.03, p * 0.4);
}
function shiq(t, p = 0.35) { // doira halqachalari
  noise(t, 0.3, 'highpass', 6500, 0.8, 0.002, 0.22, p);
  [5200, 6900, 8300].forEach((f, i) => osc(t + i * 0.008, 'sine', f, 0.001, 0.18, p * 0.12));
}
// ---------- zamonaviy cholgʻular (yozuv yuklanguncha yoki yuklanmasa) ----------
function pianoS(m, t, p = 0.32) { // bolgʻacha torga uriladi: tez soʻnadigan garmonikalar
  const f = mf(m);
  [[1, 1], [2, 0.35], [3, 0.12]].forEach(([k, a]) => osc(t, k === 1 ? 'triangle' : 'sine', f * k, 0.004, 1.4 / k, p * a));
  noise(t, 0.04, 'bandpass', 2500, 1, 0.001, 0.03, p * 0.25);
}
// Sintezator — elektron cholgʻu: uning «haqiqiy» ovozi aynan sintez (ikki arra toʻlqin + filtr bilan ochiladigan tembr)
function synthS(m, t, dur, p = 0.13) {
  const c = ac(), f = mf(m), g = c.createGain(), fl = c.createBiquadFilter(), end = t + dur;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + 0.02); g.gain.exponentialRampToValueAtTime(p * 0.7, t + 0.25);
  g.gain.setValueAtTime(p * 0.7, Math.max(t + 0.26, end - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.25);
  fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(600, t); fl.frequency.exponentialRampToValueAtTime(4200, t + 0.08); fl.frequency.exponentialRampToValueAtTime(1500, t + 0.6);
  fl.connect(g).connect(out());
  [[-7, 'sawtooth'], [7, 'sawtooth'], [-1200, 'square']].forEach(([cents, type], i) => { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = cents; og.gain.value = i < 2 ? 0.5 : 0.3; o.connect(og).connect(fl); o.start(t); o.stop(end + 0.3); });
}
function xylo(m, t, p = 0.45) { // yogʻoch plastinka: asosiy ton + 3-garmonika (plastinka shunday sozlanadi), qisqa
  const f = mf(m);
  osc(t, 'sine', f, 0.002, 0.45, p); osc(t, 'sine', f * 3, 0.001, 0.12, p * 0.3);
  noise(t, 0.03, 'bandpass', f * 2, 2, 0.001, 0.02, p * 0.4);
}
const kitKick = t => { osc(t, 'sine', 120, 0.003, 0.4, 0.95, 40); noise(t, 0.02, 'lowpass', 2000, 1, 0.001, 0.015, 0.3); };
const kitSnare = t => { noise(t, 0.25, 'bandpass', 2200, 0.8, 0.001, 0.18, 0.6); osc(t, 'triangle', 190, 0.002, 0.1, 0.4, 160); };
const kitHat = t => noise(t, 0.08, 'highpass', 8000, 0.7, 0.001, 0.05, 0.35);
const kitTom = t => osc(t, 'sine', 140, 0.003, 0.45, 0.8, 85);
const kitCrash = t => { noise(t, 1.6, 'highpass', 5000, 0.6, 0.002, 1.4, 0.35); noise(t, 0.6, 'bandpass', 3200, 1, 0.002, 0.5, 0.15); };
function jaw(t, sweep = 0.8, p = 0.3) { // changʻovuz: past arra toʻlqin, ogʻiz-rezonator (polosali filtr) siljiydi
  const c = ac(), o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.value = 98; fl.type = 'bandpass'; fl.Q.value = 9;
  fl.frequency.setValueAtTime(700, t); fl.frequency.linearRampToValueAtTime(1800, t + sweep * 0.5); fl.frequency.linearRampToValueAtTime(800, t + sweep);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + sweep + 0.3);
  o.connect(fl).connect(g).connect(out()); o.start(t); o.stop(t + sweep + 0.35);
}
const stoneClick = (t, p = 0.6) => { noise(t, 0.03, 'bandpass', 2600, 3, 0.0005, 0.02, p); osc(t, 'sine', 1900, 0.0005, 0.03, p * 0.3); };
const dum = (t, p = 0.9) => { osc(t, 'sine', 95, 0.004, 0.55, p, 55); noise(t, 0.12, 'lowpass', 300, 1, 0.002, 0.1, p * 0.5); }; // katta nogʻora
const taka = (t, p = 0.6) => { osc(t, 'sine', 210, 0.002, 0.18, p, 150); noise(t, 0.08, 'bandpass', 1800, 1, 0.001, 0.06, p * 0.6); }; // kichik nogʻora

// Har bir cholgʻuning sintez ovozi: note(midi, t, dur) yoki hit(zarb, t)
export const SYNTH = {
  dutor: { note: (m, t) => pluck(m, t, 0.45, 0.55) },
  rubob: { note: (m, t) => rubob(m, t) },
  tanbur: { note: (m, t) => { pluck(m, t, 0.75, 0.42); pluck(m + 12, t + 0.004, 0.75, 0.08); } },
  gijjak: { note: (m, t, d) => bowed(m, t, d) },
  chang: { note: (m, t) => hammer(m, t) },
  nay: { note: (m, t, d) => flute(m, t, d, 0.3) },
  qoshnay: { note: (m, t, d) => qoshnay(m, t, d) },
  surnay: { note: (m, t, d) => reed(m, t, d, 0.22, 1700, 3) },
  karnay: { note: (m, t, d) => brass(m, t, d, 0.3) },
  doira: { hit: { bum: t => bum(t, 0.9), tak: t => tak(t, 0.55), shiq: t => shiq(t) } },
  nogora: { hit: { dum: t => dum(t), tak: t => taka(t) } },
  sato: { note: (m, t, d) => bowed(m, t, d, 0.24) },
  changovuz: { hit: { ding: t => jaw(t, 0.5), vau: t => jaw(t, 1.1, 0.26), tez: t => { for (let i = 0; i < 8; i++) jaw(t + i * 0.16, 0.14, 0.22); } } },
  qayroq: { hit: { tak: t => { stoneClick(t); stoneClick(t + 0.012, 0.3); }, tir: t => { for (let i = 0; i < 9; i++) stoneClick(t + i * 0.045, 0.45 - i * 0.03); } } },
  fortepiano: { note: (m, t) => pianoS(m, t) },
  sintezator: { note: (m, t, d) => synthS(m, t, d) },
  akkordeon: { note: (m, t, d) => reed(m, t, d, 0.16, 1800, 3) },
  gitara: { note: (m, t) => pluck(m, t, 0.55, 0.5) },
  elektrogitara: { note: (m, t) => { pluck(m, t, 0.8, 0.42); pluck(m + 12, t + 0.002, 0.8, 0.1); } },
  arfa: { note: (m, t) => pluck(m, t, 0.35, 0.5) },
  skripka: { note: (m, t, d) => bowed(m, t, d, 0.2) },
  fleyta: { note: (m, t, d) => flute(m, t, d, 0.28) },
  klarnet: { note: (m, t, d) => reed(m, t, d, 0.2, 1100, 2) },
  saksofon: { note: (m, t, d) => reed(m, t, d, 0.22, 1500, 2) },
  truba: { note: (m, t, d) => brass(m, t, d, 0.28) },
  ksilofon: { note: (m, t) => xylo(m, t) },
  baraban: { hit: { kick: kitKick, snare: kitSnare, hat: kitHat, tom: kitTom, crash: kitCrash } },
  // yangi zamonaviy cholgʻular (yozuv yuklanguncha)
  alt: { note: (m, t, d) => bowed(m, t, d, 0.2) },
  violonchel: { note: (m, t, d) => bowed(m, t, d, 0.24) },
  kontrabas: { note: (m, t, d) => bowed(m, t, d, 0.28) },
  basgitara: { note: (m, t) => pluck(m, t, 0.3, 0.6) },
  ukulele: { note: (m, t) => pluck(m, t, 0.6, 0.45) },
  organ: { note: (m, t, d) => { synthS(m, t, d, 0.08); synthS(m + 12, t, d, 0.04); } },
  pikkolo: { note: (m, t, d) => flute(m, t, d, 0.22) },
  goboy: { note: (m, t, d) => reed(m, t, d, 0.2, 1900, 4) },
  fagot: { note: (m, t, d) => reed(m, t, d, 0.24, 700, 2) },
  garmonika: { note: (m, t, d) => reed(m, t, d, 0.16, 2400, 2) },
  valtorna: { note: (m, t, d) => brass(m, t, d, 0.24) },
  trombon: { note: (m, t, d) => brass(m, t, d, 0.28) },
  tuba: { note: (m, t, d) => brass(m, t, d, 0.32) },
  marimba: { note: (m, t) => { osc(t, 'sine', mf(m), 0.003, 0.9, 0.45); osc(t, 'sine', mf(m) * 4, 0.002, 0.15, 0.1); } },
  glokenshpil: { note: (m, t) => [1, 2.76, 5.4].forEach((k, i) => osc(t, 'sine', mf(m) * k, 0.002, 1.4 / (i + 1), 0.3 / (i + 1))) },
  qongiroqlar: { note: (m, t) => [1, 2, 2.76, 4.1].forEach((k, i) => osc(t, 'sine', mf(m) * k, 0.003, 3 / (i + 1), 0.25 / (i + 1))) },
  timpani: { note: (m, t) => { osc(t, 'sine', mf(m), 0.005, 1.6, 0.8, mf(m) * 0.97); noise(t, 0.1, 'lowpass', 500, 1, 0.002, 0.08, 0.4); } },
  uchburchak: { hit: { ding: t => [1, 2.7, 4.5].forEach((k, i) => osc(t, 'sine', 1900 * k, 0.001, 1.4, 0.18 / (i + 1))), jim: t => osc(t, 'sine', 1900, 0.001, 0.12, 0.25), trel: t => { for (let i = 0; i < 10; i++) osc(t + i * 0.07, 'sine', 1900, 0.001, 0.25, 0.12); } } },
  tamburin: { hit: { chak: t => { taka(t, 0.4); shiq(t, 0.3); }, shiq: t => shiq(t), trel: t => { for (let i = 0; i < 8; i++) shiq(t + i * 0.09, 0.25); } } },
  konga: { hit: { past: t => osc(t, 'sine', 180, 0.002, 0.35, 0.8, 160), orta: t => osc(t, 'sine', 240, 0.002, 0.3, 0.7, 220), baland: t => osc(t, 'sine', 320, 0.002, 0.25, 0.7, 300), tap: t => noise(t, 0.05, 'bandpass', 1500, 1, 0.001, 0.04, 0.5) } },
  marakas: { hit: { shiq: t => noise(t, 0.12, 'highpass', 5000, 0.7, 0.01, 0.08, 0.4), chiq: t => noise(t, 0.06, 'highpass', 6000, 0.7, 0.001, 0.04, 0.5), tez: t => { for (let i = 0; i < 6; i++) noise(t + i * 0.1, 0.08, 'highpass', 5000, 0.7, 0.005, 0.05, 0.3); } } },
  kastanyet: { hit: { chak: t => stoneClick(t, 0.6), chik: t => stoneClick(t, 0.45), trel: t => { for (let i = 0; i < 10; i++) stoneClick(t + i * 0.06, 0.4); } } },
  gong: { hit: { gong: t => [1, 1.48, 2.1, 2.9].forEach((k, i) => osc(t, 'sine', 98 * k, 0.02, 5 / (i + 1), 0.35 / (i + 1))), yengil: t => [1, 1.48, 2.1].forEach((k, i) => osc(t, 'sine', 98 * k, 0.02, 2.5 / (i + 1), 0.18 / (i + 1))) } }
};

// ---------- yozib olingan ovozlar ----------
const BANK = {}; // { cholgʻu: { notes: [[midi, AudioBuffer]], hits: { bum: AudioBuffer } } }
let MAN = null, BASE = '/';
const loading = {};
/** samples.json ni yuklash (bir marta). Yoʻq boʻlsa — faqat sintez. */
export async function loadSampleList(base = '/') {
  BASE = base;
  if (MAN) return MAN;
  try { const r = await fetch(base + 'samples/samples.json', { cache: 'no-cache' }); MAN = r.ok ? await r.json() : {}; } catch { MAN = {}; }
  return MAN;
}
export const hasSamples = id => !!(MAN && MAN[id]);
/** Cholgʻu ovozlarini yuklab, dekodlash (cholgʻu ochilganda) */
export function loadInstrument(id) {
  if (!MAN?.[id]) return Promise.resolve(false);
  if (loading[id]) return loading[id];
  const m = MAN[id], c = ac(), q = m.v ? '?v=' + encodeURIComponent(m.v) : '';
  const get = async f => c.decodeAudioData(await (await fetch(`${BASE}samples/${id}/${f}${q}`)).arrayBuffer());
  loading[id] = (async () => {
    const b = { notes: [], hits: {} };
    await Promise.all([
      ...Object.entries(m.notes || {}).map(async ([name, f]) => { try { b.notes.push([noteMidi(name), await get(f), Number(m.loops?.[name]) || null]); } catch { /* bu fayl oʻqilmadi */ } }),
      ...Object.entries(m.hits || {}).map(async ([name, f]) => { try { b.hits[name] = await get(f); } catch { /* */ } })
    ]);
    b.notes.sort((x, y) => x[0] - y[0]);
    BANK[id] = b;
    return b.notes.length > 0 || Object.keys(b.hits).length > 0;
  })();
  return loading[id];
}
/** Yuklangan yozuvlar (DJ treklari va sekvenserlar uchun): { notes: [[midi, AudioBuffer, loopStart]], hits } yoki null */
export const sampleBank = id => BANK[id] || null;
/* ---------- haqiqiy ijrodan parcha (demo.mp3) ---------- */
// <audio> emas, Web Audio: service worker orqali Range soʻrovlarisiz ishlaydi (Safari uchun muhim).
const DEMO_BUF = {};
let DEMO = null, DEMO_GEN = 0;
/** Parcha maʼlumoti: { f, cap } yoki null */
export const demoInfo = id => (MAN?.[id]?.demo?.f ? MAN[id].demo : null);
/** Parchani chalish; tugaganda onEnd() chaqiriladi. true — boshlandi. */
export async function playDemo(id, onEnd) {
  stopDemo();
  const gen = DEMO_GEN, d = demoInfo(id); if (!d) return false;
  const c = ac(), q = MAN[id].v ? '?v=' + encodeURIComponent(MAN[id].v) : '';
  if (c.state === 'suspended') { try { await c.resume(); } catch { /* */ } }
  DEMO_BUF[id] ||= fetch(`${BASE}samples/${id}/${d.f}${q}`).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(b => c.decodeAudioData(b));
  let buf;
  try { buf = await DEMO_BUF[id]; } catch (e) { delete DEMO_BUF[id]; throw e; }
  if (gen !== DEMO_GEN) return false; // yuklanayotganda toʻxtatildi yoki sahifa almashdi
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = buf; g.gain.value = 0.9; s.connect(g).connect(out());
  const me = { s, onEnd };
  s.onended = () => { if (DEMO === me) { DEMO = null; onEnd?.(); } };
  DEMO = me; s.start();
  return true;
}
export const demoPlaying = () => !!DEMO;
/** Yozuvlar muallifi (credit.txt) yoki '' */
export const sampleCredit = id => (typeof MAN?.[id]?.credit === 'string' ? MAN[id].credit : '');
export function stopDemo() {
  const d = DEMO; DEMO = null; DEMO_GEN++;
  if (d) { try { d.s.stop(); } catch { /* */ } }
}

function playBuf(buf, t, rate = 1, p = 0.9, dur = null, loopStart = null) {
  const c = ac(), s = c.createBufferSource(), g = c.createGain();
  s.buffer = buf; s.playbackRate.value = rate; g.gain.value = p;
  // uzun nota: yozuvning barqaror qismi choksiz takrorlanadi (fayl shunga moslab tayyorlangan)
  if (dur != null && loopStart != null && loopStart < buf.duration - 0.1) { s.loop = true; s.loopStart = loopStart; s.loopEnd = buf.duration; }
  s.connect(g).connect(out()); s.start(t);
  if (dur != null) { g.gain.setValueAtTime(p, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25); s.stop(t + dur + 0.3); }
  // toʻxtatish (masalan, karnayda yangi nota bosilganda oldingisi tez soʻnadi)
  return () => {
    const n = c.currentTime; if (n < t) { try { s.stop(); } catch { /* */ } return; }
    try { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0002), n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.12); s.stop(n + 0.15); } catch { /* allaqachon toʻxtagan */ }
  };
}
/** Eng yaqin yozib olingan nota (tezlik oʻzgarishi ±max yarim tondan oshmasin; odatda ±6) */
export function nearest(notes, m, max = 6) {
  let best = null;
  for (const n of notes) if (!best || Math.abs(n[0] - m) < Math.abs(best[0] - m)) best = n;
  return best && Math.abs(best[0] - m) <= max ? best : null;
}
// yozuvning barqaror qismi takrorlanadigan (nota choʻziladigan) cholgʻular
const SUSTAIN = new Set(['gijjak', 'nay', 'qoshnay', 'surnay', 'karnay', 'skripka', 'fleyta', 'klarnet', 'saksofon', 'truba', 'akkordeon',
  'alt', 'violonchel', 'kontrabas', 'organ', 'pikkolo', 'goboy', 'fagot', 'garmonika', 'valtorna', 'trombon', 'tuba']);

/** Nota chalish: id — cholgʻu, m — MIDI, dur — soniya (puflama va kamonli cholgʻularda).
 *  wide — toʻliq diapazon: yozuvi yoʻq chekka notalar eng yaqin yozuvdan (balandligi oʻzgartirib) chalinadi. */
export function playNote(id, m, dur = 0.5, t = ac().currentTime + 0.01, wide = false) {
  emitNote({ id, m, dur, t });
  const b = BANK[id], n = b && (nearest(b.notes, m) || (wide || !SYNTH[id]?.note ? nearest(b.notes, m, 30) : null));
  if (n) return playBuf(n[1], t, 2 ** ((m - n[0]) / 12), 0.9, SUSTAIN.has(id) ? dur : null, n[2]);
  SYNTH[id]?.note?.(m, t, dur);
}
// Qoʻngʻiroqcha (samples/qongiroq: glockenspiel notalari). Diapazondan past/baland notalar oktavaga suriladi.
export const BELL_ID = 'qongiroq';
setBells((m, t, p) => {
  const b = BANK[BELL_ID]; if (!b?.notes.length) return false;
  const lo = b.notes[0][0] - 6, hi = b.notes[b.notes.length - 1][0] + 6;
  while (m < lo) m += 12;
  while (m > hi) m -= 12;
  const n = nearest(b.notes, m); if (!n) return false;
  playBuf(n[1], t, 2 ** ((m - n[0]) / 12), Math.min(1, p * 2.4));
  return true;
});
/** Zarb (doira: bum / tak / shiq, nogʻora: dum / tak) */
// alohida yozuvi yoʻq tez-tez zarb: bitta zarb yozuvi ketma-ket chalinadi (uchburchak «trel» — burchak ichida tez urish)
const ROLL = { uchburchak: { trel: ['jim', 12, 0.065] } };
export function playHit(id, k, t = ac().currentTime + 0.01) {
  emitNote({ id, k, t });
  const buf = BANK[id]?.hits?.[k];
  if (buf) return playBuf(buf, t);
  const r = ROLL[id]?.[k], rb = r && BANK[id]?.hits?.[r[0]];
  if (rb) { for (let i = 0; i < r[1]; i++) playBuf(rb, t + i * r[2], 1, 0.75 * (1 - i / (r[1] + 4))); return; }
  SYNTH[id]?.hit?.[k]?.(t);
}
