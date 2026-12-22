// Shartli oʻyinlar (5-bosqich). Har birida bolaga koʻrinadigan shart bor (taskGoal) va «Avval oʻrganing» havolasi
// (learnOf) — topshiriq «Oʻrganish» boʻlimidagi dars bilan bogʻlanadi:
//   cmp   — «Qaysi biri?»: ikkita ovoz, qaysi biri balandroq / pastroq / tezroq / sekinroq / kuchliroq / uzunroq
//   beat  — «Zarbni ushla»: sanoqdan keyin metronom bilan birga tugmani bosish (kamida N ta zarb)
//   play  — «Kuyni chal»: darsdagi kuyning boshini chalish (koʻpi bilan N ta xato)
//   blitz — «Blits»: vaqt chegarasi bilan cholgʻuni ovozidan topish
import { INST, instArt } from '../lib/instruments.js';
import { playNote, playHit, loadSampleList, loadInstrument, hasSamples } from '../lib/instsound.js';
import { ac, stopAll, bell, osc, mf } from '../lib/audio.js';
import { SONG, fitShift } from '../lib/songs.js';
import { noteName } from '../lib/ranges.js';
import { CMP_K, INST_ALL, taskGoal, learnOf, beatNeed } from '../lib/content.js';
import { signature } from './uskunalar.js';

let X = null; // tasks2 bilan bir xil ctx: { R, render, markTime, pr, fbHtml, nextRow, esc }
export function initTasks3(ctx) { X = ctx; }
const T = () => X.R().st.tasks[X.R().step];
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="#fff"/></svg>';
const now = () => ac().currentTime;
const yes = () => bell(84, now() + 0.02, 0.25);
const no = () => osc(now() + 0.02, 'triangle', 220, 0.01, 0.3, 0.3, 150);
const rnd = n => (Math.random() * n) | 0;
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const live = (r0, step) => X.R() === r0 && r0.step === step;
const BASE = () => import.meta.env?.BASE_URL || '/';
let warmQ = Promise.resolve();
const warm = ids => { warmQ = warmQ.then(() => loadSampleList(BASE())).then(() => ids.reduce((p, id) => p.then(() => (hasSamples(id) ? loadInstrument(id) : null)).catch(() => { }), Promise.resolve())).catch(() => { }); };
export const T3 = new Set(['cmp', 'beat', 'play', 'blitz']);

/** Har qanday topshiriq kartochkasining yuqorisi: shart va «Avval oʻrganing» havolasi */
export function taskTop(t) {
  const g = taskGoal(t), l = learnOf(t);
  if (!g && !l) return '';
  return `<div class="tgoal">${g ? `<span class="tgc">🎯 <b>Shart:</b> ${X.esc(g)}</span>` : ''}${l ? `<a class="btn ghost sm tlearn" href="${X.esc(l)}" data-learn="1">📘 Avval oʻrganing</a>` : ''}</div>`;
}

/** Yangi topshiriqqa oʻtilganda (tasks2.prepTask chaqiradi) */
export function prep3(R, t) {
  clearTimers(R);
  if (t.type === 'cmp') { R.cr = cmpRounds(t); R.ci = 0; R.right = 0; R.heard = false; R.flash = null; }
  if (t.type === 'beat') { R.bt = null; warm([t.inst]); }
  if (t.type === 'play') { R.pl = playInit(t); warm([t.inst]); }
  if (t.type === 'blitz') { R.bz = null; warm(t.items); }
  if (t.type === 'cmp') warm([t.inst]);
}
export function answer3(R, t) {
  if (t.type === 'cmp') return { right: R.right | 0 };
  if (t.type === 'beat') return { hits: R.bt ? R.bt.hit.size : 0 };
  if (t.type === 'play') return { mistakes: R.pl?.miss | 0, done: !!R.pl?.done };
  if (t.type === 'blitz') return { right: R.bz?.right | 0 };
  return null;
}
function clearTimers(R) { (R.tm || []).forEach(clearTimeout); R.tm = []; }
const later = (R, f, ms) => { (R.tm ||= []).push(setTimeout(f, ms)); };
/** Natija: eng yaxshi urinish saqlanadi (shartni bajarguncha qayta urinish mumkin) */
function done(R, score, ok, fb) {
  X.markTime(); clearTimers(R);
  R.sc[R.step] = Math.max(R.sc[R.step] ?? 0, Math.round(score * 100) / 100);
  R.revealed = true; R.okR = ok; R.fb = fb;
  ok ? [72, 76, 79].forEach((m, i) => bell(m, now() + 0.05 + i * 0.12, 0.2)) : no();
}
const endRow = (act) => `<div class="row" style="margin-top:12px">${X.R().okR ? '<button class="btn tq" data-act="next">Keyingi →</button>' : `<button class="btn" data-act="${act}">Yana urinib koʻrish</button><button class="btn ghost" data-act="next">Keyingi →</button>`}</div>`;

