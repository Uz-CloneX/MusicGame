// MIDI xabarlarini tahlil qilish (DOMsiz, testlanadi): nota, CC, pitch-bend; jog gʻildiragining nisbiy qiymatlari;
// standart joylashuvlar — MPC/GM baraban notalari va Launchpad (programmer rejimi) tugmalari.

/** [status, d1, d2] → { type: 'on'|'off'|'cc'|'pb', ch, n, v (0..1), raw } yoki null */
export function parse(bytes) {
  const [st, d1 = 0, d2 = 0] = bytes || [];
  if (st == null || st < 0x80 || st >= 0xf0) return null; // tizim xabarlari (soat, sysex) — kerak emas
  const kind = st & 0xf0, ch = st & 0x0f;
  if (kind === 0x90) return d2 > 0 ? { type: 'on', ch, n: d1, v: d2 / 127, raw: d2 } : { type: 'off', ch, n: d1, v: 0, raw: 0 };
  if (kind === 0x80) return { type: 'off', ch, n: d1, v: 0, raw: 0 };
  if (kind === 0xb0) return { type: 'cc', ch, n: d1, v: d2 / 127, raw: d2 };
  if (kind === 0xe0) { const x = (d2 << 7) | d1; return { type: 'pb', ch, n: 0, v: x / 16383, raw: x }; }
  return null;
}
/** Bogʻlash kaliti: nota yoqilishi va oʻchishi — bitta kalit (bitta tugma) */
export const keyOf = m => (m.type === 'cc' ? `cc:${m.ch}:${m.n}` : m.type === 'pb' ? `pb:${m.ch}` : `n:${m.ch}:${m.n}`);
/** Tugma bosildimi: nota → on/off; CC tugma → ≥64 bosilgan */
export const isPress = m => (m.type === 'on' ? true : m.type === 'off' ? false : m.raw >= 64);

/** Jog gʻildiragi nisbiy rejimi: kontrollerlar ikki xil yuboradi —
 *  'o64': 64 — harakatsiz, 65.. — oʻngga, ..63 — chapga (Pioneer DDJ va boshqalar);
 *  'tc':  1.. — oʻngga, ..127 — chapga (ikkilik toʻldiruvchi kod). Birinchi qiymatdan aniqlanadi. */
export const jogMode = raw => (raw >= 48 && raw <= 80 ? 'o64' : 'tc');
export function jogDelta(raw, mode) {
  if (mode === 'o64') return raw - 64;
  return raw < 64 ? raw : raw - 128;
}

/** MPC / GM: 36 (C1) dan boshlab 16 ta nota → padlar 1–16 (MPC, Akai MPD/MPK, Arturia, Novation pad kontrollerlari) */
export const mpcPadOf = n => (n >= 36 && n < 52 ? n - 36 : -1);
/** GM baraban notalari → drum-mashina cholgʻusi */
export const GM_808 = { 35: 'BD', 36: 'BD', 37: 'RS', 38: 'SD', 40: 'SD', 39: 'CP', 41: 'LT', 43: 'LT', 45: 'LT', 47: 'HT', 48: 'HT', 50: 'HT', 42: 'CH', 44: 'CH', 46: 'OH', 49: 'CY', 51: 'CY', 57: 'CY', 56: 'CB' };
/** Launchpad (programmer rejimi): nota = qator(pastdan 1..8)·10 + ustun(1..8). Bizda 0-qator — eng tepada. */
export function lpCell(n) {
  const row = Math.floor(n / 10), col = n % 10;
  if (row < 1 || row > 8 || col < 1 || col > 9) return null;
  return { r: 8 - row, c: col - 1, side: col === 9 };
}
export const lpNote = (r, c) => (8 - r) * 10 + c + 1;
/** Launchpad chiroq ranglari (standart palitra): qism ranglariga yaqin */
export const LP_COL = [5, 9, 13, 21, 37, 45, 53, 57];
export const LP_ON = 21, LP_DIM = 1;
