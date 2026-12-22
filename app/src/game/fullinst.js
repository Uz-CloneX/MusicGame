// «Toʻliq cholgʻu» paneli: cholgʻuning haqiqiy diapazoni (fortepiano — 88 klavish, gitara — 6 tor × 19 parda va h.k.).
// Bosib chalish, barmoq/sichqonchani surib glissando, choʻziladigan cholgʻularda bosib turilguncha ovoz;
// kompyuter klaviaturasi: A W S E D F T G Y H U J K — bir oktava, Z / X — oktava pastga/yuqoriga.
// Darslar uchun: mark(m) — kerakli notani yoritadi, onNote(fn) — bola qaysi notani chalganini bildiradi.
import { RANGES, rangeOf, notesOf, isBlack, noteName, latName, fretPositions, octOf } from '../lib/ranges.js';
import { INST, isSustained } from '../lib/instruments.js';
import { playNote, loadSampleList, loadInstrument, hasSamples } from '../lib/instsound.js';
import { ac } from '../lib/audio.js';

export const hasFull = id => !!RANGES[id];
const KEYS = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK']; // Do … Do (13 ta)
const esc0 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nb = (m, extra = '', cls = '', label = '') => `<button type="button" tabindex="-1" class="fn ${cls}" data-m="${m}"${extra} aria-label="${label || `${noteName(m)} (${latName(m)})`}">`;

/* ---------------- chizish ---------------- */
function keysHtml(id, r, kind) {
  // oq klavishlar ketma-ket, qora klavishlar ularning orasida (klaviatura, plastinkalar, puflama tugmalari — bir xil tartib)
  const whites = [], blacks = [];
  for (let m = r.lo; m <= r.hi; m++) (isBlack(m) ? blacks : whites).push(m);
  const W = kind === 'keys' ? 26 : kind === 'bars' ? 34 : 34;
  const wi = m => whites.indexOf(m), pos = m => (isBlack(m) ? wi(m - 1) + 1 : wi(m));
  const n = whites.length;
  const wk = whites.map((m, i) => {
    const lab = m % 12 === 0 ? `<i>${noteName(m)}</i>` : kind !== 'keys' ? `<i>${noteName(m).replace(/\d+$/, '')}</i>` : '';
    const h = kind === 'bars' ? ` style="left:${i * W}px;height:${Math.round(100 - (i / Math.max(1, n - 1)) * 38)}%"` : ` style="left:${i * W}px"`;
    return nb(m, h, 'w' + (m === 60 ? ' c4' : '')) + lab + '</button>';
  }).join('');
  const bk = blacks.map(m => nb(m, ` style="left:${pos(m) * W - W * 0.32}px${kind === 'bars' ? `;height:${Math.round(58 - (pos(m) / Math.max(1, n - 1)) * 22)}%` : ''}"`, 'b') + (kind !== 'keys' ? `<i>${noteName(m).replace(/\d+$/, '')}</i>` : '') + '</button>').join('');
  return `<div class="fkeys ${kind} f-${id}" style="--w:${W}px;width:${n * W}px">${wk}${bk}</div>`;
}
function harpHtml(id, r) {
  const ns = notesOf(id), n = ns.length;
  return `<div class="fharp f-${id}" style="width:${n * 22 + 20}px">${ns.map((m, i) => {
    const pc = m % 12, cls = id === 'arfa' ? (pc === 0 ? ' red' : pc === 5 ? ' blue' : '') : isBlack(m) ? ' dark' : '';
    return nb(m, ` style="left:${10 + i * 22}px;height:${Math.round(96 - (i / Math.max(1, n - 1)) * 62)}%"`, 's' + cls) + (pc === 0 ? `<i>${noteName(m)}</i>` : '') + '</button>';
  }).join('')}</div>`;
}
const INLAY = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
function fretHtml(id, r, fretless) {
  const cw = f => Math.round(58 * 2 ** (-f / 26)); // pardalar bir-biriga yaqinlashib boradi — haqiqiy dastadagidek
  const xs = [0]; for (let f = 0; f <= r.frets; f++) xs.push(xs[f] + cw(f));
  const rows = r.open.map((o, s) => ({ o, s })).reverse(); // eng ingichka tor tepada (tabulaturadagidek)
  const strs = rows.map(({ o, s }, k) => `<div class="fstr" style="top:${k * 30}px"><span class="ftrack" style="height:${1 + (r.open.length - 1 - k + 0.5) * 0.6}px"></span>${Array.from({ length: r.frets + 1 }, (_, f) => nb(o + f, ` data-s="${s}" data-f="${f}" style="left:${xs[f]}px;width:${xs[f + 1] - xs[f]}px"`, f ? '' : 'open', `${s + 1}-tor, ${f ? f + '-parda' : 'ochiq'}: ${noteName(o + f)} (${latName(o + f)})`) + `<i>${noteName(o + f)}</i></button>`).join('')}</div>`).join('');
  const frets = fretless ? '' : Array.from({ length: r.frets }, (_, f) => `<span class="fbar" style="left:${xs[f + 1] - 1}px"></span>`).join('');
  const inl = INLAY.filter(f => f <= r.frets).map(f => `<span class="fdot${f % 12 ? '' : ' dbl'}" style="left:${(xs[f] + xs[f + 1]) / 2}px"></span>`).join('');
  const nums = INLAY.filter(f => f <= r.frets).map(f => `<span class="fnum" style="left:${(xs[f] + xs[f + 1]) / 2}px">${f}</span>`).join('');
  return `<div class="ffret${fretless ? ' fless' : ''} f-${id}" style="width:${xs[r.frets + 1]}px;height:${r.open.length * 30}px">${frets}${inl}${strs}<div class="fnums">${nums}</div></div>`;
}
/** Panel HTML (cholgʻu sahifasi va darslar uchun) */
export function fullHtml(id, esc = esc0) {
  const r = rangeOf(id); if (!r) return '';
  const body = r.lay === 'keys' || r.lay === 'bars' || r.lay === 'wind' ? keysHtml(id, r, r.lay) : r.lay === 'harp' ? harpHtml(id, r) : fretHtml(id, r, r.lay === 'fretless');
  const cnt = notesOf(id).length;
  return `<div class="fullinst" data-full="${id}" style="--c:${INST[id]?.color || '#555'}">
    <div class="fhead"><b>${esc(INST[id]?.n || id)}</b> <span class="mut small">${esc(r.d)} · ${cnt} ta nota (${noteName(r.lo)} — ${noteName(r.hi)})</span>
      <span class="foct" aria-live="polite"><button type="button" class="btn ghost sm" data-fo="-1" aria-label="Klaviatura oktavasini pastga">◀ Z</button><output data-foct></output><button type="button" class="btn ghost sm" data-fo="1" aria-label="Klaviatura oktavasini yuqoriga">X ▶</button></span></div>
    <div class="fscroll" tabindex="0" role="group" aria-label="${esc(INST[id]?.n || id)}: toʻliq diapazon. Klaviaturada A W S E D F T G Y H U J K — notalar, Z va X — oktava.">${body}</div>
    <p class="mut small fnote">Bosing yoki barmoqni surib chaling. Kompyuter klaviaturasi: <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> <kbd>F</kbd> <kbd>G</kbd> <kbd>H</kbd> <kbd>J</kbd> <kbd>K</kbd> — oq notalar, <kbd>W</kbd> <kbd>E</kbd> <kbd>T</kbd> <kbd>Y</kbd> <kbd>U</kbd> — diyezlar, <kbd>Z</kbd> / <kbd>X</kbd> — oktava.</p>
  </div>`;
}

