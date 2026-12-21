// Har bir cholgʻu uchun 3 ta namuna kuy (yoki ritm) — cholgʻuning oʻz ovozi bilan chalinadi.
// Kuy: [pogʻona, davomiylik (chorak)]; pogʻona — Do-majorda (0 — Do, 7 — Do², manfiy — pastki oktava), null — pauza.
// Ritm: [zarb(lar), davomiylik]; zarb — cholgʻu zarblari roʻyxatidagi tartib raqami (0, 1, 2…) yoki zarb nomi, massiv — bir vaqtda.
// Kalitli cholgʻu (karnay, litavra): [klavish tartibi, davomiylik].
import { INST, isMelodic } from './instruments.js';

const R = (pat, n) => Array.from({ length: n }, () => pat).flat();

export const TUNES = {
  // jahon bolalar va mumtoz kuylari (mualliflik huquqi muddati tugagan, ommaviy mulk)
  yulduzcha: { n: 'Yulduzcha', d: 'Fransuz xalq kuyi («Twinkle, twinkle, little star»)', bpm: 104,
    notes: [[0, 1], [0, 1], [4, 1], [4, 1], [5, 1], [5, 1], [4, 2], [3, 1], [3, 1], [2, 1], [2, 1], [1, 1], [1, 1], [0, 2],
      [4, 1], [4, 1], [3, 1], [3, 1], [2, 1], [2, 1], [1, 2], [4, 1], [4, 1], [3, 1], [3, 1], [2, 1], [2, 1], [1, 2],
      [0, 1], [0, 1], [4, 1], [4, 1], [5, 1], [5, 1], [4, 2], [3, 1], [3, 1], [2, 1], [2, 1], [1, 1], [1, 1], [0, 2]] },
  shodlik: { n: 'Shodlik qoʻshigʻi', d: 'L. van Betxoven, 9-simfoniyadan', bpm: 112,
    notes: [[2, 1], [2, 1], [3, 1], [4, 1], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1], [0, 1], [1, 1], [2, 1], [2, 1.5], [1, 0.5], [1, 2],
      [2, 1], [2, 1], [3, 1], [4, 1], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1], [0, 1], [1, 1], [2, 1], [1, 1.5], [0, 0.5], [0, 2]] },
  qozichoq: { n: 'Qoʻzichoq', d: 'Amerika xalq qoʻshigʻi («Mary had a little lamb»)', bpm: 116,
    notes: [[2, 1], [1, 1], [0, 1], [1, 1], [2, 1], [2, 1], [2, 2], [1, 1], [1, 1], [1, 2], [2, 1], [4, 1], [4, 2],
      [2, 1], [1, 1], [0, 1], [1, 1], [2, 1], [2, 1], [2, 1], [2, 1], [1, 1], [1, 1], [2, 1], [1, 1], [0, 4]] },
  aka: { n: 'Uxlayapsanmi, aka?', d: 'Fransuz xalq qoʻshigʻi («Frère Jacques»)', bpm: 112,
    notes: [[0, 1], [1, 1], [2, 1], [0, 1], [0, 1], [1, 1], [2, 1], [0, 1], [2, 1], [3, 1], [4, 2], [2, 1], [3, 1], [4, 2],
      [4, 0.5], [5, 0.5], [4, 0.5], [3, 0.5], [2, 1], [0, 1], [4, 0.5], [5, 0.5], [4, 0.5], [3, 0.5], [2, 1], [0, 1], [0, 1], [-3, 1], [0, 2], [0, 1], [-3, 1], [0, 2]] },
  // oʻzbekona namuna kuylar (ushbu ilova uchun yozilgan)
  bahor: { n: 'Bahor raqsi', d: 'Oʻzbekona raqs kuyi (namuna)', bpm: 132,
    notes: [[4, 0.5], [5, 0.5], [4, 0.5], [3, 0.5], [2, 1], [2, 0.5], [3, 0.5], [4, 1], [4, 1], [5, 0.5], [6, 0.5], [7, 0.5], [6, 0.5], [5, 1], [4, 1],
      [3, 0.5], [4, 0.5], [3, 0.5], [2, 0.5], [1, 1], [1, 0.5], [2, 0.5], [3, 1], [2, 0.5], [1, 0.5], [0, 2],
      [4, 0.5], [5, 0.5], [4, 0.5], [3, 0.5], [2, 1], [2, 0.5], [3, 0.5], [4, 1], [7, 1], [6, 0.5], [5, 0.5], [4, 0.5], [3, 0.5], [2, 1], [1, 1], [0, 2]] },
  karvon: { n: 'Karvon', d: 'Oʻzbekona sokin kuy (namuna)', bpm: 80,
    notes: [[0, 1], [1, 0.5], [2, 0.5], [3, 1.5], [2, 0.5], [1, 1], [2, 1], [0, 2], [4, 1], [3, 0.5], [2, 0.5], [3, 1], [4, 1], [5, 1.5], [4, 0.5], [3, 1], [2, 1],
      [1, 2], [2, 1], [1, 0.5], [0, 0.5], [1, 1], [-1, 1], [0, 3]] },
  lola: { n: 'Lolaqizgʻaldoq', d: 'Oʻzbekona quvnoq kuy (namuna)', bpm: 120,
    notes: [[0, 0.5], [2, 0.5], [4, 1], [4, 0.5], [5, 0.5], [4, 1], [3, 0.5], [2, 0.5], [3, 1], [1, 2], [1, 0.5], [3, 0.5], [5, 1], [5, 0.5], [6, 0.5], [5, 1], [4, 0.5], [3, 0.5], [2, 1], [0, 2],
      [4, 0.5], [4, 0.5], [5, 0.5], [6, 0.5], [7, 1], [6, 0.5], [5, 0.5], [4, 1], [2, 1], [3, 0.5], [2, 0.5], [1, 1], [0, 2]] },
  // past registrli cholgʻular uchun (bas, tuba, kontrabas, fagot, litavra emas): sodda, qadamli kuylar
  marsh: { n: 'Marsh', d: 'Qadamli bas kuyi (namuna)', bpm: 108,
    notes: [[0, 1], [4, 1], [0, 1], [4, 1], [3, 1], [5, 1], [4, 2], [0, 1], [4, 1], [5, 1], [4, 1], [3, 1], [2, 1], [1, 1], [4, 1],
      [0, 1], [4, 1], [0, 1], [4, 1], [5, 1], [3, 1], [4, 1], [2, 1], [3, 1], [1, 1], [4, 1], [-3, 1], [0, 4]] }
};

