// «Chalishni oʻrganamiz» (Oʻrganish boʻlimida): har bir cholgʻu uchun 30 ta kuy yoki ritm va uch xil dars:
//  👂 Tingla — cholgʻu kuyni oʻzi chaladi, notalar yorishadi;
//  👣 Qadamma-qadam — yonib turgan notani bosasiz, toʻgʻri bossangiz keyingisi yonadi (tezlik yoʻq);
//  🎵 Birga chal — metronom ostida, kuy tempida chalasiz; aniqlikka qarab 1–3 yulduz.
// #chal — cholgʻular, #chal-<cholgʻu> — kuylar, #chal-<cholgʻu>-<kuy> — dars. Yulduzlar qurilmada saqlanadi.
import { INSTRUMENTS, INST, SECTIONS, instKeys } from '../lib/instruments.js';
import { lessonsFor, lessonOf, lessonNotes, lessonSec, LEVELS, PER } from '../lib/songs.js';
import { noteName, fretPositions, RANGES, isBlack } from '../lib/ranges.js';
import { playNote, playHit, loadSampleList, loadInstrument, hasSamples } from '../lib/instsound.js';
import { ac, osc } from '../lib/audio.js';
import { hasFull, fullHtml, mountFull } from './fullinst.js';
import { instPhoto } from './uskunalar.js';
import { DJ_N as DJN, djTotal } from './djmeta.js';
import { KY_N, kyTotal } from './kuyyarat.js';

let X = null; // { app, esc, hero, voice, spk, praise }
export function initChal(ctx) { X = ctx; }
const C = { id: null, L: null, full: null, timers: [], iv: 0, run: null, off: null, keyOff: null };

/* ---------- yulduzlar (qurilmada) ---------- */
const KEY = 'mq.chal.v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const starsOf = (id, sid) => load()[id]?.[sid] || 0;
export const instStars = id => Object.values(load()[id] || {}).reduce((a, b) => a + b, 0);
function saveStars(id, sid, n) {
  const all = load(); all[id] ||= {};
  if (n > (all[id][sid] || 0)) { all[id][sid] = n; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* */ } return true; }
  return false;
}
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);

/* ---------- toʻxtatish ---------- */
export function chalStop() {
  C.timers.forEach(clearTimeout); C.timers = []; clearInterval(C.iv); C.iv = 0;
  if (C.run?.stops) C.run.stops.forEach(f => { try { f(); } catch { /* */ } });
  C.run = null; C.off?.(); C.off = null; C.keyOff?.(); C.keyOff = null;
  C.full?.destroy(); C.full = null;
}
const later = (f, ms) => C.timers.push(setTimeout(f, ms));
const say = t => { if (X.voice.auto && t) X.voice.speak(t, 'aziza'); };
const bubble = (text, h = 'aziza') => `<div class="ugide"><div class="mini-hero">${X.hero(h)}</div><div class="bubble">${X.spk(text, h)}${X.esc(text)}</div></div>`;

