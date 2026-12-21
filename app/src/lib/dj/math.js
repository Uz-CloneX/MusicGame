// DJ hisob-kitoblari (DOM va Web Audio'siz — testlanadi). Pozitsiyalar — soniyalarda (trek vaqti).

/** Bir zarb davomiyligi (s) */
export const spb = bpm => 60 / bpm;
/** t vaqtdagi zarb raqami (kasr): beat0 — birinchi zarb vaqti */
export const beatAt = (t, bpm, beat0 = 0) => (t - beat0) / spb(bpm);
/** Eng yaqin zarbga tortish (kvantlash) */
export const quantize = (t, bpm, beat0 = 0, grid = 1) => beat0 + Math.round(beatAt(t, bpm, beat0) / grid) * grid * spb(bpm);
/** Oldingi zarbga (pastga) tortish */
export const quantizeDown = (t, bpm, beat0 = 0, grid = 1) => beat0 + Math.floor(beatAt(t, bpm, beat0) / grid + 1e-6) * grid * spb(bpm);
/** Haqiqiy BPM: trek BPM × tempo (1 = 100%) */
export const liveBpm = (bpm, tempo) => bpm * tempo;
/** SYNC: shu dekaning tempo koeffitsiyenti, boshqa dekaning haqiqiy BPM'iga tenglashtirish (yarim/qoʻsh tempo ham hisobga olinadi) */
export function syncTempo(myBpm, masterLiveBpm) {
  let target = masterLiveBpm;
  while (target / myBpm > 1.5) target /= 2;
  while (target / myBpm < 0.67) target *= 2;
  return target / myBpm;
}
/** Zarb fazasi 0..1 (taktdagi oʻrin) */
export const phase = (t, bpm, beat0 = 0) => { const b = beatAt(t, bpm, beat0); return b - Math.floor(b); };
/** Fazani tenglashtirish uchun pozitsiyaga qoʻshiladigan siljish (s): -0.5..0.5 zarb oraligʻida eng qisqasi */
export function phaseShift(myT, myBpm, myBeat0, masterT, masterBpm, masterBeat0) {
  let d = phase(masterT, masterBpm, masterBeat0) - phase(myT, myBpm, myBeat0);
  if (d > 0.5) d -= 1; else if (d < -0.5) d += 1;
  return d * spb(myBpm);
}
/** Krossfeyder (x: 0 — faqat A, 1 — faqat B). curve: 'smooth' — doimiy quvvat, 'sharp' — scratch uchun keskin */
export function xfade(x, curve = 'smooth') {
  x = Math.max(0, Math.min(1, x));
  if (curve === 'sharp') { const e = 0.06; return [x >= 1 - e ? Math.max(0, (1 - x) / e) : 1, x <= e ? Math.max(0, x / e) : 1]; }
  return [Math.cos(x * Math.PI / 2), Math.sin(x * Math.PI / 2)];
}
/** Kanal feyderi (0..1) → kuchaytirish: tovush balandligi sezgisiga mos egri */
export const faderGain = v => (v <= 0 ? 0 : v ** 2.2);
/** EQ tutqichi (-1..1) → dB: markaz 0 dB, oʻngda +6 dB, chapda −26 dB, eng chapda — toʻliq oʻchirish (kill) */
export const eqDb = v => (v <= -0.98 ? -60 : v < 0 ? v * 26 : v * 6);
/** Bitta tutqichli filtr (-1..1): chapga — past oʻtkazuvchi (LPF), oʻngga — yuqori oʻtkazuvchi (HPF); markaz — oʻchiq */
export function filterHz(v) {
  if (Math.abs(v) < 0.04) return { lp: 20000, hp: 20 };
  const a = (Math.abs(v) - 0.04) / 0.96;
  return v < 0 ? { lp: 20000 * (100 / 20000) ** a, hp: 20 } : { lp: 20000, hp: 20 * (9000 / 20) ** a };
}
/** Trim (-1..1) → dB (−12..+12) */
export const trimDb = v => v * 12;
export const dbToGain = db => (db <= -59 ? 0 : 10 ** (db / 20));
/** Vaqt koʻrinishi: 83.4 → «1:23.4» */
export function fmtTime(s) {
  s = Math.max(0, s);
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
}
/** Avto-halqa oʻlchamlari (zarb) va koʻrinishi */
export const LOOP_SIZES = [1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4, 8, 16, 32];
export const loopLabel = b => (b < 1 ? `1/${Math.round(1 / b)}` : String(b));
/** Halqani ikki marta qisqartirish / uzaytirish (cheklangan) */
export const halve = b => Math.max(LOOP_SIZES[0], b / 2);
export const double = b => Math.min(LOOP_SIZES[LOOP_SIZES.length - 1], b * 2);
/** Tempo diapazoni (±%) va fader qiymati (-1..1, pastga — tezroq, haqiqiy pultdagidek) → koeffitsiyent */
export const TEMPO_RANGES = [6, 10, 16, 50];
export const tempoFromFader = (v, range) => 1 - v * range / 100;
export const faderFromTempo = (tempo, range) => (1 - tempo) * 100 / range;
/** Musiqiy kalit (Camelot) — trek tonalligidan */
const CAMELOT = { C: '8B', G: '9B', D: '10B', A: '11B', E: '12B', B: '1B', 'F#': '2B', Db: '3B', Ab: '4B', Eb: '5B', Bb: '6B', F: '7B', Am: '8A', Em: '9A', Bm: '10A', 'F#m': '11A', 'C#m': '12A', 'G#m': '1A', 'D#m': '2A', Bbm: '3A', Fm: '4A', Cm: '5A', Gm: '6A', Dm: '7A' };
export const camelot = key => CAMELOT[key] || '';
/** Ikki kalit mos keladimi (bir xil, qoʻshni raqam yoki A↔B) */
export function harmonic(k1, k2) {
  const a = camelot(k1), b = camelot(k2); if (!a || !b) return false;
  const na = parseInt(a, 10), nb = parseInt(b, 10), la = a.slice(-1), lb = b.slice(-1);
  if (na === nb) return true;
  return la === lb && (Math.abs(na - nb) === 1 || Math.abs(na - nb) === 11);
}
/** Qadamli sekvenser: s qadam vaqti (s), swing (0..0.5) juft boʻlmagan qadamlarni kechiktiradi */
export const stepTime = (s, bpm, steps = 4, swing = 0) => s * spb(bpm) / steps + (s % 2 ? swing * spb(bpm) / steps : 0);
/** Keyingi takt boshlanishi (launchpad kvantlash): t — transport vaqti, barSec — takt davomiyligi */
export const nextBar = (t, barSec, t0 = 0) => t0 + Math.ceil((t - t0) / barSec - 1e-6) * barSec;
