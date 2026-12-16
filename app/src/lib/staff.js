// Nota yoʻli (SVG): Bastakor, «Oʻrganish» mavzulari va admin panelidagi nota koʻrinishi uchun umumiy chizgich.
// notes[i]: null — pauza, 0..7 — nota (Do..Do²), -1 — oldingi notaning davomi (yarim nota). 16 ta qadam = 4 takt.
import { degreeName, degreeColor, degreeMidi, playNote } from './instsound.js';
import { INST } from './instruments.js';
import { ac, stopAll } from './audio.js';
import { STEPS, songEvents } from '../../supabase/functions/_shared/notes.js';
export { STEPS, BAR, validSong, songEvents, parseNotes, notesText } from '../../supabase/functions/_shared/notes.js';

/** Kuyni chaladi. onStep(i) har qadamda, oxirida onStep(-1). Qaytaradi: toʻxtatish funksiyasi. */
export function playSong(notes, inst = 'dutor', bpm = 96, onStep = () => {}) {
  stopAll();
  const c = ac(), b = 60 / bpm, t0 = c.currentTime + 0.12, base = INST[inst]?.base >= 72 ? 72 : 60;
  songEvents(notes).forEach(([d, i, l]) => playNote(inst, degreeMidi(d, base), l * b * 0.92, t0 + i * b));
  const tm = [];
  for (let i = 0; i < STEPS; i++) tm.push(setTimeout(() => onStep(i), 120 + i * b * 1000));
  tm.push(setTimeout(() => onStep(-1), 120 + STEPS * b * 1000));
  return () => { tm.forEach(clearTimeout); stopAll(); onStep(-1); };
}
/** Chalinayotgan ustunni belgilaydi (box ichidagi .ccol) */
export function markCol(box, i) { box?.querySelectorAll('.ccol').forEach(r => r.classList.toggle('pl', +r.dataset.col === i)); }
const SW = 820, SX0 = 112, COLW = (SW - SX0 - 24) / 8, Y0 = 150, S = 16;
export const staffY = p => Y0 - (p - 2) * S / 2;
export const yToDeg = y => Math.max(0, Math.min(7, Math.round(2 - (y - Y0) / (S / 2))));
const colX = j => SX0 + COLW * (j + 0.5);
const CLEF = 'M54 178c-10 3-17-6-10-12 6-5 13 3 7 8M51 174L58 62c2-20 18-16 12 6-6 22-40 38-40 64 0 20 20 28 34 20s10-32-8-30c-14 2-14 20-2 22';
function clef(x = 0) { return `<path d="${CLEF}" transform="translate(${x} 0)" fill="none" stroke="#2b1d14" stroke-width="4" stroke-linecap="round"/>`; }
function staffLines(w) { return [0, 1, 2, 3, 4].map(k => `<line x1="14" x2="${w - 14}" y1="${Y0 - k * S}" y2="${Y0 - k * S}" stroke="#2b1d14" stroke-width="1.6"/>`).join(''); }
export function noteSvg(d, x, half, colored = true) {
  const y = staffY(d), col = colored ? degreeColor(d) : '#2b1d14', up = d < 6;
  const ledger = d === 0 ? `<line x1="${x - 17}" x2="${x + 17}" y1="${y}" y2="${y}" stroke="#2b1d14" stroke-width="2"/>` : '';
  const stem = up ? `<line x1="${x + 9.5}" x2="${x + 9.5}" y1="${y - 2}" y2="${y - 54}" stroke="#2b1d14" stroke-width="2.4"/>`
    : `<line x1="${x - 9.5}" x2="${x - 9.5}" y1="${y + 2}" y2="${y + 54}" stroke="#2b1d14" stroke-width="2.4"/>`;
  return `${ledger}${stem}<ellipse cx="${x}" cy="${y}" rx="10.5" ry="7.5" transform="rotate(-20 ${x} ${y})" fill="${half ? '#fff' : col}" stroke="${half ? col : '#2b1d14'}" stroke-width="${half ? 4.5 : 1.2}"/>`;
}
export { clef, staffLines };
const restSvg = x => `<path d="M${x - 3} 104l7 8-7 7 7 8M${x + 4} 127q-10-4-5 8" fill="none" stroke="#9a8a7a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Bitta qator (2 takt). sys: 0 yoki 1. cur/pl — belgilangan va chalinayotgan ustun. */
export function systemSvg(notes, sys, { cur = -1, pl = -1 } = {}) {
  let h = `<svg class="cstaff-svg" viewBox="0 0 ${SW} 214" role="img" aria-label="Nota yoʻli, ${sys * 2 + 1}–${sys * 2 + 2}-taktlar">`;
  for (let j = 0; j < 8; j++) {
    const i = sys * 8 + j;
    h += `<rect class="ccol${i === cur ? ' cur' : ''}${i === pl ? ' pl' : ''}" data-col="${i}" x="${SX0 + COLW * j}" y="56" width="${COLW}" height="158" rx="10"/>`;
  }
  h += staffLines(SW) + clef();
  const bx = SX0 + COLW * 4;
  h += `<line x1="${bx}" x2="${bx}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="2"/>`;
  h += sys === 1 ? `<line x1="${SW - 22}" x2="${SW - 22}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="2"/><line x1="${SW - 15}" x2="${SW - 15}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="6"/>`
    : `<line x1="${SW - 14}" x2="${SW - 14}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="2"/>`;
  h += `<text x="${SX0 + 4}" y="74" class="cbar">${sys * 2 + 1}</text><text x="${bx + 4}" y="74" class="cbar">${sys * 2 + 2}</text>`;
  for (let j = 0; j < 8; j++) {
    const i = sys * 8 + j, d = notes[i], x = colX(j);
    if (d === -1) continue;
    if (d == null) { h += restSvg(x); continue; }
    const half = notes[i + 1] === -1;
    if (half) h += `<rect x="${x - 14}" y="200" width="${COLW + 28}" height="7" rx="3.5" fill="${degreeColor(d)}" opacity=".55"/>`;
    h += noteSvg(d, x, half) + `<text x="${x}" y="194" class="cname" fill="${degreeColor(d)}">${degreeName(d)}</text>`;
  }
  return h + '</svg>';
}
export const staffSvg = (notes, o) => systemSvg(notes, 0, o) + systemSvg(notes, 1, o);