/* ---------------- chalish ---------------- */
let CUR = null; // joriy panel (sahifada bittasi faol)
const sus = id => isSustained(id) || id === 'organ' || id === 'sintezator' || id === 'akkordeon';
function start(P, m, el) {
  const c = ac(); if (c.state === 'suspended') c.resume().catch(() => { });
  const st = playNote(P.id, m, sus(P.id) ? 8 : 0.9, c.currentTime + 0.005, true);
  el?.classList.add('on');
  P.listeners.forEach(f => { try { f(m, el); } catch (e) { console.error(e); } });
  return { m, el, st };
}
function stop(h) { if (!h) return; h.el?.classList.remove('on'); if (typeof h.st === 'function' && sus(CUR?.id)) h.st(); }
const noteEl = (P, t) => t?.closest?.('.fn[data-m]') && P.root.contains(t) ? t.closest('.fn[data-m]') : null;

function onDown(e) {
  const P = CUR; if (!P) return;
  const ob = e.target.closest?.('[data-fo]'); if (ob && P.root.contains(ob)) { setOct(P, P.oct + +ob.dataset.fo); return; }
  const el = noteEl(P, e.target); if (!el) return;
  e.preventDefault();
  P.ptr.set(e.pointerId, start(P, +el.dataset.m, el));
  try { el.releasePointerCapture?.(e.pointerId); } catch { /* */ }
}
function onMove(e) {
  const P = CUR; if (!P || !P.ptr.has(e.pointerId)) return;
  const el = noteEl(P, document.elementFromPoint(e.clientX, e.clientY));
  const h = P.ptr.get(e.pointerId);
  if (!el || el === h.el) return;
  stop(h); P.ptr.set(e.pointerId, start(P, +el.dataset.m, el)); // glissando: barmoq ostidagi yangi nota
}
function onUp(e) { const P = CUR; if (!P) return; const h = P.ptr.get(e.pointerId); if (h) { stop(h); P.ptr.delete(e.pointerId); } }
function setOct(P, o) {
  const r = P.r, lo = octOf(r.lo), hi = Math.max(lo, octOf(r.hi) - (r.hi % 12 === 0 ? 1 : 0));
  P.oct = Math.max(lo, Math.min(hi, o));
  const out = P.root.querySelector('[data-foct]'); if (out) out.textContent = `${noteName((P.oct + 1) * 12)} — ${noteName((P.oct + 2) * 12)}`;
  const el = elFor(P, (P.oct + 1) * 12) || elFor(P, Math.max(r.lo, (P.oct + 1) * 12));
  el?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
}
/** Nota elementi (dastada — eng qulay joy yoki berilgan tor/parda) */
function elFor(P, m, pos) {
  if (P.r.open) {
    const p = pos || fretPositions(P.id, m)[0]; if (!p) return null;
    return P.root.querySelector(`.fn[data-s="${p.s}"][data-f="${p.f}"]`);
  }
  return P.root.querySelector(`.fn[data-m="${m}"]`);
}
function onKey(e, down) {
  const P = CUR; if (!P || !P.root.isConnected || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '')) return;
  if (e.target.closest?.('[role="slider"], .djdev')) return;
  if (down && (e.code === 'KeyZ' || e.code === 'KeyX')) { if (!e.repeat) setOct(P, P.oct + (e.code === 'KeyZ' ? -1 : 1)); e.preventDefault(); return; }
  const i = KEYS.indexOf(e.code); if (i < 0) return;
  e.preventDefault();
  const m = (P.oct + 1) * 12 + i;
  if (down) {
    if (e.repeat || P.kh.has(e.code)) return;
    if (m < P.r.lo || m > P.r.hi || (P.r.diat && isBlack(m))) return;
    P.kh.set(e.code, start(P, m, elFor(P, m)));
  } else { stop(P.kh.get(e.code)); P.kh.delete(e.code); }
}
let inited = false;
function init() {
  if (inited) return; inited = true;
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerup', onUp); document.addEventListener('pointercancel', onUp);
  document.addEventListener('keydown', e => onKey(e, true)); document.addEventListener('keyup', e => onKey(e, false));
  addEventListener('blur', () => { if (CUR) { CUR.kh.forEach(stop); CUR.kh.clear(); CUR.ptr.forEach(stop); CUR.ptr.clear(); } });
}

