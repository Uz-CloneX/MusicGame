// Milliy cholgʻular ovozi.
// Agar public/samples/<cholgʻu>/ papkasida yozib olingan ovoz boʻlsa (roʻyxati samples.json, scripts/samples.mjs yaratadi),
// oʻsha ishlatiladi: eng yaqin nota olinib, tezligi oʻzgartiriladi. Yoʻq boʻlsa — Web Audio sintezi.
import { ac, out, noise, osc, pluck, flute, brass, bum, tak, mf, setBells } from './audio.js';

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
function hammer(m, t, p = 0.4) { // chang: tor ustiga choʻpcha bilan uriladi
  pluck(m, t, 0.97, p);
  osc(t, 'triangle', mf(m) * 2, 0.002, 0.25, p * 0.25);
  noise(t, 0.05, 'highpass', 5000, 0.7, 0.001, 0.03, p * 0.4);
}
function shiq(t, p = 0.35) { // doira halqachalari
  noise(t, 0.3, 'highpass', 6500, 0.8, 0.002, 0.22, p);
  [5200, 6900, 8300].forEach((f, i) => osc(t + i * 0.008, 'sine', f, 0.001, 0.18, p * 0.12));
}
const dum = (t, p = 0.9) => { osc(t, 'sine', 95, 0.004, 0.55, p, 55); noise(t, 0.12, 'lowpass', 300, 1, 0.002, 0.1, p * 0.5); }; // katta nogʻora
const taka = (t, p = 0.6) => { osc(t, 'sine', 210, 0.002, 0.18, p, 150); noise(t, 0.08, 'bandpass', 1800, 1, 0.001, 0.06, p * 0.6); }; // kichik nogʻora

// Har bir cholgʻuning sintez ovozi: note(midi, t, dur) yoki hit(zarb, t)
export const SYNTH = {
  dutor: { note: (m, t) => pluck(m, t, 0.45, 0.55) },
  rubob: { note: (m, t) => { pluck(m, t, 0.9, 0.42); pluck(m, t + 0.06, 0.9, 0.2); } },
  tanbur: { note: (m, t) => { pluck(m, t, 0.75, 0.42); pluck(m + 12, t + 0.004, 0.75, 0.08); } },
  gijjak: { note: (m, t, d) => bowed(m, t, d) },
  chang: { note: (m, t) => hammer(m, t) },
  nay: { note: (m, t, d) => flute(m, t, d, 0.3) },
  qoshnay: { note: (m, t, d) => reed(m, t, d, 0.16, 1100, 6) },
  surnay: { note: (m, t, d) => reed(m, t, d, 0.22, 1700, 3) },
  karnay: { note: (m, t, d) => brass(m, t, d, 0.3) },
  doira: { hit: { bum: t => bum(t, 0.9), tak: t => tak(t, 0.55), shiq: t => shiq(t) } },
  nogora: { hit: { dum: t => dum(t), tak: t => taka(t) } }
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
/** Eng yaqin yozib olingan nota (tezlik oʻzgarishi ±6 yarim tondan oshmasin) */
export function nearest(notes, m) {
  let best = null;
  for (const n of notes) if (!best || Math.abs(n[0] - m) < Math.abs(best[0] - m)) best = n;
  return best && Math.abs(best[0] - m) <= 6 ? best : null;
}
const SUSTAIN = new Set(['gijjak', 'nay', 'qoshnay', 'surnay', 'karnay']);

/** Nota chalish: id — cholgʻu, m — MIDI, dur — soniya (puflama va kamonli cholgʻularda) */
export function playNote(id, m, dur = 0.5, t = ac().currentTime + 0.01) {
  const b = BANK[id], n = b && nearest(b.notes, m);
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
export function playHit(id, k, t = ac().currentTime + 0.01) {
  const buf = BANK[id]?.hits?.[k];
  if (buf) return playBuf(buf, t);
  SYNTH[id]?.hit?.[k]?.(t);
}