/* =================== cmp: Qaysi biri? =================== */
function cmpRounds(t) {
  return Array.from({ length: t.n }, () => {
    const first = rnd(2); // qaysi ovoz «javob» boʻladi: 0 — birinchi, 1 — ikkinchi
    if (t.k === 'high' || t.k === 'low') {
      const lo = 55 + rnd(14), hi = lo + 3 + rnd(7), wantHigh = t.k === 'high';
      const ans = first, [a, b] = (wantHigh ? ans === 0 : ans === 1) ? [hi, lo] : [lo, hi];
      return { a, b, ans };
    }
    if (t.k === 'fast' || t.k === 'slow') { const fastFirst = t.k === 'fast' ? first === 0 : first === 1; return { a: fastFirst ? 0.17 : 0.4, b: fastFirst ? 0.4 : 0.17, ans: first, m: 60 + rnd(5) }; }
    if (t.k === 'loud') { const m = 60 + rnd(10); return { a: first === 0 ? 0.5 : 0.07, b: first === 0 ? 0.07 : 0.5, ans: first, m }; }
    const m = 62 + rnd(10); return { a: first === 0 ? 1.3 : 0.28, b: first === 0 ? 0.28 : 1.3, ans: first, m }; // long
  });
}
/** bitta ovozni chalish; davomiyligi (soniya) qaytariladi */
function cmpSound(t, r, which, t0) {
  const v = which ? r.b : r.a;
  if (t.k === 'high' || t.k === 'low') { const sh = fitShift(t.inst, [[r.a, 1], [r.b, 1]]) ?? 0; playNote(t.inst, v + sh, 0.7, t0, true); return 0.8; }
  if (t.k === 'fast' || t.k === 'slow') { const sh = fitShift(t.inst, [[r.m, 1], [r.m + 7, 1]]) ?? 0; [0, 4, 7, 4].forEach((d, i) => playNote(t.inst, r.m + d + sh, v * 0.9, t0 + i * v, true)); return v * 4; }
  if (t.k === 'loud') { osc(t0, 'triangle', mf(r.m), 0.01, 0.75, v); osc(t0, 'sine', mf(r.m + 12), 0.01, 0.5, v * 0.3); return 0.8; }
  osc(t0, 'triangle', mf(r.m), 0.02, v, 0.28); return v + 0.1; // long
}
function cmpPlay() {
  const R = X.R(), t = T(), r = R.cr[R.ci]; if (!r || R.revealed) return;
  stopAll(); const t0 = now() + 0.1, d1 = cmpSound(t, r, 0, t0), gap = 0.45, d2 = cmpSound(t, r, 1, t0 + d1 + gap);
  const r0 = R, step = R.step, hl = i => document.querySelectorAll('.cmpb').forEach((b, k) => b.classList.toggle('on', k === i));
  later(R, () => live(r0, step) && hl(0), 100);
  later(R, () => live(r0, step) && hl(1), (d1 + gap) * 1000 + 100);
  later(R, () => { if (!live(r0, step)) return; hl(-1); if (!R.heard) { R.heard = true; X.render(); } }, (d1 + gap + d2) * 1000 + 150);
}
export function vCmp(t) {
  const R = X.R(), n = t.n, r = R.cr[R.ci], lab = CMP_K[t.k], dn = R.revealed;
  const dots = R.cr.map((x, i) => `<i class="${x.res === true ? 'ok' : x.res === false ? 'no' : i === R.ci && !dn ? 'on' : ''}"></i>`).join('');
  const body = dn ? '' : `<div class="row"><button class="play" data-act="cmpPlay" aria-label="Ikkala ovozni tinglash">${PLAY}</button><span class="mut">${R.heard ? 'Yana tinglash mumkin.' : 'Avval tinglang: 1-ovoz, keyin 2-ovoz.'}</span></div>
  <div class="cmpopts">${[0, 1].map(i => `<button class="opt cmpb ${R.flash && R.flash.i === i ? (R.flash.ok ? 'ok' : 'no') : ''}" data-act="cmpAns" data-i="${i}" ${!R.heard || R.flash ? 'disabled' : ''}><span class="cmpn">${i + 1}</span><span>${i + 1}-ovoz ${X.esc(lab)}</span></button>`).join('')}</div>`;
  return `<div class="nround"><span class="mut">${dn ? 'Tugadi' : `${R.ci + 1} / ${n}-savol`} · toʻgʻri: <b>${R.right}</b> / ${t.need} kerak</span><span class="udots">${dots}</span></div>${r || dn ? body : ''}
  <div class="fb" aria-live="polite">${dn ? X.fbHtml() : R.flash ? (R.flash.ok ? X.esc(X.pr()) : `Javob: ${R.cr[R.ci].ans + 1}-ovoz ${X.esc(lab)} edi.`) : ''}</div>${dn ? endRow('cmpReset') : ''}`;
}
function cmpAns(b) {
  const R = X.R(), t = T(), i = +b.dataset.i, r = R.cr[R.ci]; if (R.revealed || R.flash || !R.heard) return;
  const ok = i === r.ans; r.res = ok; if (ok) R.right++;
  R.flash = { i, ok }; ok ? yes() : no(); X.render();
  const r0 = R, step = R.step;
  later(R, () => {
    if (!live(r0, step)) return;
    R.flash = null; R.ci++; R.heard = false;
    if (R.ci >= t.n) { const pass = R.right >= t.need; done(R, R.right / t.n, pass, pass ? `${X.pr()} ${t.n} tadan ${R.right} tasini topdingiz — shart bajarildi!` : `${t.n} tadan ${R.right} tasini topdingiz. Shart: kamida ${t.need} ta. Yana urinib koʻring!`); }
    X.render();
    if (R.ci < t.n) later(R, () => live(r0, step) && cmpPlay(), 350);
  }, ok ? 800 : 1500);
}

