// Haqiqiy MIDI kontroller (Web MIDI) va kompyuter klaviaturasi bilan boshqarish.
//  • Standart: MPC/pad kontroller notalari 36–51 → 16 pad; GM baraban notalari → 808 cholgʻulari; Launchpad (programmer rejimi) → 8×8 tugma
//    (chiroqlari ham yonadi).
//  • MIDI LEARN: ekrandagi istalgan tugma/tutqich/jog'ni bosing, keyin kontrollerdagisini qimirlating — bogʻlanadi (brauzerda saqlanadi).
//  • Klaviatura: har uskunada asosiy tugmalar (e.code — lotin/kirill joylashuvidan qatʼi nazar bir xil).
import { ctl, setCtl } from './controls.js';
import { parse, keyOf, isPress, jogMode, jogDelta, mpcPadOf, GM_808, lpCell } from '../../lib/dj/midimsg.js';

const LS = 'mq.midi.v1';
const K = { kind: null, access: null, learn: false, sel: null, H: null, maps: load(), led: new Map(), keys: new Map(), inited: false, err: '' };
function load() { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch { return {}; } }
function save() { try { localStorage.setItem(LS, JSON.stringify(K.maps)); } catch { /* */ } }
const map = () => (K.maps[K.kind] ||= {});