// zarbli cholgʻular: ritmlar (h — zarb tartibi; massiv — bir vaqtda)
export const RHYTHMS = {
  usul: { n: 'Usul', d: 'Doira usuli: «bum — tak-tak — bum — tak»', bpm: 112, steps: R([[0, 1], [1, 0.5], [1, 0.5], [0, 1], [1, 1]], 4).concat([[2, 2]]) },
  raqs: { n: 'Raqs', d: 'Tez raqs ritmi', bpm: 128, steps: R([[0, 0.5], [1, 0.5], [1, 0.5], [0, 0.5], [2, 0.5], [1, 0.5], [0, 1]], 4) },
  marsh: { n: 'Marsh', d: 'Qadamli bayram ritmi', bpm: 104, steps: R([[0, 1], [1, 1], [0, 1], [1, 0.5], [1, 0.5]], 3).concat([[0, 0.5], [0, 0.5], [1, 0.5], [1, 0.5], [2, 2]]) },
  // baraban qurilmasi
  rok: { n: 'Rok', d: 'Klassik rok ritmi', bpm: 110, steps: R([[['kick', 'hat'], 0.5], ['hat', 0.5], [['snare', 'hat'], 0.5], ['hat', 0.5], [['kick', 'hat'], 0.5], [['kick', 'hat'], 0.5], [['snare', 'hat'], 0.5], ['hat', 0.5]], 3).concat([['tom', 0.5], ['tom', 0.5], ['snare', 0.5], ['snare', 0.5], [['kick', 'crash'], 2]]) },
  pop: { n: 'Pop', d: 'Raqsbop pop ritmi', bpm: 120, steps: R([[['kick', 'hat'], 0.5], ['hat', 0.5], [['kick', 'snare', 'hat'], 0.5], ['hat', 0.5]], 7).concat([[['kick', 'crash'], 2]]) },
  fank: { n: 'Fank', d: 'Sinkopali fank ritmi', bpm: 100, steps: R([[['kick', 'hat'], 0.25], ['hat', 0.25], ['hat', 0.25], ['kick', 0.25], [['snare', 'hat'], 0.25], ['hat', 0.25], ['kick', 0.25], ['hat', 0.25], ['hat', 0.25], ['hat', 0.25], [['kick', 'hat'], 0.25], ['hat', 0.25], [['snare', 'hat'], 0.25], ['hat', 0.25], ['hat', 0.25], ['snare', 0.25]], 4) }
};
// kalitli cholgʻular (k — klavish tartibi)
const KEYED = {
  karnay: [
    { n: 'Bayram chorlovi', d: 'Toʻy va sayillarni xabar qiluvchi karnay sadosi', bpm: 76, steps: [[0, 2], [1, 1], [2, 3], [1, 1], [2, 1], [1, 2], [0, 3]] },
    { n: 'Tantana', d: 'Tantanali karnay navosi', bpm: 84, steps: [[1, 1], [1, 1], [2, 2], [1, 1], [2, 1], [1, 1], [0, 1], [1, 4]] },
    { n: 'Sayil', d: 'Bayram sayilidagi qisqa sadolar', bpm: 96, steps: [[0, 1], [0, 1], [2, 2], [0, 1], [0, 1], [2, 2], [1, 1], [2, 1], [1, 1], [0, 3]] }
  ],
  timpani: [
    { n: 'Marsh', d: 'Orkestr marshi (Sol–Do)', bpm: 104, steps: R([[0, 1], [1, 1]], 6).concat([[0, 0.5], [0, 0.5], [1, 0.5], [1, 0.5], [4, 2]]) },
    { n: 'Momaqaldiroq', d: 'Litavra «guldurasi» — tez-tez urish', bpm: 120, steps: R([[1, 0.25]], 16).concat(R([[0, 0.25]], 8), [[4, 1], [1, 2]]) },
    { n: 'Fanfara', d: 'Tantanali zarbalar', bpm: 96, steps: [[1, 1], [3, 0.5], [4, 0.5], [1, 1], [null, 1], [1, 0.5], [3, 0.5], [4, 1], [2, 1], [1, 2]] }
  ]
};
const RH = { baraban: ['rok', 'pop', 'fank'] };
const LOW = new Set(['basgitara', 'kontrabas', 'tuba', 'fagot', 'violonchel', 'trombon']);

/** Cholgʻuning 3 ta namuna kuyi: [{ id, n, d, bpm, kind: 'mel'|'hit'|'key', notes|steps }] */
export function tunesFor(id) {
  const x = INST[id]; if (!x) return [];
  if (KEYED[id]) return KEYED[id].map((t, i) => ({ id: 'k' + i, kind: 'key', ...t }));
  if (!isMelodic(id)) return (RH[id] || ['usul', 'raqs', 'marsh']).map(k => ({ id: k, kind: 'hit', ...RHYTHMS[k] }));
  const ids = x.sec === 'milliy' ? ['bahor', 'karvon', 'lola'] : LOW.has(id) ? ['marsh', 'aka', 'shodlik'] : ['yulduzcha', 'shodlik', 'qozichoq'];
  return ids.map(k => ({ id: k, kind: 'mel', ...TUNES[k] }));
}
/** Kuy davomiyligi (soniya) */
export const tuneSec = t => (t.notes || t.steps).reduce((s, n) => s + n[1], 0) * 60 / t.bpm;