/* =================== beat: Zarbni ushla =================== */
const COUNT = 4;
export function vBeat(t) {
  const R = X.R(), B = R.bt, dn = R.revealed, need = beatNeed(t);
  const dots = Array.from({ length: t.n }, (_, i) => `<i class="${B?.hit.has(i) ? 'ok' : B && B.past > i ? 'no' : ''}"></i>`).join('');
  return `<p class="mut">${X.esc(INST[t.inst]?.n || '')} · ${t.bpm} zarb/daqiqa. «Boshlash»ni bosing: 4 ta sanoqdan keyin har bir zarbda katta tugmani bosing (yoki Probel tugmasini).</p>
  <div class="beatbox"><button class="beatpad" data-beat="1" aria-label="Zarb: bosing" ${B && !dn ? '' : 'disabled'}>${instArt(t.inst)}<span class="beatcnt" id="beatcnt" aria-live="off">${B && !dn ? '' : '●'}</span></button>
  <div><div class="udots beatdots">${dots}</div><p class="mut small">Ushlangan zarblar: <b id="beathits">${B ? B.hit.size : 0}</b> / ${need} kerak</p>
  ${dn ? '' : `<button class="btn tq" data-act="beatGo" ${B ? 'disabled' : ''}>${B ? 'Chalinmoqda…' : '▶ Boshlash'}</button>`}</div></div>
  <div class="fb" aria-live="polite">${dn ? X.fbHtml() : ''}</div>${dn ? endRow('beatReset') : ''}`;
}
function beatGo() {
  const R = X.R(), t = T(); if (R.bt || R.revealed) return;
  stopAll(); const spb = 60 / t.bpm, t0 = now() + 0.25, start = t0 + COUNT * spb;
  R.bt = { start, spb, hit: new Set(), past: 0, win: Math.max(0.12, Math.min(0.2, spb * 0.3)) };
  for (let i = 0; i < COUNT; i++) osc(t0 + i * spb, 'square', i === COUNT - 1 ? 1320 : 990, 0.002, 0.06, 0.18);
  for (let i = 0; i < t.n; i++) osc(start + i * spb, 'sine', 880, 0.002, 0.05, 0.12);
  X.render();
  const r0 = R, step = R.step, cnt = () => document.getElementById('beatcnt');
  for (let i = 0; i < COUNT; i++) later(R, () => { if (live(r0, step) && cnt()) cnt().textContent = String(COUNT - i); }, (t0 - now() + i * spb) * 1000);
  for (let i = 0; i < t.n; i++) later(R, () => {
    if (!live(r0, step)) return;
    const c = cnt(); if (c) c.textContent = String(i + 1);
    const pad = document.querySelector('.beatpad'); pad?.classList.add('tick'); setTimeout(() => pad?.classList.remove('tick'), 110);
  }, (start - now() + i * spb) * 1000);
  // har zarbdan keyin oyna yopilganda — oʻtkazib yuborilganini belgilash
  for (let i = 0; i < t.n; i++) later(R, () => { if (!live(r0, step) || !R.bt) return; R.bt.past = i + 1; const d = document.querySelectorAll('.beatdots i')[i]; if (d && !R.bt.hit.has(i)) d.className = 'no'; }, (start - now() + i * spb + R.bt.win) * 1000 + 20);
  later(R, () => {
    if (!live(r0, step)) return;
    const h = R.bt.hit.size, need = beatNeed(t), pass = h >= need;
    done(R, h / t.n, pass, pass ? `${X.pr()} ${t.n} ta zarbdan ${h} tasini ushladingiz!` : `${t.n} ta zarbdan ${h} tasini ushladingiz. Shart: kamida ${need} ta. Metronomni diqqat bilan tinglab, yana urinib koʻring!`);
    X.render();
  }, (start - now() + t.n * spb + R.bt.win) * 1000 + 150);
}
function beatTap() {
  const R = X.R(), B = R?.bt, t = R && T(); if (!B || R.revealed || t?.type !== 'beat') return;
  const tt = now(), k = Math.round((tt - B.start) / B.spb), off = Math.abs(tt - (B.start + k * B.spb));
  playHit(t.inst, INST[t.inst]?.hits?.[0]?.[0], tt + 0.005);
  const pad = document.querySelector('.beatpad'); pad?.classList.add('hit2'); setTimeout(() => pad?.classList.remove('hit2'), 120);
  if (k >= 0 && k < t.n && off <= B.win && !B.hit.has(k)) {
    B.hit.add(k);
    const d = document.querySelectorAll('.beatdots i')[k]; if (d) d.className = 'ok';
    const h = document.getElementById('beathits'); if (h) h.textContent = B.hit.size;
  }
}
addEventListener('pointerdown', e => { if (e.target.closest?.('[data-beat]') && !e.target.closest('[data-beat]').disabled) { e.preventDefault(); beatTap(); } });
addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && document.querySelector('.beatpad:not([disabled])') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !(e.target.closest?.('button') && !e.target.closest('[data-beat]'))) { if (e.repeat) return; e.preventDefault(); beatTap(); } });