/* ---------------- klaviatura joylashuvlari ---------------- */
const B = (act, d = '') => ({ k: 'btn', act, d: String(d) });
const KEYMAP = {
  djpult: [['KeyQ', B('cue', 'A'), 'A: CUE'], ['KeyW', B('play', 'A'), 'A: ▶ ❚❚'], ['KeyE', B('sync', 'A'), 'A: SYNC'], ['KeyR', B('auto4', 'A'), 'A: 4 BEAT halqa'],
    ...['Digit1', 'Digit2', 'Digit3', 'Digit4'].map((c, i) => [c, B('pad', `A:${i}`), `A: pad ${i + 1}`]),
    ['KeyP', B('cue', 'B'), 'B: CUE'], ['KeyO', B('play', 'B'), 'B: ▶ ❚❚'], ['KeyI', B('sync', 'B'), 'B: SYNC'], ['KeyU', B('auto4', 'B'), 'B: 4 BEAT halqa'],
    ...['Digit7', 'Digit8', 'Digit9', 'Digit0'].map((c, i) => [c, B('pad', `B:${i}`), `B: pad ${i + 1}`]),
    ['KeyZ', { k: 'step', key: 'xf', by: -0.1 }, 'krossfeyder ◀ A'], ['KeyX', { k: 'set', key: 'xf', v: 0.5 }, 'krossfeyder — oʻrtaga'], ['KeyC', { k: 'step', key: 'xf', by: 0.1 }, 'krossfeyder B ▶'], ['KeyF', B('fxon'), 'BEAT FX yoqish']],
  mikser: [['KeyQ', B('cue', 'A'), 'A: CUE'], ['KeyW', B('play', 'A'), 'A: ▶ ❚❚'], ['KeyE', B('sync', 'A'), 'A: SYNC'], ['KeyP', B('cue', 'B'), 'B: CUE'], ['KeyO', B('play', 'B'), 'B: ▶ ❚❚'], ['KeyI', B('sync', 'B'), 'B: SYNC'],
    ['KeyZ', { k: 'step', key: 'xf', by: -0.1 }, 'krossfeyder ◀ A'], ['KeyX', { k: 'set', key: 'xf', v: 0.5 }, 'krossfeyder — oʻrtaga'], ['KeyC', { k: 'step', key: 'xf', by: 0.1 }, 'krossfeyder B ▶'], ['KeyF', B('fxon'), 'BEAT FX yoqish'],
    ...['Digit1', 'Digit2', 'Digit3'].map((c, i) => [c, B('pair', i), `namuna ${i + 1}`])],
  vinil: [['KeyS', B('vstart', 'A'), 'START / STOP'], ['KeyB', B('vbrake', 'A'), 'tormoz'], ['KeyR', B('vreset', 'A'), 'pitch 0%'],
    ...[['Digit1', 'quyosh'], ['Digit2', 'doira'], ['Digit3', 'raqs']].map(([c, id], i) => [c, B('vrec', id), `plastinka ${i + 1}`])],
  // MPC dasturlaridagi kabi: pastki qator ZXCV — padlar 1–4, ASDF — 5–8, QWER — 9–12, 1234 — 13–16
  sempler: [...['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'Digit1', 'Digit2', 'Digit3', 'Digit4'].map((c, i) => [c, B('mpad', i), `pad ${i + 1}`]),
    ['KeyP', B('mplay'), '▶ PLAY / STOP'], ['KeyN', B('mnr'), 'NOTE REPEAT'], ['KeyM', B('mmet'), 'METRONOM']],
  drummashina: [...['BD', 'SD', 'LT', 'HT', 'RS', 'CP', 'CB', 'CH', 'OH', 'CY'].map((k, i) => [`Digit${(i + 1) % 10}`, B('dmsel', k), `${k} tanlash`]),
    ...['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'].map((c, i) => [c, B('dmstep', i), `qadam ${i + 1}`]),
    ['KeyP', B('dmplay'), 'START / STOP']],
  launchpad: [...['Digit1', 'Digit2', 'Digit3', 'Digit4'].map((c, i) => [c, B('lpscene', i), `${i + 1}-sahna`]), ['Digit0', B('lpstopall'), 'STOP ALL']]
};
const keyName = c => c.replace(/^Key|^Digit/, '');

/* ---------------- standart MIDI joylashuvlari ---------------- */
function builtin(m) {
  const press = m.type === 'on' || m.type === 'off';
  if (K.kind === 'sempler' && press) { const i = mpcPadOf(m.n); if (i >= 0) return B('mpad', i); }
  if (K.kind === 'drummashina' && press && GM_808[m.n]) return B('dmsel', GM_808[m.n]);
  if (K.kind === 'launchpad') {
    const c = lpCell(m.n); if (!c) return null;
    if (c.side) return c.r < 4 ? B('lpscene', c.r) : c.r === 4 ? B('lpstopall') : null; // oʻng tomondagi tugmalar (CC yoki nota)
    if (m.type === 'cc') return null;
    if (c.r < 4) return B('lp', `${c.r}:${c.c}`);
    return c.r === 4 ? B('lpstop', c.c) : c.r === 5 ? B('lpmute', c.c) : c.r === 6 ? B('lpsolo', c.c) : null;
  }
  return null;
}

/* ---------------- bajarish (MIDI va klaviatura uchun umumiy) ---------------- */
const elOf = t => document.querySelector(`.djdev [data-dj="${t.act}"][data-d="${t.d}"]`);
function fire(t, press, vel = 1, m = null) {
  if (!K.H || !t) return;
  if (t.k === 'btn') {
    const el = elOf(t); if (!el) return;
    if (press) { el.classList.add('down'); K.H.down(t.act, t.d, el, { vel, midi: true }); setTimeout(() => { if (!el.dataset.hold) el.classList.remove('down'); }, 120); }
    else { el.classList.remove('down'); if (el.dataset.hold) K.H.up?.(t.act, t.d, el); }
  } else if (t.k === 'ctl') {
    const c = ctl(t.key); if (!c || !m || (m.type !== 'cc' && m.type !== 'pb')) return;
    setCtl(t.key, c.min + m.v * (c.max - c.min));
  } else if (t.k === 'step') { const c = ctl(t.key); if (c && press) setCtl(t.key, c.v + t.by * (c.max - c.min)); }
  else if (t.k === 'set') { if (press && ctl(t.key)) setCtl(t.key, t.v); }
  else if (t.k === 'jog') { if (m?.type === 'cc') K.H.jogMidi?.turn(t.d, jogDelta(m.raw, t.mode)); }
  else if (t.k === 'jogt') K.H.jogMidi?.touch(t.d, press);
}
function onMidi(ev) {
  const m = parse(ev.data); if (!m || !K.kind) return;
  if (K.learn) { if (K.sel && m.type !== 'off') bind(m); return; }
  const t = map()[keyOf(m)] || builtin(m);
  if (t) fire(t, isPress(m), m.type === 'on' ? m.v : 1, m);
}
/** Sinov va tashqi foydalanish uchun: xom MIDI baytlarini qabul qilish */
export const midiIn = bytes => onMidi({ data: bytes });

/* ---------------- MIDI LEARN ---------------- */
function targetOf(el) {
  const c = el.closest('[data-c]'); if (c) return { t: { k: 'ctl', key: c.dataset.c }, el: c, name: c.getAttribute('aria-label') };
  const j = el.closest('[data-jog]'); if (j) return { t: { k: 'jog', d: j.dataset.jog }, el: j, name: `${j.dataset.jog}: jog gʻildiragi` };
  const b = el.closest('[data-dj]'); if (b) return { t: B(b.dataset.dj, b.dataset.d), el: b, name: b.getAttribute('aria-label') || b.textContent.trim() };
  return null;
}
function bind(m) {
  const s = K.sel; let t = s.t;
  if (t.k === 'ctl' && m.type !== 'cc' && m.type !== 'pb') return status('Tutqich yoki feyder uchun kontrollerdagi tutqich/feyderni qimirlating (tugma emas)');
  if (t.k === 'jog') t = m.type === 'cc' ? { k: 'jog', d: t.d, mode: jogMode(m.raw) } : { k: 'jogt', d: t.d };
  const key = keyOf(m), M = map();
  M[key] = t; save();
  s.el.classList.remove('mlearn'); s.el.classList.add('mmapped');
  K.sel = null;
  const what = m.type === 'cc' ? `CC ${m.n}` : m.type === 'pb' ? 'pitch-bend' : `nota ${m.n}`;
  status(`Bogʻlandi: ${what} (kanal ${m.ch + 1}) → ${s.name}${t.k === 'jogt' ? ' (ushlash)' : t.k === 'jog' ? ' (aylantirish)' : ''}. Keyingisini tanlang yoki MIDI LEARN ni oʻchiring.`);
  paintMapped();
}
function onLearnDown(e) {
  if (!K.learn) return;
  const host = e.target.closest?.('.djdev'); if (!host) return;
  const s = targetOf(e.target); if (!s) return;
  e.preventDefault(); e.stopPropagation(); // tanlash rejimida tugma ishlamaydi — faqat tanlanadi
  K.sel?.el.classList.remove('mlearn');
  K.sel = s; s.el.classList.add('mlearn');
  status(`Tanlandi: ${s.name}. Endi kontrollerdagi tugma, tutqich yoki gʻildirakni qimirlating…`);
}
function paintMapped() {
  document.querySelectorAll('.djdev .mmapped').forEach(x => x.classList.remove('mmapped'));
  if (!K.learn) return;
  for (const t of Object.values(map())) {
    const el = t.k === 'ctl' ? document.querySelector(`.djdev [data-c="${t.key}"]`) : t.k === 'jog' || t.k === 'jogt' ? document.querySelector(`.djdev [data-jog="${t.d}"]`) : t.k === 'btn' ? elOf(t) : null;
    el?.classList.add('mmapped');
  }
}
function setLearn(on) {
  K.learn = on; K.sel?.el.classList.remove('mlearn'); K.sel = null;
  document.querySelector('.djdev')?.classList.toggle('learning', on);
  const b = document.querySelector('[data-midi="learn"]'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  paintMapped();
  status(on ? (K.access ? 'MIDI LEARN: ekrandagi tugma yoki tutqichni bosing, keyin kontrollerdagisini qimirlating.' : 'MIDI LEARN: avval «Kontrollerni ulash» tugmasini bosing.') : '');
}

/* ---------------- ulanish ---------------- */
const names = () => (K.access ? [...K.access.inputs.values()].filter(i => i.state !== 'disconnected').map(i => i.name || 'MIDI') : []);
function status(extra) {
  const el = document.querySelector('[data-midist]'); if (!el) return;
  const n = names(), cnt = Object.keys(K.maps[K.kind] || {}).length;
  const base = !navigator.requestMIDIAccess ? 'Bu brauzer MIDI kontrollerni qoʻllamaydi — Chrome yoki Edge’da oching'
    : K.err ? K.err
    : !K.access ? 'MIDI kontroller ulanmagan'
    : n.length ? `Ulangan: ${n.join(', ')}` : 'Ruxsat berildi, lekin kontroller topilmadi — USB orqali ulang';
  el.textContent = `🎹 ${base}${cnt ? ` · ${cnt} ta bogʻlash` : ''}${extra ? ` — ${extra}` : ''}`;
  const c = document.querySelector('[data-midi="connect"]'); if (c) c.hidden = !!K.access || !navigator.requestMIDIAccess;
}
function attach() {
  if (!K.access) return;
  for (const i of K.access.inputs.values()) i.onmidimessage = onMidi;
  K.led.clear(); lpRefresh?.();
  status();
}
async function connect(silent = false) {
  if (!navigator.requestMIDIAccess) return status();
  try {
    K.access ||= await navigator.requestMIDIAccess({ sysex: false });
    K.access.onstatechange = () => attach();
    K.err = ''; attach();
  } catch (e) { if (!silent) { K.err = 'MIDI’ga ruxsat berilmadi'; status(); } }
}
let lpRefresh = null;
/** Launchpad chiroqlari: [{ n, col, flash, cc }] — faqat oʻzgarganlari yuboriladi, faqat nomida «Launchpad» bor qurilmaga */
export function ledOut(cells, refresh) {
  if (refresh) lpRefresh = refresh;
  if (!K.access) return;
  const outs = [...K.access.outputs.values()].filter(o => /launchpad|lpx|lpmini|lppro/i.test(o.name || ''));
  if (!outs.length) return;
  for (const c of cells) {
    const id = `${c.cc ? 'c' : 'n'}${c.n}`, v = `${c.col}:${c.flash ? 1 : 0}`;
    if (K.led.get(id) === v) continue;
    K.led.set(id, v);
    const msg = c.cc ? [0xb0, c.n, c.col] : [c.flash ? 0x91 : 0x90, c.n, c.col]; // 2-kanal — miltillash (programmer rejimi)
    outs.forEach(o => { try { o.send(msg); } catch { /* */ } });
  }
}

/* ---------------- klaviatura ---------------- */
function onKey(e, down) {
  if (!K.kind || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '')) return;
  if (!document.querySelector('.djdev')) return;
  if (e.target.closest?.('[data-c]') && /^Digit/.test(e.code)) return; // tutqich tanlangan: raqamlar uning oʻzi uchun
  if (down && e.code === 'Escape' && K.learn) { setLearn(false); return; }
  const row = (KEYMAP[K.kind] || []).find(r => r[0] === e.code); if (!row) return;
  e.preventDefault();
  if (down) { if (e.repeat || K.keys.has(e.code)) return; K.keys.set(e.code, row[1]); fire(row[1], true); }
  else { const t = K.keys.get(e.code); K.keys.delete(e.code); if (t) fire(t, false); }
}

/* ---------------- sahifa ---------------- */
export function midiBarHtml(kind, esc) {
  const keys = (KEYMAP[kind] || []).map(([c, , n]) => `<li><kbd>${esc(keyName(c))}</kbd> ${esc(n)}</li>`).join('');
  const std = kind === 'sempler' ? 'Pad kontroller (Akai MPD/MPK, Arturia, Novation…) darhol ishlaydi: notalar 36–51 → padlar 1–16, kuchli ursangiz — balandroq.'
    : kind === 'drummashina' ? 'Baraban notalari (GM: 36 — BD, 38 — SD, 42 — CH, 46 — OH…) darhol tegishli cholgʻuni chaladi.'
    : kind === 'launchpad' ? 'Launchpad’ni «Programmer» rejimiga oʻtkazing — tugmalar va chiroqlar ekrandagidek ishlaydi.'
    : 'DJ kontrollerning har bir tugma/tutqichini MIDI LEARN bilan bir marta bogʻlang — keyingi safar ham eslab qoladi.';
  return `<div class="midibar" role="group" aria-label="MIDI kontroller va klaviatura">
    <span class="mst" data-midist aria-live="polite">🎹 MIDI kontroller ulanmagan</span>
    <button class="btn ghost sm" data-midi="connect">🎹 Kontrollerni ulash</button>
    <button class="btn ghost sm" data-midi="learn" aria-pressed="false" title="Ekrandagi boshqaruvni kontrollerdagisiga bogʻlash">MIDI LEARN</button>
    <button class="btn ghost sm" data-midi="reset">Bogʻlashlarni tozalash</button>
    <details class="mkeys"><summary>⌨ Klaviatura va MIDI</summary><p class="small mut">${std}</p><ul class="kmap">${keys}</ul></details>
  </div>`;
}
export function mountMidi(kind) {
  K.kind = kind; K.keys.clear(); K.led.clear(); lpRefresh = null;
  setLearn(false); status();
  if (K.access) attach();
  else navigator.permissions?.query({ name: 'midi' }).then(p => { if (p.state === 'granted' && K.kind === kind) connect(true); }).catch(() => { /* */ });
}
export function unmountMidi() {
  for (const [, t] of K.keys) fire(t, false);
  K.keys.clear(); K.learn = false; K.sel = null; K.kind = null; lpRefresh = null;
}
export function initMidi(handlers) {
  K.H = handlers;
  if (K.inited) return; K.inited = true;
  document.addEventListener('pointerdown', onLearnDown, { capture: true });
  document.addEventListener('keydown', e => onKey(e, true));
  document.addEventListener('keyup', e => onKey(e, false));
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-midi]'); if (!b || !K.kind) return;
    const a = b.dataset.midi;
    if (a === 'connect') connect();
    else if (a === 'learn') { setLearn(!K.learn); if (K.learn && !K.access) connect(); }
    else if (a === 'reset') { delete K.maps[K.kind]; save(); paintMapped(); status('bogʻlashlar tozalandi'); }
  });
  window.addEventListener('blur', () => { for (const [, t] of K.keys) fire(t, false); K.keys.clear(); }); // oyna almashsa — bosilgan tugmalar qoʻyib yuboriladi
}
export const MIDI = K;
