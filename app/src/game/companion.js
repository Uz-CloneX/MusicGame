// Yoʻlboshchi qahramon: birinchi kirishda «Kim bilan sayohat qilasan?» tanlovi (Barchinoy / Alpomish),
// keyin har bir sahifada pastki chap burchakda qahramon chiqib, nima qilishni emotsiya bilan aytib beradi.
// Ovoz voice.js orqali ('guide' kaliti), ogʻiz harakati heroanim.js orqali ishlaydi.
import { GUIDES, guideId, setGuideId } from '../lib/guidehero.js';
import { liveHero } from '../lib/stage/stage.js';
import { guideLine, guideName, GREET, BYE, EMOS } from './guidetext.js';

let X = null;              // { hero, esc, voice, info(h) }
let H = null; // burchakdagi jonli qahramon
let lastH = null, line = null, my = 0, hideT = 0, emoT = 0, pend = false, busy = false, chooserOpen = false;
const COLOR = { barchin: '#c2185b', alpomish: '#1f3f8a' };
const $ = s => document.querySelector(s);

export function initCompanion(x) {
  X = x;
  if (typeof document === 'undefined' || $('#yb')) return;
  const el = document.createElement('aside');
  el.id = 'yb'; el.className = 'yb closed'; el.hidden = true;
  el.setAttribute('aria-label', 'Yoʻlboshchi qahramon');
  el.innerHTML = `<button class="yb-h" type="button" data-act="gdTap" aria-label="Qahramon: yana aytib ber"></button>
<div class="yb-b"><b class="yb-n"></b><p class="yb-t" role="status" aria-live="polite"></p>
<div class="yb-c"><button type="button" data-act="gdSay">🔁 Yana ayt</button><button type="button" data-act="gdMute" class="yb-mute" aria-pressed="false"></button><button type="button" data-act="gdPick">⇄ Qahramon</button><button type="button" data-act="gdHide" aria-label="Yopish">✕</button></div></div>`;
  document.body.append(el);
  // brauzer ovozni faqat bola biror joyni bosgandan keyin ruxsat beradi — kutib turgan gap shunda aytiladi
  const wake = () => { if (pend) { pend = false; speakNow(); } };
  document.addEventListener('pointerdown', wake, true);
  document.addEventListener('keydown', wake, true);
  document.addEventListener('mq:emo', e => flash(e.detail));
  // mavzu yuklangach — uning nomi bilan (jim) yangilanadi
  document.addEventListener('mq:topic', () => { const g = guideId(); if (g && lastH?.startsWith('mavzu-')) show(g, guideLine(lastH, g, X.info?.(lastH) || {})); });
  X.voice.onChange?.(syncMute);
  X.voice.onSpeak?.(st => {
    if (st === 'start') clearTimeout(hideT);
    else if (line && !busy && !$('#yb').classList.contains('closed')) autoClose();
  });
}

/** Sahifa almashganda main.js chaqiradi (sahifa chizilgandan keyin) */
export function companionRoute(h) {
  if (!X || typeof document === 'undefined') return;
  const gid = guideId();
  if (!gid) { if (!chooserOpen) openChooser(false); lastH = h; return; }
  if (h === lastH && line) return;
  lastH = h;
  show(gid, guideLine(h, gid, X.info?.(h) || {}));
}

function show(gid, ln, extra = '') {
  const el = $('#yb'); if (!el) return;
  // salom va sahifa gapi alohida aytiladi (har biri oldindan yozib olingan ovoz)
  line = { ...ln, text: extra ? `${extra} ${ln.text}` : ln.text, parts: extra ? [extra, ln.text] : [ln.text], gid };
  my++;
  el.hidden = false;
  document.documentElement.classList.add('has-yb');
  el.style.setProperty('--gc', COLOR[gid] || '#0c7c7e');
  el.dataset.emo = ln.emo;
  const hb = el.querySelector('.yb-h');
  if (hb.dataset.g !== gid) { H?.stop(); H = liveHero(hb, gid); hb.dataset.g = gid; }
  H.pose(ln.emo);
  el.querySelector('.yb-n').textContent = guideName(gid);
  el.querySelector('.yb-t').textContent = line.text;
  el.classList.remove('closed');
  syncMute();
  clearTimeout(hideT);
  if (!line.quiet || extra) speak(); else autoClose(true);
}

