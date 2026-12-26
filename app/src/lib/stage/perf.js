// Sahna uchun musiqa «quloqlari»:
//   1) nota hodisalari — instsound.js dagi playNote / playHit har bir notani aniq vaqti bilan xabar qiladi (qoʻl aynan shunda uradi);
//   2) AnalyserNode — umumiy ovozdan bas / oʻrta / yuqori chastota quvvati, zarb (onset) va taxminiy temp (raqs kuchi uchun).
import { ac, analyser } from '../audio.js';

const subs = new Set();
let owner = null;
/** e: { id, m | k, t (AudioContext vaqti), dur, owner } */
export const onNote = f => { subs.add(f); return () => subs.delete(f); };
export function emitNote(e) { if (subs.size) { e.owner = owner; subs.forEach(f => f(e)); } }
/** fn ichida chalingan notalar shu qahramonniki deb belgilanadi (qahramon bosilganda yakka chalishi) */
export function asOwner(g, fn) { owner = g; try { return fn(); } finally { owner = null; } }
export const now = () => ac().currentTime;

/* ---------- chastota tahlili ---------- */
const BANDS = { bass: [30, 180], mid: [180, 2000], high: [2000, 9000] };
/** Onset detektori: energiyaning oʻrtachadan keskin sakrashi. Sof funksiya — testda ham ishlaydi. */
export function createOnset({ gap = 0.16, k = 1.45, floor = 0.06 } = {}) {
  let avg = 0, prev = 0, last = -9; const iv = [];
  return {
    push(v, t) {
      const hit = v > floor && v > avg * k && v > prev * 1.08 && t - last > gap;
      avg += (v - avg) * 0.08; prev = v;
      if (hit) { const d = t - last; last = t; if (d > 0.25 && d < 1.6) { iv.push(d); if (iv.length > 8) iv.shift(); } }
      return hit;
    },
    /** median oraliqdan temp (60–180 ga keltiriladi) yoki null */
    bpm() { if (iv.length < 3) return null; const s = [...iv].sort((a, b) => a - b); let b = 60 / s[s.length >> 1]; while (b < 70) b *= 2; while (b > 170) b /= 2; return b; }
  };
}
export function bandLevels(bins, hzPerBin) {
  const o = {};
  for (const [n, [a, b]] of Object.entries(BANDS)) { let s = 0, c = 0; for (let i = Math.max(1, Math.floor(a / hzPerBin)); i <= Math.min(bins.length - 1, Math.ceil(b / hzPerBin)); i++) { s += bins[i]; c++; } o[n] = c ? s / c / 255 : 0; }
  return o;
}
const F = { bass: 0, mid: 0, high: 0, level: 0, beat: false, bpm: 100 };
const on = createOnset(); let bins = null;
/** Har kadrda bir marta chaqiriladi; qiymatlar silliqlangan (tez koʻtariladi, sekin tushadi) */
export function features(dt) {
  const an = analyser(); F.beat = false;
  if (!an) { F.bass = F.mid = F.high = F.level = 0; return F; } // ovoz hali biror marta chalinmagan
  bins ||= new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(bins);
  const b = bandLevels(bins, an.context.sampleRate / an.fftSize);
  for (const n of ['bass', 'mid', 'high']) F[n] += (b[n] - F[n]) * Math.min(1, dt * (b[n] > F[n] ? 22 : 5));
  F.level = Math.min(1, F.bass * 0.8 + F.mid + F.high * 0.7);
  F.beat = on.push(b.bass * 0.7 + b.mid * 0.6, an.context.currentTime);
  const t = on.bpm(); if (t) F.bpm += (t - F.bpm) * 0.05;
  return F;
}