/* ---------- sahifalar ---------- */
export function vChal(path = '') {
  chalStop();
  const [id, sid] = path.split('-');
  if (!id) return vHome();
  if (!INST[id] || !lessonsFor(id).length) { location.hash = 'chal'; return; }
  if (!sid) return vList(id);
  const L = lessonOf(id, sid); if (!L) { location.hash = 'chal-' + id; return; }
  return vLesson(id, L);
}
const icard = x => { const s = instStars(x.id), n = lessonsFor(x.id).length || PER; return `<a class="ucard chcard" href="#chal-${x.id}" style="--c:${x.color}"><span class="uimg">${instPhoto(x.id)}</span><b>${X.esc(x.n)}</b><small class="chst" aria-label="${s} ta yulduz">★ ${s} / ${n * 3}</small></a>`; };
function vHome() {
  const intro = 'Qaysi cholgʻuni chalishni oʻrganamiz? Har bir cholgʻuda 30 tadan ortiq kuy bor. Avval tinglaymiz, keyin qadamma-qadam chalamiz!';
  X.app.innerHTML = `<div class="wrap chal"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish">← Oʻrganish</button></div>
  <div class="hero"><div><h1>Chalishni oʻrganamiz</h1><p class="mut">Cholgʻuni tanlang: har birida darajalarga boʻlingan 30 ta kuy (milliy kuy cholgʻularida — 36 ta, oʻz uslubidagi 6 ta kuy bilan; zarbli cholgʻularda — 30 ta ritm) va qadamma-qadam darslar.</p></div></div>
  ${bubble(intro)}
  <a class="lchal djcta" href="#kuyyarat"><span class="lci" aria-hidden="true">✍️</span><span><b>Yangi kuy yaratishni oʻrganamiz</b><br><small class="mut">${KY_N} ta dars: beshta sehrli nota, kuyning uyi, savol-javob, naqsh, ritm, oʻzbekona usul va birinchi kuyingiz · ★ ${kyTotal()} / ${KY_N * 3}</small></span></a>
  <a class="lchal djcta" href="#djmaktab"><span class="lci" aria-hidden="true">🎧</span><span><b>DJ maktabi</b><br><small class="mut">${DJN} ta dars: haqiqiy DJ pultida trek yuklash, krossfeyder, SYNC, EQ, halqa, effektlar va birinchi miks · ★ ${djTotal()} / ${DJN * 3}</small></span></a>
  ${SECTIONS.map(([s, n, d]) => `<section><h2>${n}</h2><p class="mut small">${d}</p><div class="ucards">${INSTRUMENTS.filter(x => x.sec === s && lessonsFor(x.id).length).map(icard).join('')}</div></section>`).join('')}</div>`;
}
function vList(id) {
  const x = INST[id], L = lessonsFor(id), mel = L[0]?.kind === 'mel';
  const next = L.find(s => !starsOf(id, s.id));
  const total = instStars(id);
  const intro = next ? `${x.n}da ${L.length} ta ${mel ? 'kuy' : 'ritm'} bor. «${next.n}» dan boshlaymizmi?` : `Barakalla! Hamma ${mel ? 'kuylarni' : 'ritmlarni'} chaldingiz. Endi yulduzlarni koʻpaytiring!`;
  const row = s => { const st = starsOf(id, s.id); return `<a class="chsong${s === next ? ' next' : ''}" href="#chal-${id}-${s.id}"><b>${X.esc(s.n)}</b><small class="mut">${X.esc(s.d)}${s.g0 ? ' · ' + X.esc(s.g0) : ''} · ${Math.round(lessonSec(s))} s</small><span class="chstars" aria-label="${st} ta yulduz">${starStr(st)}</span>${s === next ? '<span class="chnext">Navbatdagi</span>' : ''}</a>`; };
  X.app.innerHTML = `<div class="wrap chal"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="chal">← Cholgʻular</button><h2>${X.esc(x.n)}: chalishni oʻrganamiz</h2><a class="btn ghost sm" href="#uskuna-${id}">Cholgʻu sahifasi →</a></div>
  <div class="chtop card" style="--c:${x.color}"><span class="uimg">${instPhoto(id)}</span><div>${bubble(intro)}<div class="chprog" role="img" aria-label="${total} / ${L.length * 3} yulduz"><i style="width:${Math.round(total / (L.length * 3) * 100)}%"></i></div><small class="mut">★ ${total} / ${L.length * 3} yulduz</small></div></div>
  ${[1, 2, 3].map(lv => { const S = L.filter(s => s.lvl === lv); return S.length ? `<section><h2>${lv}-daraja: ${LEVELS[lv]}</h2><div class="chsongs">${S.map(row).join('')}</div></section>` : ''; }).join('')}</div>`;
}

