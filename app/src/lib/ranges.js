// Cholgʻularning haqiqiy (toʻliq) diapazoni va «toʻliq cholgʻu» paneli turi. DOMsiz — testlanadi.
//   keys    — klaviatura (fortepiano 88 klavish, organ, sintezator, akkordeon)
//   frets   — dasta: torlar × pardalar (gitara, dutor…); fretless — pardasiz dasta (skripka, gʻijjak…): katakchalar — barmoq oʻrinlari
//   harp    — har bir tor alohida nota (arfa, chang)
//   bars    — plastinka/quvurlar: ikki qator (ksilofon, marimba…)
//   wind    — puflama: diapazondagi barcha notalar ikki qatorda (oʻtkir/bemol — yuqori qatorda)
// Torlar ochiq notasi (MIDI) — pastdan yuqoriga (eng yoʻgʻon tor birinchi). Haqiqiy sozlash.
export const RANGES = {
  // klavishli
  fortepiano: { lay: 'keys', lo: 21, hi: 108, d: '88 klavish: Lya⁰ dan Do⁸ gacha — 7 oktavadan koʻproq' },
  sintezator: { lay: 'keys', lo: 36, hi: 96, d: '61 klavish (5 oktava)' },
  organ: { lay: 'keys', lo: 36, hi: 96, d: 'Bitta manual: 61 klavish (5 oktava)' },
  akkordeon: { lay: 'keys', lo: 53, hi: 93, d: 'Oʻng qoʻl klaviaturasi: 41 klavish (Fa³ — Lya⁶)' },
  // pardali torli
  gitara: { lay: 'frets', open: [40, 45, 50, 55, 59, 64], frets: 19, d: '6 tor (Mi Lya Re Sol Si Mi), 19 parda' },
  elektrogitara: { lay: 'frets', open: [40, 45, 50, 55, 59, 64], frets: 22, d: '6 tor, 22 parda' },
  basgitara: { lay: 'frets', open: [28, 33, 38, 43], frets: 20, d: '4 tor (Mi Lya Re Sol), 20 parda' },
  ukulele: { lay: 'frets', open: [67, 60, 64, 69], frets: 15, d: '4 tor (Sol Do Mi Lya), 15 parda' },
  dutor: { lay: 'frets', open: [48, 55], frets: 19, d: '2 tor (kvartaga sozlangan), 19 parda' },
  rubob: { lay: 'frets', open: [60, 65, 70], frets: 22, d: '3 ta asosiy tor, 22 parda' },
  tanbur: { lay: 'frets', open: [55, 60, 62], frets: 24, d: '3 tor (kuy asosan bitta torda chalinadi), 24 parda' },
  // pardasiz (kamonli) — katakcha: yarim ton
  sato: { lay: 'fretless', open: [48, 55, 60], frets: 24, d: '3 tor, kamon bilan chalinadi' },
  gijjak: { lay: 'fretless', open: [60, 67, 74], frets: 19, d: '3 tor (kvintaga sozlangan), pardasiz' },
  skripka: { lay: 'fretless', open: [55, 62, 69, 76], frets: 24, d: '4 tor (Sol Re Lya Mi), Sol³ dan Mi⁷ gacha' },
  alt: { lay: 'fretless', open: [48, 55, 62, 69], frets: 22, d: '4 tor (Do Sol Re Lya)' },
  violonchel: { lay: 'fretless', open: [36, 43, 50, 57], frets: 24, d: '4 tor (Do Sol Re Lya)' },
  kontrabas: { lay: 'fretless', open: [28, 33, 38, 43], frets: 19, d: '4 tor (Mi Lya Re Sol) — eng past kamonli cholgʻu' },
  // har tori alohida nota
  arfa: { lay: 'harp', lo: 24, hi: 103, diat: true, d: '47 tor: Do¹ dan Sol⁷ gacha (oʻtkir notalar — pedallar bilan)' },
  chang: { lay: 'harp', lo: 50, hi: 88, d: 'Re³ dan Mi⁶ gacha — har bir nota uchun uchtadan tor' },
  // plastinka / quvur
  ksilofon: { lay: 'bars', lo: 65, hi: 108, d: '3,5 oktava: Fa⁴ — Do⁸' },
  marimba: { lay: 'bars', lo: 45, hi: 96, d: '4,3 oktava: Lya² — Do⁷' },
  glokenshpil: { lay: 'bars', lo: 79, hi: 108, d: '2,5 oktava: Sol⁵ — Do⁸' },
  qongiroqlar: { lay: 'bars', lo: 60, hi: 77, d: '18 quvur: Do⁴ — Fa⁵' },
  timpani: { lay: 'bars', lo: 38, hi: 57, d: '4 ta litavra pedal bilan sozlanadi: Re² — Lya³' },
  // puflama (haqiqiy eshitiladigan notalar)
  fleyta: { lay: 'wind', lo: 60, hi: 96, d: '3 oktava: Do⁴ — Do⁷' },
  pikkolo: { lay: 'wind', lo: 74, hi: 108, d: 'Eng baland cholgʻu: Re⁵ — Do⁸' },
  klarnet: { lay: 'wind', lo: 50, hi: 94, d: 'Re³ — Lya#⁶ (si-bemol klarnet)' },
  goboy: { lay: 'wind', lo: 58, hi: 91, d: 'Si-bemol³ — Sol⁶' },
  fagot: { lay: 'wind', lo: 34, hi: 75, d: 'Si-bemol¹ — Mi-bemol⁵' },
  saksofon: { lay: 'wind', lo: 49, hi: 81, d: 'Alt saksofon: Re-bemol³ — Lya⁵' },
  truba: { lay: 'wind', lo: 52, hi: 82, d: 'Mi³ — Si-bemol⁵' },
  valtorna: { lay: 'wind', lo: 34, hi: 77, d: 'Si-bemol¹ — Fa⁵' },
  trombon: { lay: 'wind', lo: 40, hi: 72, d: 'Mi² — Do⁵' },
  tuba: { lay: 'wind', lo: 26, hi: 58, d: 'Re¹ — Si-bemol³ — eng past puflama cholgʻu' },
  garmonika: { lay: 'wind', lo: 60, hi: 96, d: '10 teshik: puflab va tortib — Do⁴ dan Do⁷ gacha' },
  nay: { lay: 'wind', lo: 62, hi: 91, d: 'Re⁴ — Sol⁶' },
  qoshnay: { lay: 'wind', lo: 65, hi: 84, d: 'Fa⁴ — Do⁶' },
  surnay: { lay: 'wind', lo: 64, hi: 86, d: 'Mi⁴ — Re⁶' }
};

