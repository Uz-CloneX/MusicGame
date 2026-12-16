// Nota yozuvi: brauzer (Bastakor, «Oʻrganish») va Edge Function (AI izoh) uchun umumiy.
// notes[i]: null — pauza, 0..7 — nota (Do..Do²), -1 — oldingi notaning davomi (yarim nota). 16 ta qadam = 4 takt.
export const STEPS = 16, BAR = 4;

/** Kuy toʻgʻri tuzilganmi: davom belgisi faqat nota ortidan va takt ichida */
export const validSong = a => Array.isArray(a) && a.length === STEPS && a.every((d, i) => d === null || (Number.isInteger(d) && d >= 0 && d <= 7) || (d === -1 && i % BAR !== 0 && a[i - 1] != null && a[i - 1] >= 0));
/** Chalish uchun: [[pogʻona, boshlanish (chorak), uzunlik (chorak)]] */
export const songEvents = a => a.flatMap((d, i) => (d != null && d >= 0 ? [[d, i, a[i + 1] === -1 ? 2 : 1]] : []));

// Pedagog notani soʻz bilan yozadi: «Do Re Mi - | Fa Sol Lya Si | Do2 - p p».
// «-» — oldingi nota choʻziladi (yarim nota), «p» yoki «_» — pauza, «|» — takt chizigʻi (eʼtiborga olinmaydi).
// Koʻpi bilan 16 qadam; yetmagani pauza bilan toʻldiriladi. bad — tushunilmagan yoki ortiqcha belgilar.
const NAMES = { do: 0, re: 1, mi: 2, fa: 3, sol: 4, so: 4, lya: 5, la: 5, si: 6, ti: 6, do2: 7, 'do²': 7, "do'": 7 };
export function parseNotes(text) {
  const toks = String(text || '').toLowerCase().replace(/[,;|]/g, ' ').split(/\s+/).filter(Boolean);
  const notes = [], bad = [];
  for (const t of toks) {
    const i = notes.length;
    if (i >= STEPS) { bad.push(t); continue; }
    if (t === '-' || t === '—') {
      if (i % BAR !== 0 && notes[i - 1] != null && notes[i - 1] >= 0) notes.push(-1); else bad.push(t);
    } else if (t === 'p' || t === '_' || t === 'pauza') notes.push(null);
    else if (t in NAMES) notes.push(NAMES[t]);
    else bad.push(t);
  }
  while (notes.length < STEPS) notes.push(null);
  return { notes, bad };
}
const NN = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'Lya', 'Si', 'Do2'];
export function notesText(a) {
  return (Array.isArray(a) ? a : []).slice(0, STEPS).map((d, i) => (d === -1 ? '-' : d == null || !NN[d] ? 'p' : NN[d]) + (i % BAR === BAR - 1 && i < STEPS - 1 ? ' |' : '')).join(' ');
}