/* ---------- dars ---------- */
const PCOL = ['#e53935', '#e53935', '#fb8c00', '#fb8c00', '#fdd835', '#43a047', '#43a047', '#00acc1', '#00acc1', '#1e88e5', '#1e88e5', '#8e24aa'];
const solf = m => noteName(m).replace(/-?\d+$/, '');
function hitNames(id) {
  const x = INST[id];
  if (x.keys) return x.keys.map((m, i) => x.keyNames?.[i] || solf(m));
  return (x.hits || []).map(h => h[1]);
}
function chipHtml(id, L, ev, i) {
  const wide = L.kind === 'hit' || RANGES[id]?.open, [v, d] = ev, w = Math.max(wide ? 50 : 34, Math.round(d * (wide ? 46 : 34)));
  if (v == null) return `<span class="cn rest" data-i="${i}" style="width:${w}px" aria-label="pauza">·</span>`;
  if (L.kind === 'hit') { const nm = hitNames(id), k = v % nm.length; return `<span class="cn hit h${k}" data-i="${i}" style="width:${w}px">${X.esc(nm[k])}</span>`; }
  const pos = RANGES[id]?.open ? fretPositions(id, v)[0] : null;
  return `<span class="cn${isBlack(v) ? ' blk' : ''}" data-i="${i}" style="width:${w}px;--nc:${PCOL[v % 12]}"><b>${solf(v)}</b>${pos ? `<small>${pos.s + 1}-tor ${pos.f ? pos.f + '-p.' : 'ochiq'}</small>` : `<small>${Math.floor(v / 12) - 1}-okt.</small>`}</span>`;
}
function padsHtml(id) {
  const nm = hitNames(id), x = INST[id];
  return `<div class="cpads" style="--c:${x.color}">${nm.map((n, k) => `<button type="button" class="cpad h${k}" data-pad="${k}"><b>${X.esc(n)}</b>${x.hits?.[k]?.[2] ? `<small>${X.esc(x.hits[k][2])}</small>` : ''}<kbd>${k + 1}</kbd></button>`).join('')}</div>`;
}
function vLesson(id, L) {
  const x = INST[id], ev = lessonNotes(L), n = ev.filter(e => e[0] != null).length;
  C.id = id; C.L = L; C.ev = ev;
  const list = lessonsFor(id), at = list.findIndex(s => s.id === L.id), nx = list[at + 1];
  const st = starsOf(id, L.id);
  X.app.innerHTML = `<div class="wrap chal chlesson"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="chal-${id}">← ${X.esc(x.n)}: kuylar</button><h2>${X.esc(L.n)}</h2><span class="chstars big" id="chst" aria-label="${st} ta yulduz">${starStr(st)}</span></div>
  <p class="mut small">${X.esc(L.d)}${L.g0 ? ' · ' + X.esc(L.g0) : ''} · ${LEVELS[L.lvl]} daraja · ${n} ta ${L.kind === 'mel' ? 'nota' : 'zarb'} · ${Math.round(lessonSec(L))} s</p>
  <div class="card chctl"><div class="cmodes" role="group" aria-label="Dars turi">
    <button class="btn" data-act="chListen" aria-pressed="false">👂 Tingla</button>
    <button class="btn tq" data-act="chStep" aria-pressed="false">👣 Qadamma-qadam</button>
    <button class="btn pom" data-act="chPlay" aria-pressed="false">🎵 Birga chal</button></div>
    <label class="chtempo">Tezlik <select id="chtempo"><option value="0.6">Sekin</option><option value="0.8" selected>Oʻrtacha</option><option value="1">Asl tezlikda</option></select></label>
    <p class="chmsg" id="chmsg" aria-live="polite">Avval «Tingla»ni bosing — kuy qanday jaranglashini eshiting. Keyin «Qadamma-qadam» chalib koʻring!</p>
    <div class="cstrip" id="cstrip" tabindex="0" role="group" aria-label="${L.kind === 'mel' ? 'Kuy notalari' : 'Ritm zarblari'}">${ev.map((e, i) => chipHtml(id, L, e, i)).join('')}</div>
    <div class="chres" id="chres" hidden></div></div>
  ${L.kind === 'mel' && hasFull(id) ? `<section class="card ufull" id="chfull">${fullHtml(id, X.esc)}</section>` : `<section class="card" id="chpads">${padsHtml(id)}</section>`}
  <div class="row chnav">${at > 0 ? `<a class="btn ghost" href="#chal-${id}-${list[at - 1].id}">← Oldingi kuy</a>` : ''}${nx ? `<a class="btn ghost" href="#chal-${id}-${nx.id}">Keyingi kuy →</a>` : ''}</div></div>`;
  if (L.kind === 'mel' && hasFull(id)) C.full = mountFull(document.getElementById('chfull'), id);
  else mountPads(id);
  loadSampleList(import.meta.env?.BASE_URL || '/').then(() => hasSamples(id) && loadInstrument(id)).catch(() => { });
}