/* =================== play: Kuyni chal =================== */
const PC_DEG = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
const KEY_COL = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa'];
function playInit(t) {
  const S = SONG[t.song] || SONG.yulduzcha, all = S.notes, sh = fitShift(t.inst, all) ?? 0;
  const notes = all.filter(n => n[0] != null).slice(0, t.len).map(([m, d]) => [m + sh, d]);
  return { notes, keys: keySet(notes.map(n => n[0])), i: 0, miss: 0, flash: null, done: false, bpm: S.bpm, name: S.n };
}
/** Klaviatura: kuy oraligʻidagi barcha oq notalar (kamida 7 ta) + kuydagi diyezlar — tugmani topish qiyinroq va haqiqiyroq */
const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);
function keySet(ms) {
  const lo = Math.min(...ms), hi = Math.max(...ms), set = new Set(ms);
  for (let m = lo; m <= hi; m++) if (WHITE.has(((m % 12) + 12) % 12)) set.add(m);
  let up = hi, dn = lo;
  const whites = () => [...set].filter(m => WHITE.has(((m % 12) + 12) % 12)).length;
  while (whites() < 7) { if (whites() % 2) { do up++; while (!WHITE.has(((up % 12) + 12) % 12)); set.add(up); } else { do dn--; while (!WHITE.has(((dn % 12) + 12) % 12)); set.add(dn); } }
  return [...set].sort((a, b) => a - b);
}
const keyLabel = (m, keys) => { const n = noteName(m), base = n.replace(/-?\d+$/, ''); return keys.filter(k => noteName(k).replace(/-?\d+$/, '') === base).length > 1 ? n : base; };
export function vPlay(t) {
  const R = X.R(), P = R.pl, dn = R.revealed;
  const chips = P.notes.map(([m], i) => `<span class="plc ${i < P.i ? 'ok' : i === P.i && !dn ? 'cur' : ''}">${X.esc(keyLabel(m, P.keys))}</span>`).join('');
  const keys = P.keys.map(m => { const pc = ((m % 12) + 12) % 12, deg = PC_DEG[pc]; return `<button class="plk ${P.flash?.m === m ? P.flash.ok ? 'ok' : 'no' : ''}" data-act="plKey" data-m="${m}" style="--kc:${deg == null ? '#546e7a' : KEY_COL[deg]}" ${dn ? 'disabled' : ''}><b>${X.esc(keyLabel(m, P.keys))}</b></button>`; }).join('');
  return `<p class="mut">«${X.esc(P.name)}» · ${X.esc(INST[t.inst]?.n || '')}. Yonib turgan notani pastdagi tugmalardan toping.</p>
  <div class="row"><button class="play" data-act="plListen" aria-label="Kuyni tinglash">${PLAY}</button><span class="mut">Kuyni tinglash</span><span class="plmiss">Xatolar: <b>${P.miss}</b> / ${t.miss} mumkin</span></div>
  <div class="plstrip">${chips}</div>${dn ? '' : `<div class="plkeys">${keys}</div>`}
  <div class="fb" aria-live="polite">${dn ? X.fbHtml() : ''}</div>${dn ? endRow('plReset') : ''}`;
}
function plKey(b) {
  const R = X.R(), t = T(), P = R.pl, m = +b.dataset.m; if (R.revealed || P.done) return;
  playNote(t.inst, m, 0.5, now() + 0.01, true);
  const want = P.notes[P.i][0], ok = m === want;
  if (ok) P.i++; else P.miss++;
  P.flash = { m, ok }; const r0 = R, step = R.step;
  later(R, () => { if (live(r0, step) && P.flash?.m === m) { P.flash = null; X.render(); } }, 350);
  if (P.i >= P.notes.length) {
    P.done = true; const pass = P.miss <= t.miss, score = pass ? 1 : Math.max(0, 1 - (P.miss - t.miss) / t.len);
    done(R, score, pass, pass ? `${X.pr()} Kuyni ${P.miss ? P.miss + ' ta xato bilan' : 'xatosiz'} chaldingiz — shart bajarildi!` : `Kuy tugadi, lekin xatolar ${P.miss} ta (koʻpi bilan ${t.miss} ta mumkin). «Avval oʻrganing» tugmasi bilan darsda mashq qiling!`);
  }
  X.render();
}
function plListen(b) {
  const R = X.R(), t = T(), P = R.pl; stopAll();
  const spb = 60 / P.bpm; let tt = now() + 0.1;
  P.notes.forEach(([m, d]) => { playNote(t.inst, m, d * spb * 0.9, tt, true); tt += d * spb; });
  b?.classList.add('on'); setTimeout(() => b?.classList.remove('on'), (tt - now()) * 1000);
}

