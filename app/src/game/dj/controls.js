// DJ boshqaruv elementlari: aylanma tutqich (knob), feyder, tugma (bosib turiladigan ham), jog gʻildiragi.
// Hammasi sichqoncha/barmoq va klaviatura bilan ishlaydi (role="slider", strelkalar, Home/End; ikki marta bosish — boshlangʻich qiymat).
const CTL = new Map(); // kalit → { min, max, def, step, v, set, fmt }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function defCtl(key, o) { const c = { min: -1, max: 1, def: 0, step: 0.05, fmt: v => v.toFixed(2), ...o }; c.v = c.v ?? c.def; CTL.set(key, c); return c; }
export const ctl = key => CTL.get(key);
export const ctlVal = key => CTL.get(key)?.v;
export function clearCtl() { CTL.clear(); }
const norm = (c, v) => (v - c.min) / (c.max - c.min);
/** Qiymatni oʻrnatish: chizma, aria va ovoz yangilanadi */
export function setCtl(key, v, fire = true, snap = false) {
  const c = CTL.get(key); if (!c) return;
  v = Math.max(c.min, Math.min(c.max, v));
  if (snap && c.snap != null && Math.abs(v - c.snap) < (c.max - c.min) * 0.02) v = c.snap; // sudrashda markaziy «tutilish» (detent)
  c.v = v;
  document.querySelectorAll(`[data-c="${key}"]`).forEach(el => { el.style.setProperty('--v', norm(c, v).toFixed(4)); el.setAttribute('aria-valuenow', v.toFixed(3)); el.setAttribute('aria-valuetext', c.fmt(v)); });
  if (fire) c.set?.(v);
}
export function knob(key, label, aria, cls = '') {
  const c = CTL.get(key);
  return `<div class="djk ${cls}"><div class="knob" data-c="${key}" role="slider" tabindex="0" aria-label="${esc(aria)}" aria-valuemin="${c.min}" aria-valuemax="${c.max}" aria-valuenow="${c.v}" aria-valuetext="${esc(c.fmt(c.v))}" style="--v:${norm(c, c.v)}"><i></i></div><small>${label}</small></div>`;
}
export function fader(key, label, aria, dir = 'v', cls = '') {
  const c = CTL.get(key);
  return `<div class="djf ${dir} ${cls}"><div class="fdr ${dir}" data-c="${key}" role="slider" tabindex="0" aria-orientation="${dir === 'v' ? 'vertical' : 'horizontal'}" aria-label="${esc(aria)}" aria-valuemin="${c.min}" aria-valuemax="${c.max}" aria-valuenow="${c.v}" aria-valuetext="${esc(c.fmt(c.v))}" style="--v:${norm(c, c.v)}"><span class="slot"></span><span class="cap"></span></div>${label ? `<small>${label}</small>` : ''}</div>`;
}
/** Tugma: act — amal nomi, d — deka/qism, hold — bosib turiladigan (CUE, ROLL, SHIFT…) */
export const btn = (act, d, label, cls = '', hold = false, aria = '') => `<button class="djb ${cls}" data-dj="${act}" data-d="${d ?? ''}"${hold ? ' data-hold="1"' : ''}${aria ? ` aria-label="${esc(aria)}"` : ''}>${label}</button>`;
/** Tugmani yoritish (holat) */
export function lit(sel, on, cls = 'lit') { document.querySelectorAll(sel).forEach(el => { el.classList.toggle(cls, !!on); if (el.tagName === 'BUTTON' && el.dataset.toggle != null) el.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }

/* ---------------- koʻrsatkich hodisalari ---------------- */
let H = null; // { down(act, d, el, e), up(act, d, el), jog: { down, move, up } }
let drag = null;
function onDown(e) {
  const root = e.target.closest?.('.djdev'); if (!root || !H) return;
  const c = e.target.closest('[data-c]');
  if (c) {
    e.preventDefault(); c.focus?.({ preventScroll: true });
    const k = c.dataset.c, o = CTL.get(k); if (!o) return;
    drag = { k, el: c, y: e.clientY, x: e.clientX, v: o.v, knob: c.classList.contains('knob'), id: e.pointerId };
    try { c.setPointerCapture(e.pointerId); } catch { /* */ }
    if (!drag.knob) faderTo(e);
    return;
  }
  const j = e.target.closest('[data-jog]');
  if (j) { e.preventDefault(); drag = { jog: j, id: e.pointerId }; try { j.setPointerCapture(e.pointerId); } catch { /* */ } H.jog?.down(j, e); return; }
  const b = e.target.closest('[data-dj]');
  if (b && !b.disabled) {
    e.preventDefault();
    if (b.dataset.hold) { drag = { hold: b, id: e.pointerId }; try { b.setPointerCapture(e.pointerId); } catch { /* */ } b.classList.add('down'); }
    H.down(b.dataset.dj, b.dataset.d, b, e);
  }
}
function faderTo(e) {
  const o = CTL.get(drag.k), r = drag.el.getBoundingClientRect(), v = drag.el.classList.contains('v');
  const f = v ? 1 - (e.clientY - r.top - 12) / Math.max(1, r.height - 24) : (e.clientX - r.left - 12) / Math.max(1, r.width - 24);
  setCtl(drag.k, o.min + Math.max(0, Math.min(1, f)) * (o.max - o.min), true, true);
}
function onMove(e) {
  if (!drag || (drag.id != null && e.pointerId !== drag.id)) return;
  if (drag.jog) { H.jog?.move(drag.jog, e); return; }
  if (drag.hold) return;
  e.preventDefault();
  if (drag.knob) { const o = CTL.get(drag.k); setCtl(drag.k, drag.v + ((drag.y - e.clientY) + (e.clientX - drag.x) * 0.5) / 170 * (o.max - o.min), true, true); }
  else faderTo(e);
}
function onUp(e) {
  if (!drag || (drag.id != null && e.pointerId !== drag.id)) return;
  const d = drag; drag = null;
  if (d.jog) H.jog?.up(d.jog, e);
  if (d.hold) { d.hold.classList.remove('down'); H.up?.(d.hold.dataset.dj, d.hold.dataset.d, d.hold); }
}
function onKey(e) {
  const t = e.target;
  if (t.closest?.('.djdev') && t.dataset?.c && CTL.has(t.dataset.c)) {
    const o = CTL.get(t.dataset.c), k = e.key, big = e.shiftKey ? 4 : 1;
    let v = o.v;
    if (k === 'ArrowUp' || k === 'ArrowRight') v += o.step * big; else if (k === 'ArrowDown' || k === 'ArrowLeft') v -= o.step * big;
    else if (k === 'Home') v = o.min; else if (k === 'End') v = o.max; else if (k === 'Delete' || k === 'Backspace' || k === '0') v = o.def; else return;
    e.preventDefault(); setCtl(t.dataset.c, v);
    return;
  }
  const b = t.closest?.('.djdev [data-dj]');
  if (b && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); H?.down(b.dataset.dj, b.dataset.d, b, e); if (b.dataset.hold) b.dataset.kh = '1'; else return; }
}
function onKeyUp(e) {
  const b = e.target.closest?.('.djdev [data-dj]');
  if (b && b.dataset.kh && (e.key === 'Enter' || e.key === ' ')) { delete b.dataset.kh; H?.up?.(b.dataset.dj, b.dataset.d, b); }
}
function onDbl(e) { const c = e.target.closest?.('.djdev [data-c]'); if (c && CTL.has(c.dataset.c)) setCtl(c.dataset.c, CTL.get(c.dataset.c).def); }
let inited = false;
export function initControls(handlers) {
  H = handlers;
  if (inited) return;
  inited = true;
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove, { passive: false });
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onUp);
  document.addEventListener('keydown', onKey);
  document.addEventListener('keyup', onKeyUp);
  document.addEventListener('dblclick', onDbl);
}
export const setHandlers = h => { H = h; };