function speak() {
  if (!line) return;
  const ua = navigator.userActivation;
  if (ua && !ua.hasBeenActive) { pend = true; autoClose(true); return; }
  speakNow();
}
function speakNow() {
  if (!line) return;
  clearTimeout(hideT);
  if (!X.voice.auto) { autoClose(true); return; }
  const n = ++my; // oldingi aytilayotgan gap (qayta bosilganda) toʻxtaydi
  busy = true;
  (async () => {
    for (const p of line.parts) { if (n !== my) return; await X.voice.speak(p, 'guide'); }
  })().finally(() => { if (n === my) { busy = false; autoClose(); } });
}
// ovoz boʻlmasa — matnni oʻqib chiqishga yetadigan vaqtdan keyin, ovoz tugasa — biroz kutib yopiladi
function autoClose(silent) {
  clearTimeout(hideT);
  const words = (line?.text || '').split(/\s+/).length, n = my;
  hideT = setTimeout(() => { if (n === my) $('#yb')?.classList.add('closed'); }, silent ? Math.max(7000, words * 550) : 6000);
}
function flash(emo) {
  const el = $('#yb'); if (!el || el.hidden || !EMOS.includes(emo)) return;
  el.dataset.emo = emo; H?.pose(emo);
  clearTimeout(emoT);
  emoT = setTimeout(() => { if (line) { el.dataset.emo = line.emo; H?.pose(line.emo); } }, 2400);
}
function syncMute() {
  const b = $('#yb .yb-mute'); if (!b) return;
  b.hidden = !X.voice.ready;
  b.setAttribute('aria-pressed', String(!X.voice.auto));
  b.textContent = X.voice.auto ? '🔊 Ovoz' : '🔇 Jim';
}

/* ---------- tanlov oynasi ---------- */
function openChooser(again) {
  if (chooserOpen) return;
  chooserOpen = true;
  const cur = guideId();
  const card = (g, sub) => `<button type="button" class="gch-c${g === cur ? ' on' : ''}" data-act="gdChoose" data-g="${g}" data-emo="dance" style="--gc:${COLOR[g]}"${g === cur ? ' aria-current="true"' : ''}>
<span class="gch-h">${X.hero(g)}</span><b>${guideName(g)}</b><small>${sub}</small></button>`;
  const ov = document.createElement('div');
  ov.id = 'gch'; ov.className = 'gch';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'gchT');
  ov.innerHTML = `<div class="gch-in"><h2 id="gchT">Kim bilan sayohat qilasan?</h2>
<p>Yoʻlboshchi qahramoningni tanla — u senga har bir sahifada nima qilishni aytib beradi.</p>
<div class="gch-g">${card('barchin', 'Qizlar uchun · doira chaladi')}${card('alpomish', 'Oʻgʻil bolalar uchun · doʻmbira chaladi')}</div>
${again ? '<button type="button" class="btn ghost sm" data-act="gdClose">Bekor qilish</button>' : ''}</div>`;
  document.body.append(ov);
  for (const c of ov.querySelectorAll('.gch-c')) liveHero(c.querySelector('.gch-h'), c.dataset.g, 'joy');
  document.documentElement.classList.add('gch-open');
  ov.querySelector('.gch-c')?.focus();
  ov.addEventListener('keydown', e => {
    if (e.key === 'Escape' && again) { e.preventDefault(); closeChooser(); return; }
    if (e.key !== 'Tab') return;
    const f = [...ov.querySelectorAll('button')], i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  });
}
function closeChooser() {
  $('#gch')?.remove(); chooserOpen = false;
  document.documentElement.classList.remove('gch-open');
}

function choose(g) {
  if (!GUIDES.includes(g)) return;
  const first = !guideId(), changed = guideId() !== g;
  const h = location.hash.slice(1) || 'xarita';
  setGuideId(g);
  closeChooser();
  // setAuto tinglovchilari sahifani qayta chizishi mumkin — shu sahifa gapi ikki marta boshlanmasin
  lastH = h; line ||= { text: '', emo: 'joy' };
  X.voice.setAuto(true); // qahramon gapirsin (pastdagi «🔇 Jim» bilan oʻchiriladi)
  // sahifadagi yoʻlboshchi rasmlari yangi qahramonga almashadi
  document.querySelectorAll('[data-guide="1"]').forEach(e => { e.outerHTML = X.hero('guide'); });
  X.onChange?.(g);
  if (first || changed) show(g, guideLine(h, g, X.info?.(h) || {}), first ? GREET[g] : BYE[g]);
  else show(g, guideLine(h, g, X.info?.(h) || {}));
  $('#yb .yb-h')?.focus();
}

export const CPACT = {
  gdTap: () => {
    const el = $('#yb'); if (!el || !line) return;
    el.classList.remove('closed'); clearTimeout(hideT); speakNow();
  },
  gdSay: () => { clearTimeout(hideT); speakNow(); },
  gdMute: () => {
    X.voice.setAuto(!X.voice.auto);
    if (!X.voice.auto) { my++; busy = false; X.voice.stop(); } else speakNow();
    syncMute();
  },
  gdHide: () => { my++; busy = false; X.voice.stop(); $('#yb')?.classList.add('closed'); },
  gdPick: () => openChooser(true),
  gdClose: () => closeChooser(),
  gdChoose: b => choose(b.dataset.g)
};