/* =================== blitz =================== */
function bzRound(R, t) {
  const B = R.bz, id = B.order[B.i], others = shuffle(t.items.filter(k => k !== id)).slice(0, 2);
  B.opts = shuffle([id, ...others]); B.ans = null; B.t0 = performance.now();
  stopAll(); signature(id);
  const r0 = R, step = R.step, i = B.i;
  later(R, () => { if (live(r0, step) && B.i === i && B.ans == null) bzPick(-1); }, t.sec * 1000);
}
export function vBlitz(t) {
  const R = X.R(), B = R.bz, dn = R.revealed, n = t.items.length;
  if (!B) return `<p class="mut">${n} ta cholgʻu ovozi navbat bilan yangraydi. Har biriga <b>${t.sec} soniya</b> — vaqt tugaguncha rasmini bosing!</p><div class="row"><button class="btn tq" data-act="bzGo">▶ Blitsni boshlash</button></div>`;
  const dots = B.order.map((_, i) => `<i class="${B.res[i] === true ? 'ok' : B.res[i] === false ? 'no' : i === B.i && !dn ? 'on' : ''}"></i>`).join('');
  const cur = B.order[B.i];
  return `<div class="nround"><span class="mut">${dn ? 'Tugadi' : `${B.i + 1} / ${n}`} · toʻgʻri: <b>${B.right}</b> / ${t.need} kerak</span><span class="udots">${dots}</span></div>
  ${dn ? '' : `<div class="bzbar" role="progressbar" aria-label="Qolgan vaqt"><i style="animation-duration:${t.sec}s;animation-delay:-${Math.min(t.sec, (performance.now() - B.t0) / 1000).toFixed(2)}s" class="${B.ans == null ? 'run' : 'stop'}"></i></div>
  <div class="row"><button class="play" data-act="bzHear" aria-label="Yana tinglash">${PLAY}</button><span class="mut">Qaysi cholgʻu?</span></div>
  <div class="iopts">${B.opts.map((id, i) => { let c = ''; if (B.ans != null) { if (id === cur) c = 'ok'; else if (i === B.ans) c = 'no'; } return `<button class="opt iopt ${c}" data-act="bzAns" data-i="${i}" ${B.ans != null ? 'disabled' : ''}><span class="ipic">${instArt(id)}</span><span>${X.esc(INST_ALL[id] || id)}</span></button>`; }).join('')}</div>`}
  <div class="fb" aria-live="polite">${dn ? X.fbHtml() : B.ans === -1 ? `Vaqt tugadi! Bu ${X.esc(INST_ALL[cur])} edi.` : B.ans != null ? (B.opts[B.ans] === cur ? X.esc(X.pr()) : `Bu ${X.esc(INST_ALL[cur])} edi.`) : ''}</div>${dn ? endRow('bzReset') : ''}`;
}
function bzGo() { const R = X.R(), t = T(); R.bz = { order: shuffle(t.items), i: 0, right: 0, res: [] }; bzRound(R, t); X.render(); }
function bzPick(i) {
  const R = X.R(), t = T(), B = R.bz; if (!B || B.ans != null || R.revealed) return;
  clearTimers(R);
  const ok = i >= 0 && B.opts[i] === B.order[B.i]; B.ans = i; B.res[B.i] = ok; if (ok) B.right++;
  ok ? yes() : no(); X.render();
  const r0 = R, step = R.step;
  later(R, () => {
    if (!live(r0, step)) return;
    B.i++;
    if (B.i >= t.items.length) { const pass = B.right >= t.need; done(R, B.right / t.items.length, pass, pass ? `${X.pr()} ${t.items.length} tadan ${B.right} tasini oʻz vaqtida topdingiz!` : `${t.items.length} tadan ${B.right} tasini topdingiz. Shart: kamida ${t.need} ta. Yana urinib koʻring!`); X.render(); return; }
    bzRound(R, t); X.render();
  }, ok ? 900 : 1700);
}

export const T3ACT = {
  cmpPlay: () => cmpPlay(),
  cmpAns: b => cmpAns(b),
  cmpReset: () => { const R = X.R(), t = T(); prep3(R, t); R.revealed = false; R.tip = null; X.render(); cmpPlay(); },
  beatGo: () => beatGo(),
  beatReset: () => { const R = X.R(); clearTimers(R); R.bt = null; R.revealed = false; R.tip = null; X.render(); },
  plKey: b => plKey(b),
  plListen: b => plListen(b),
  plReset: () => { const R = X.R(), t = T(); R.pl = playInit(t); R.revealed = false; R.tip = null; X.render(); },
  bzGo: () => bzGo(),
  bzHear: () => { const B = X.R().bz; if (B && B.ans == null) { stopAll(); signature(B.order[B.i]); } },
  bzAns: b => bzPick(+b.dataset.i),
  bzReset: () => { const R = X.R(); clearTimers(R); R.bz = null; R.revealed = false; R.tip = null; X.render(); }
};
/** bekatdan chiqilganda (main.js route) taymerlarni toʻxtatish */
export function tasks3Stop(R) { if (R) clearTimers(R); }