const SOLF = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'Lya', 'Lya#', 'Si'];
const LAT = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const BLACK = [1, 3, 6, 8, 10];
export const isBlack = m => BLACK.includes(((m % 12) + 12) % 12);
export const octOf = m => Math.floor(m / 12) - 1;
/** «Do4», «Fa#3» */
export const noteName = m => SOLF[((m % 12) + 12) % 12] + octOf(m);
/** «C4», «F#3» */
export const latName = m => LAT[((m % 12) + 12) % 12] + octOf(m);

/** Toʻliq diapazon (lo, hi) — barcha turlar uchun */
export function rangeOf(id) {
  const r = RANGES[id]; if (!r) return null;
  if (r.open) return { ...r, lo: Math.min(...r.open), hi: Math.max(...r.open) + r.frets };
  return { ...r };
}
/** Diapazondagi notalar: diatonik arfada faqat oq klavish notalari */
export function notesOf(id) {
  const r = rangeOf(id); if (!r) return [];
  const out = [];
  for (let m = r.lo; m <= r.hi; m++) if (!r.diat || !isBlack(m)) out.push(m);
  return out;
}
/** Dastada nota qayerda chalinadi: [{ s (tor), f (parda) }], eng qulayi birinchi (past parda) */
export function fretPositions(id, m) {
  const r = RANGES[id]; if (!r?.open) return [];
  return r.open.map((o, s) => ({ s, f: m - o })).filter(p => p.f >= 0 && p.f <= r.frets).sort((a, b) => a.f - b.f || b.s - a.s);
}