/** Panelni jonlantirish. Qaytaradi: { mark(m, cls, pos), clear(cls), onNote(fn), play(m, dur, t), destroy() } */
export function mountFull(host, id) {
  init();
  const root = host.querySelector(`[data-full="${id}"]`); if (!root) return null;
  const r = rangeOf(id);
  const P = { id, r, root, oct: 4, ptr: new Map(), kh: new Map(), listeners: [] };
  if (CUR && CUR !== P) { CUR.kh.forEach(stop); CUR.ptr.forEach(stop); }
  CUR = P;
  // boshlangʻich oktava: «A» tugmasidagi Do diapazon ichida boʻlsin (ksilofon, timpani kabi tor diapazonlarda ham)
  const cLo = Math.ceil(r.lo / 12) - 1, cHi = Math.floor(r.hi / 12) - 1;
  setOct(P, cLo <= cHi ? Math.max(cLo, Math.min(4, cHi)) : octOf(r.lo));
  // boshida oʻrta Do (yoki diapazon oʻrtasi) koʻrinib tursin
  const mid = r.lo <= 60 && r.hi >= 60 ? 60 : Math.round((r.lo + r.hi) / 2);
  requestAnimationFrame(() => { const sc = root.querySelector('.fscroll'), el = elFor(P, mid) || elFor(P, mid + 1); if (sc && el) sc.scrollLeft = Math.max(0, el.offsetLeft - sc.clientWidth / 2); });
  loadSampleList(import.meta.env?.BASE_URL || '/').then(() => hasSamples(id) && loadInstrument(id));
  return {
    el: root,
    mark(m, cls = 'want', pos) { const el = elFor(P, m, pos); if (el) { el.classList.add(cls); const sc = root.querySelector('.fscroll'), b = el.getBoundingClientRect(), sb = sc.getBoundingClientRect(); if (b.left < sb.left + 20 || b.right > sb.right - 20) sc.scrollTo({ left: sc.scrollLeft + (b.left - sb.left) - sb.width / 2 + b.width / 2, behavior: 'smooth' }); } return el; },
    clear(cls = 'want') { root.querySelectorAll('.' + cls).forEach(x => x.classList.remove(cls)); },
    onNote(fn) { P.listeners.push(fn); return () => { P.listeners = P.listeners.filter(f => f !== fn); }; },
    /** Darsda namunani chalish (notani ham yoritadi) */
    play(m, dur = 0.5, t = ac().currentTime + 0.02) {
      const st = playNote(id, m, dur, t, true), el = elFor(P, m), ms = Math.max(0, (t - ac().currentTime) * 1000);
      if (el) setTimeout(() => { el.classList.add('hint'); setTimeout(() => el.classList.remove('hint'), Math.max(150, dur * 900)); }, ms);
      return st;
    },
    destroy() { P.kh.forEach(stop); P.ptr.forEach(stop); P.listeners = []; if (CUR === P) CUR = null; }
  };
}