/* zarbli cholgʻu tugmalari (va karnay/litavra klavishlari) */
let PADL = []; // dars tinglovchilari
function padPlay(id, k, t = ac().currentTime + 0.005) {
  const x = INST[id];
  if (x.keys) playNote(id, x.keys[k % x.keys.length], 0.7, t); else playHit(id, x.hits[k % x.hits.length][0], t);
}
function flashPad(k, cls = 'on', ms = 160) { const b = document.querySelector(`.cpad[data-pad="${k}"]`); if (!b) return; b.classList.add(cls); setTimeout(() => b.classList.remove(cls), ms); }
function mountPads(id) {
  const box = document.getElementById('chpads'); if (!box) return;
  const hit = k => { const c = ac(); if (c.state === 'suspended') c.resume().catch(() => { }); padPlay(id, k); flashPad(k); PADL.forEach(f => f(k)); };
  box.addEventListener('pointerdown', e => { const b = e.target.closest('.cpad'); if (!b) return; e.preventDefault(); hit(+b.dataset.pad); });
  const n = hitNames(id).length;
  const kd = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '')) return; const d = +e.key; if (d >= 1 && d <= n) { e.preventDefault(); hit(d - 1); } };
  document.addEventListener('keydown', kd); C.keyOff = () => { document.removeEventListener('keydown', kd); PADL = []; };
}
/** bola chalgan notani/zarbni tinglash: fn(v) — melodiyada midi, zarbda tartib raqami */
function listenInput(fn) {
  if (C.full) return C.full.onNote(m => fn(m));
  const f = k => fn(k); PADL.push(f); return () => { PADL = PADL.filter(g => g !== f); };
}
const chips = () => [...document.querySelectorAll('#cstrip .cn')];
function chipCls(i, cls, on = true) { const c = document.querySelector(`#cstrip .cn[data-i="${i}"]`); if (!c) return; c.classList.toggle(cls, on); if (cls === 'cur' && on) { const s = c.parentElement, b = c.getBoundingClientRect(), sb = s.getBoundingClientRect(); if (b.left < sb.left + 10 || b.right > sb.right - 10) s.scrollTo({ left: s.scrollLeft + b.left - sb.left - sb.width / 3, behavior: 'smooth' }); } }
const msg = t => { const m = document.getElementById('chmsg'); if (m) m.textContent = t; };
function resetStrip() { chips().forEach(c => c.classList.remove('cur', 'ok', 'bad', 'miss', 'done')); C.full?.clear('want'); C.full?.clear('hint'); C.full?.clear('bad'); const r = document.getElementById('chres'); if (r) r.hidden = true; }
function modeBtns(act) { document.querySelectorAll('.cmodes [data-act]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.act === act))); }
const tempo = () => +(document.getElementById('chtempo')?.value || 0.8);
function stopRun() { clearInterval(C.iv); C.iv = 0; C.timers.forEach(clearTimeout); C.timers = []; if (C.run?.stops) C.run.stops.forEach(f => { try { f(); } catch { /* */ } }); C.run = null; C.off?.(); C.off = null; modeBtns(''); }
const target = (id, m) => (RANGES[id]?.open ? fretPositions(id, m)[0] : undefined);
function showTarget(i) {
  const L = C.L, e = C.ev[i]; C.full?.clear('want');
  chips().forEach(c => c.classList.remove('cur')); chipCls(i, 'cur');
  if (!e || e[0] == null) return;
  if (C.full) C.full.mark(e[0], 'want', target(C.id, e[0]));
  else document.querySelectorAll('.cpad').forEach(b => b.classList.toggle('want', +b.dataset.pad === e[0] % hitNames(C.id).length));
  void L;
}
function clearPadWant() { document.querySelectorAll('.cpad.want').forEach(b => b.classList.remove('want')); }

/* 👂 Tingla: kuy oʻzi chalinadi */
function listen() {
  const was = C.run?.mode === 'listen'; stopRun(); resetStrip(); if (was) { msg('Toʻxtatildi.'); return; }
  modeBtns('chListen'); msg('Tinglang: yonib turgan nota hozir chalinmoqda.');
  const id = C.id, c = ac(); if (c.state === 'suspended') c.resume().catch(() => { });
  const spb = 60 / (C.L.bpm * tempo()), ev = C.ev;
  const me = C.run = { mode: 'listen', i: 0, t: c.currentTime + 0.25, stops: [] };
  const pump = () => {
    if (C.run !== me) return;
    while (me.i < ev.length && me.t < c.currentTime + 0.25) {
      const i = me.i++, [v, d] = ev[i], dur = d * spb, t = me.t, ms = Math.max(0, (t - c.currentTime) * 1000);
      if (v != null) {
        if (C.full) { const st = C.full.play(v, dur * 0.92, t); if (typeof st === 'function') me.stops.push(st); }
        else { padPlay(id, v, t); later(() => flashPad(v % hitNames(id).length, 'on', Math.min(300, dur * 800)), ms); }
      }
      later(() => { chips().forEach(x => x.classList.remove('cur')); chipCls(i, 'cur'); chipCls(i, 'done'); }, ms);
      me.t += dur;
    }
    if (me.i >= ev.length && c.currentTime > me.t + 0.2) { stopRun(); chips().forEach(x => x.classList.remove('cur')); msg('Endi oʻzingiz chalib koʻring: «Qadamma-qadam»ni bosing!'); }
  };
  C.iv = setInterval(pump, 40); pump();
}

/* 👣 Qadamma-qadam */
function step() {
  stopRun(); resetStrip(); modeBtns('chStep');
  const ev = C.ev, me = C.run = { mode: 'step', i: 0, err: 0, wrongHere: 0 };
  const skip = () => { while (me.i < ev.length && ev[me.i][0] == null) { chipCls(me.i, 'done'); me.i++; } };
  skip(); showTarget(me.i);
  msg(C.full ? 'Yonib turgan sariq notani bosing!' : 'Yonib turgan tugmani bosing!'); say(C.full ? 'Yonib turgan notani bosing!' : 'Yonib turgan tugmani bosing!');
  const nH = hitNames(C.id).length || 1;
  C.off = listenInput(v => {
    if (C.run !== me || me.i >= ev.length) return;
    const want = ev[me.i][0], ok = C.full ? v === want : v === want % nH;
    if (ok) {
      chipCls(me.i, 'cur', false); chipCls(me.i, 'ok'); me.i++; me.wrongHere = 0; skip();
      if (me.i >= ev.length) { C.full?.clear('want'); clearPadWant(); return finish(me.err <= 1 ? 3 : me.err <= 4 ? 2 : 1, `${C.L.kind === 'mel' ? 'Kuy' : 'Ritm'} tugadi! Xatolar: ${me.err}.`); }
      showTarget(me.i);
    } else {
      me.err++; me.wrongHere++;
      const wi = me.i; chipCls(wi, 'bad'); later(() => chipCls(wi, 'bad', false), 350);
      if (C.full) { const el = C.full.mark(v, 'bad', target(C.id, v)); later(() => el?.classList.remove('bad'), 400); }
      if (me.wrongHere >= 2) { msg(`Yordam: ${C.full ? solf(want) + ' notasini' : 'yonib turgan tugmani'} bosing — tinglang!`); if (C.full) C.full.play(want, 0.6); else padPlay(C.id, want); }
    }
  });
}

/* 🎵 Birga chal: metronom va tempda */
function playAlong() {
  stopRun(); resetStrip(); modeBtns('chPlay');
  const c = ac(); if (c.state === 'suspended') c.resume().catch(() => { });
  const ev = C.ev, spb = 60 / (C.L.bpm * tempo()), beats = C.L.ts || 4, nH = hitNames(C.id).length || 1;
  const t0 = c.currentTime + 0.3 + beats * spb, times = []; let t = t0;
  ev.forEach(e => { times.push(t); t += e[1] * spb; });
  const end = t, win = Math.max(0.16, Math.min(0.32, spb * 0.45));
  const me = C.run = { mode: 'play', hit: new Set(), miss: new Set(), extra: 0, cur: -1, stops: [] };
  for (let b = 0; b < beats; b++) osc(c.currentTime + 0.3 + b * spb, 'square', b ? 1000 : 1500, 0.002, 0.05, 0.12);
  for (let bt = t0, k = 0; bt < end - 0.01; bt += spb, k++) osc(bt, 'sine', k % beats ? 900 : 1300, 0.002, 0.04, 0.07);
  for (let b = 0; b < beats; b++) later(() => msg(`Tayyorlaning… ${beats - b}`), (0.3 + b * spb) * 1000);
  later(() => msg('Chaling! Yonib turgan notani oʻz vaqtida bosing.'), (t0 - c.currentTime) * 1000);
  const real = i => ev[i][0] != null, total = ev.filter(e => e[0] != null).length;
  C.off = listenInput(v => {
    if (C.run !== me) return;
    const now = c.currentTime;
    let best = -1, bd = 9;
    ev.forEach((e, i) => { if (!real(i) || me.hit.has(i) || me.miss.has(i)) return; const dd = Math.abs(now - times[i]); const ok = C.full ? v === e[0] : v === e[0] % nH; if (ok && dd <= win && dd < bd) { bd = dd; best = i; } });
    if (best >= 0) { me.hit.add(best); chipCls(best, 'ok'); } else me.extra++;
  });
  const tick = () => {
    if (C.run !== me) return;
    const now = c.currentTime;
    // joriy nota
    let cur = -1; for (let i = 0; i < ev.length; i++) if (times[i] <= now + 0.05) cur = i;
    if (cur !== me.cur && cur >= 0) { me.cur = cur; showTarget(cur); }
    ev.forEach((e, i) => { if (real(i) && !me.hit.has(i) && !me.miss.has(i) && now > times[i] + win) { me.miss.add(i); chipCls(i, 'miss'); } });
    if (now > end + win) {
      C.full?.clear('want'); clearPadWant(); chips().forEach(x => x.classList.remove('cur'));
      const acc = total ? me.hit.size / total : 0, penal = Math.min(0.2, me.extra * 0.02), sc = Math.max(0, acc - penal);
      const s = sc >= 0.9 ? 3 : sc >= 0.7 ? 2 : sc >= 0.4 ? 1 : 0;
      finish(s, `Toʻgʻri: ${me.hit.size} / ${total} (${Math.round(acc * 100)}%).`);
    }
  };
  C.iv = setInterval(tick, 30);
}

function finish(stars, info) {
  const id = C.id, L = C.L; clearInterval(C.iv); C.iv = 0; C.off?.(); C.off = null; C.run = null; modeBtns('');
  const better = stars ? saveStars(id, L.id, stars) : false, best = starsOf(id, L.id);
  const st = document.getElementById('chst'); if (st) { st.textContent = starStr(best); st.setAttribute('aria-label', `${best} ta yulduz`); }
  const list = lessonsFor(id), nx = list[list.findIndex(s => s.id === L.id) + 1];
  const head = stars === 3 ? 'Ajoyib! Uch yulduz!' : stars === 2 ? 'Juda yaxshi!' : stars === 1 ? 'Yaxshi boshlanish!' : 'Yana bir bor urinib koʻramiz!';
  const r = document.getElementById('chres');
  if (r) {
    r.innerHTML = `<p class="chbig">${starStr(stars)}</p><p><b>${head}</b> ${X.esc(info)}${better ? ' Yangi rekord!' : ''}</p><div class="row"><button class="btn" data-act="chStep">👣 Yana qadamma-qadam</button><button class="btn pom" data-act="chPlay">🎵 Birga chal</button>${nx ? `<a class="btn tq" href="#chal-${id}-${nx.id}">Keyingi kuy: ${X.esc(nx.n)} →</a>` : `<a class="btn tq" href="#chal-${id}">Barcha kuylar</a>`}</div>`;
    r.hidden = false; r.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }
  msg(head); say(stars >= 2 ? `${X.praise()} ${head}` : head);
}

export const CHACT = { chListen: listen, chStep: step, chPlay: playAlong };
