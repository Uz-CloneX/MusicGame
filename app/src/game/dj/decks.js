// Deka asosidagi uskunalar: DJ pulti (hammasi bitta korpusda: ekran, 2 deka, mikser), DJ mikser, vinil pleyer.
import { engine, getEngine, setXf, setCurve, setMaster, setSplit, fxSet, fxTick, FX_TYPES, FX_BEATS, masterLevel, playData, samplerVol, recStart, recStop, recSec, stopAll } from '../../lib/dj/engine.js';
import * as M from '../../lib/dj/math.js';
import { STYLES, TRACK_IDS, renderTrack, renderBank, SAMPLER_BANKS } from '../../lib/dj/music.js';
import { defCtl, setCtl, ctl, knob, fader, btn, lit } from './controls.js';

const S = { kind: null, sel: 0, mode: { A: 'hot', B: 'hot' }, shift: { A: false, B: false }, loading: {}, raf: 0, bank: null, over: {}, rec: false, fxi: 0, fbi: 2, ovImg: {}, scrub: null, vin: null, msg: '' };
export const DS = S;
const HOT_COL = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#ec407a'];
const LOOP_PADS = [1 / 4, 1 / 2, 1, 2, 4, 8, 16, 32];
const JUMP_PADS = [-1, 1, -2, 2, -4, 4, -8, 8];
const MODES = [['hot', 'HOT CUE'], ['loop', 'BEAT LOOP'], ['roll', 'ROLL'], ['jump', 'BEAT JUMP'], ['samp', 'SAMPLER']];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const E = () => getEngine();
const rpmMul = () => (S.kind === 'vinil' && S.vin?.rpm === 45 ? 45 / 33.333 : 1);

/* ---------------- boshqaruvlar roʻyxati ---------------- */
function defineControls() {
  const e = E();
  for (const d of ['A', 'B']) {
    const ch = e.ch[d], deck = e.decks[d];
    const dbf = v => `${M.eqDb(v) <= -59 ? 'oʻchiq (kill)' : (M.eqDb(v) > 0 ? '+' : '') + M.eqDb(v).toFixed(1) + ' dB'}`;
    defCtl(`${d}.trim`, { def: 0, snap: 0, fmt: v => `${(v * 12).toFixed(1)} dB`, set: v => ch.set('trim', v) });
    for (const k of ['hi', 'mid', 'lo']) defCtl(`${d}.${k}`, { def: 0, snap: 0, fmt: dbf, set: v => ch.set(k, v) });
    defCtl(`${d}.filter`, { def: 0, snap: 0, fmt: v => (Math.abs(v) < 0.04 ? 'oʻchiq' : v < 0 ? `past oʻtkazuvchi ${Math.round(M.filterHz(v).lp)} Gs` : `yuqori oʻtkazuvchi ${Math.round(M.filterHz(v).hp)} Gs`), set: v => ch.set('filter', v) });
    defCtl(`${d}.vol`, { min: 0, max: 1, def: 0.8, v: ch.v.vol, step: 0.04, fmt: v => `${Math.round(v * 100)}%`, set: v => ch.set('vol', v) });
    defCtl(`${d}.tempo`, { def: 0, snap: 0, step: 0.02, v: M.faderFromTempo(deck.tempo, deck.range), fmt: v => { const p = (M.tempoFromFader(v, deck.range) - 1) * 100; return `${p >= 0 ? '+' : ''}${p.toFixed(2)}%`; }, set: v => { deck.setTempo(M.tempoFromFader(v, deck.range) * rpmMul()); deck.synced = false; } });
  }
  defCtl('xf', { min: 0, max: 1, def: 0.5, v: e.xf, snap: 0.5, step: 0.04, fmt: v => (v < 0.02 ? 'faqat A' : v > 0.98 ? 'faqat B' : `A ${Math.round((1 - v) * 100)}% · B ${Math.round(v * 100)}%`), set: setXf });
  defCtl('master', { min: 0, max: 1, def: 0.8, step: 0.04, fmt: v => `${Math.round(v * 100)}%`, set: setMaster });
  defCtl('samp', { min: 0, max: 1, def: 0.8, step: 0.04, fmt: v => `${Math.round(v * 100)}%`, set: samplerVol });
  defCtl('fxd', { min: 0, max: 1, def: 0.5, step: 0.04, fmt: v => `${Math.round(v * 100)}%`, set: v => fxSet({ depth: v }) });
}

/* ---------------- HTML qismlari ---------------- */
const vu = id => `<div class="vu" data-vu="${id}" aria-hidden="true">${'<i></i>'.repeat(15)}</div>`;
function deckHtml(d, opts = {}) {
  const side = d === 'A' ? 'l' : 'r';
  return `<section class="deck deck-${side}" aria-label="${d} deka">
    <div class="dtop">${btn('shift', d, 'SHIFT', 'sm', true, `${d}: SHIFT (bosib turing)`)}${btn('key', d, 'KEY LOCK', 'sm', false, `${d}: ohangni saqlash (key lock)`)}${btn('slip', d, 'SLIP', 'sm')}${btn('vinyl', d, 'VINYL', 'sm lit', false, `${d}: vinil rejimi (jog ustidan scratch)`)}${btn('rev', d, 'REV', 'sm', false, `${d}: orqaga chalish`)}${btn('quant', d, 'Q', 'sm lit', false, `${d}: kvantlash (zarbga tortish)`)}${btn('range', d, '±10%', 'sm', false, `${d}: tempo diapazoni (±6/10/16% yoki WIDE ±50%)`)}</div>
    <div class="dmid">
      <div class="jogw"><div class="jog" data-jog="${d}" aria-label="${d} jog gʻildiragi: ustidan aylantiring — scratch, chetidan — tempo turtkisi"><div class="jring"></div><div class="jplate"><i class="jmark"></i></div><div class="jscreen"><b data-jbpm="${d}">—</b><small data-jtime="${d}">0:00.0</small><small data-jkey="${d}"></small></div></div></div>
      ${fader(`${d}.tempo`, 'TEMPO', `${d}: tempo feyderi (pastga — tezroq)`, 'v', 'tempo')}
    </div>
    <div class="dloop">${btn('loopin', d, 'IN', 'sm', false, `${d}: halqa boshi (LOOP IN)`)}${btn('loopout', d, 'OUT', 'sm', false, `${d}: halqa oxiri (LOOP OUT)`)}${btn('auto4', d, '4 BEAT', 'sm', false, `${d}: 4 zarblik halqa`)}${btn('half', d, '½×', 'sm', false, `${d}: halqani qisqartirish`)}${btn('dbl', d, '2×', 'sm', false, `${d}: halqani uzaytirish`)}${btn('reloop', d, 'RELOOP', 'sm', false, `${d}: halqaga qaytish / chiqish`)}</div>
    <div class="dmodes" role="group" aria-label="${d}: padlar rejimi">${MODES.map(([m, n]) => btn('mode', `${d}:${m}`, n, `sm mode${m === 'hot' ? ' lit' : ''}`)).join('')}</div>
    <div class="dpads">${Array.from({ length: 8 }, (_, i) => btn('pad', `${d}:${i}`, `<span>${i + 1}</span>`, 'dpad', true, `${d}: pad ${i + 1}`)).join('')}</div>
    <div class="dtrans">${btn('cue', d, 'CUE', 'round cue', true, `${d}: CUE`)}${btn('play', d, '▶ ❚❚', 'round dplay', false, `${d}: chalish / pauza`)}${btn('sync', d, 'SYNC', 'sm sync', false, `${d}: tempo va zarbni boshqa deka bilan tenglashtirish`)}${opts.load === false ? '' : btn('load', d, `LOAD ${d}`, 'sm load', false, `Tanlangan trekni ${d} dekaga yuklash`)}</div>
  </section>`;
}
function chHtml(d) {
  return `<div class="mch" aria-label="${d} kanal">
    ${knob(`${d}.trim`, 'TRIM', `${d}: kirish kuchi (trim)`, 'sm')}${knob(`${d}.hi`, 'HI', `${d}: yuqori chastotalar`)}${knob(`${d}.mid`, 'MID', `${d}: oʻrta chastotalar`)}${knob(`${d}.lo`, 'LOW', `${d}: past chastotalar (bas)`)}${knob(`${d}.filter`, 'FILTER', `${d}: filtr (chapga — boʻgʻiq, oʻngga — ingichka)`, 'filt')}
    ${btn('chcue', d, '🎧 CUE', 'sm chcue', false, `${d}: quloqchinda tinglash`)}
    <div class="mvol">${vu(d)}${fader(`${d}.vol`, d, `${d}: kanal feyderi`)}</div></div>`;
}
function mixerHtml() {
  return `<section class="mixer" aria-label="Mikser">
    <div class="mrow">${chHtml('A')}
      <div class="mcenter">${knob('master', 'MASTER', 'Umumiy ovoz (master)')}<div class="mvu">${vu('M')}</div>${knob('samp', 'SAMPLER', 'Sempler ovozi', 'sm')}
        ${btn('split', '', 'SPLIT', 'sm', false, 'Quloqchin: chap — CUE, oʻng — master')}
        <div class="fxbox"><b>BEAT FX</b><div class="fxsel">${btn('fxt', '-1', '◀', 'xs', false, 'Oldingi effekt')}<output data-fxname>ECHO</output>${btn('fxt', '1', '▶', 'xs', false, 'Keyingi effekt')}</div>
          <div class="fxsel">${btn('fxb', '-1', '◀', 'xs', false, 'Kamroq zarb')}<output data-fxbeat>3/4</output>${btn('fxb', '1', '▶', 'xs', false, 'Koʻproq zarb')}</div>
          <div class="fxch" role="group" aria-label="Effekt kanali">${btn('fxc', 'A', 'A', 'xs')}${btn('fxc', 'M', 'M', 'xs lit')}${btn('fxc', 'B', 'B', 'xs')}</div>
          ${knob('fxd', 'LEVEL/DEPTH', 'Effekt kuchi', 'sm')}${btn('fxon', '', 'ON', 'fxon', false, 'Effektni yoqish')}</div>
        ${btn('rec', '', '● REC', 'sm rec', false, 'Miksni yozib olish')}<output class="rect" data-rect></output></div>
      ${chHtml('B')}</div>
    <div class="xrow">${btn('curve', '', 'CURVE', 'xs', false, 'Krossfeyder egri chizigʻi')}${fader('xf', '', 'Krossfeyder: chapga — A, oʻngga — B', 'h', 'xf')}<span class="mut small">A ◀ ▶ B</span></div>
  </section>`;
}
function screenHtml(lib = true) {
  const row = (id, i) => { const st = STYLES[id], c = M.camelot(st.key); return `<tr data-dj="sel" data-d="${i}" class="${i === S.sel ? 'lsel' : ''}" tabindex="0" aria-selected="${i === S.sel}"><td><i class="tcol" style="background:${st.color}"></i>${esc(st.n)}</td><td>${st.genre}</td><td>${st.bpm.toFixed(1)}</td><td><span class="kc" data-kc="${id}">${c}</span></td></tr>`; };
  return `<section class="scr" aria-label="Ekran">
    ${['A', 'B'].map(d => `<div class="wv"><div class="winfo"><b data-tname="${d}">${d}: trek yuklanmagan</b><span data-tbpm="${d}"></span><span data-ttime="${d}"></span><span class="tl" data-tl="${d}"></span></div><canvas class="wz" data-wz="${d}" height="70"></canvas><canvas class="wo" data-wo="${d}" height="22" aria-label="${d}: trek xaritasi — bosib, kerakli joyga oʻting"></canvas></div>`).join('')}
    ${lib ? `<div class="lib"><table><thead><tr><th>Trek</th><th>Janr</th><th>BPM</th><th>Kalit</th></tr></thead><tbody>${TRACK_IDS.map(row).join('')}</tbody></table><p class="mut small">Trekni tanlang va dekadagi <b>LOAD</b> tugmasini bosing. Yashil kalit — chalinayotgan trek bilan uygʻun (garmonik miks).</p></div>` : ''}
    <p class="djmsg" data-djmsg aria-live="polite"></p>
  </section>`;
}
/** DJ pulti — hammasi bitta korpusda (eng zamonaviy «all-in-one» tizim) */
export function pultHtml() {
  return `<div class="djdev pult" data-dev="djpult">${screenHtml(true)}<div class="pbody">${deckHtml('A')}${mixerHtml()}${deckHtml('B')}</div><div class="brand">MusicGame DJ-1 · 2-kanalli DJ tizimi</div></div>`;
}
/** DJ mikser: ikki kanal + effektlar; dekalar soddalashtirilgan */
export function mikserHtml(pairs) {
  const mini = d => `<div class="mdeck"><b>${d} deka</b>${btn('play', d, '▶ ❚❚', 'round dplay', false, `${d}: chalish / pauza`)}${btn('cue', d, 'CUE', 'round cue', true, `${d}: CUE`)}${btn('sync', d, 'SYNC', 'sm sync')}</div>`;
  return `<div class="djdev mix" data-dev="mikser">${screenHtml(false)}<div class="mbody">${mini('A')}${mixerHtml()}${mini('B')}</div>
    <div class="pairs" role="group" aria-label="Namuna treklar">${pairs.map((p, i) => btn('pair', String(i), `Namuna ${i + 1}: ${esc(STYLES[p[0]].n)} + ${esc(STYLES[p[1]].n)}`, 'sm')).join('')}</div><div class="brand">MusicGame DJM-2 · 2-kanalli DJ mikser</div></div>`;
}
/** Vinil pleyer: plastinka, tonarm, START/STOP, 33/45, pitch */
export function vinilHtml() {
  return `<div class="djdev vin" data-dev="vinil"><div class="plinth">
    <div class="platter" data-jog="A" aria-label="Plastinka: ushlab aylantiring — scratch"><div class="strobe"></div><div class="record"><div class="grooves"></div><div class="label" data-vlabel><b data-vname>—</b><small data-vrpm>33⅓ ayl/daq</small></div><i class="spindle"></i></div></div>
    <div class="tonearm" data-arm aria-hidden="true"><div class="base"></div><div class="arm"><i class="head"></i></div></div>
    <div class="vctl">${btn('vstart', 'A', 'START<br>STOP', 'startstop', false, 'START / STOP')}${btn('v33', 'A', '33', 'sm lit')}${btn('v45', 'A', '45', 'sm')}</div>
    <div class="vpitch">${fader('A.tempo', 'PITCH', 'Tezlik (pitch): pastga — tezroq', 'v', 'tempo')}${btn('vreset', 'A', 'RESET', 'xs', false, 'Tezlikni 0% ga qaytarish')}<output data-vpitch>0.0%</output></div>
    <div class="vneedle small">Ignani tushirish: pastdagi chiziqni bosing</div>
  </div><canvas class="wo" data-wo="A" height="26" aria-label="Plastinka xaritasi: bosib, ignani tushiring"></canvas>
  <div class="vrecs" role="group" aria-label="Plastinkalar">${['quyosh', 'doira', 'raqs'].map((id, i) => btn('vrec', id, `💿 Namuna ${i + 1}: ${esc(STYLES[id].n)}`, 'sm')).join('')}</div>
  <div class="vamp">${knob('master', 'OVOZ', 'Kuchaytirgich ovozi')}${btn('vbrake', 'A', 'TORMOZ', 'sm', false, 'Plastinkani keskin toʻxtatish (brake)')}</div><p class="djmsg" data-djmsg aria-live="polite"></p><div class="brand">MusicGame TT-12 · toʻgʻridan-toʻgʻri haydovchili vinil pleyer</div></div>`;
}

/* ---------------- holatlar va amallar ---------------- */
function msg(t) { S.msg = t; const el = document.querySelector('[data-djmsg]'); if (el) el.textContent = t; }
async function load(d, id) {
  const e = E(); if (!e) return;
  S.loading[d] = id; msg(`${d}: «${STYLES[id].n}» yuklanmoqda…`);
  document.querySelectorAll(`[data-tname="${d}"]`).forEach(el => { el.textContent = `${d}: yuklanmoqda…`; });
  try {
    const tr = await renderTrack(id);
    if (S.loading[d] !== id || !getEngine()) return;
    const deck = e.decks[d]; deck.load(tr);
    deck.setTempo(M.tempoFromFader(ctl(`${d}.tempo`)?.v ?? 0, deck.range) * rpmMul()); // vinil 45 ayl/daq'da qolsa — yangi plastinka ham 45 da
    S.ovImg[d] = null;
    document.querySelectorAll(`[data-tname="${d}"]`).forEach(el => { el.textContent = `${d}: ${tr.n}`; });
    msg(`${d}: «${tr.n}» tayyor — ${tr.bpm} BPM, ${tr.key} (${M.camelot(tr.key)})`);
    if (S.kind === 'vinil') { const l = document.querySelector('[data-vname]'); if (l) l.textContent = tr.n; const lb = document.querySelector('[data-vlabel]'); if (lb) lb.style.background = tr.color; }
    keyColors();
  } catch (err) { console.error(err); msg(`${d}: trek ochilmadi (${err?.message || err})`); return false; }
  finally { if (S.loading[d] === id) S.loading[d] = null; }
}
function keyColors() {
  const e = E(), m = e?.master(); const k = m?.track?.key;
  document.querySelectorAll('[data-kc]').forEach(el => el.classList.toggle('ok', !!k && M.harmonic(k, STYLES[el.dataset.kc].key)));
}
const other = d => E().decks[d === 'A' ? 'B' : 'A'];
async function samp(i) {
  S.bank ||= renderBank(1);
  try { const b = await S.bank; playData(b[i]); } catch { /* */ }
}
function setRange(d) {
  const deck = E().decks[d], i = (M.TEMPO_RANGES.indexOf(deck.range) + 1) % M.TEMPO_RANGES.length, r = M.TEMPO_RANGES[i];
  const t = deck.tempo; deck.setRange(r);
  setCtl(`${d}.tempo`, M.faderFromTempo(t, r), false);
  if (Math.abs(M.tempoFromFader(ctl(`${d}.tempo`).v, r) - t) > 1e-6) deck.setTempo(M.tempoFromFader(ctl(`${d}.tempo`).v, r));
  document.querySelectorAll(`[data-dj="range"][data-d="${d}"]`).forEach(b => { b.textContent = r === 50 ? 'WIDE' : `±${r}%`; });
}
function fxShow() {
  const f = E().fx, n = document.querySelector('[data-fxname]'), b = document.querySelector('[data-fxbeat]');
  if (n) n.textContent = FX_TYPES[S.fxi][1];
  if (b) b.textContent = FX_BEATS[S.fbi] === 0.75 ? '3/4' : M.loopLabel(FX_BEATS[S.fbi]);
  lit('[data-dj="fxon"]', f.on); document.querySelectorAll('[data-dj="fxc"]').forEach(x => x.classList.toggle('lit', x.dataset.d === f.target));
}
function download(blob) {
  const a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = `mening-miksim.${/mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm'}`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const VIN_ACTS = new Set(['vstart', 'v33', 'v45', 'vreset', 'vrec', 'vbrake']);
/** Tempo diapazoni yetmasa — kengroq diapazonga oʻtadi (±6 → ±10 → ±16 → WIDE), feyder holati yangilanadi */
function fitRange(d) {
  const deck = E().decks[d], need = Math.abs(deck.tempo - 1) * 100;
  if (need > deck.range) { deck.setRange(M.TEMPO_RANGES.find(r => r >= need) || 50); document.querySelectorAll(`[data-dj="range"][data-d="${d}"]`).forEach(b => { b.textContent = deck.range === 50 ? 'WIDE' : `±${deck.range}%`; }); }
  setCtl(`${d}.tempo`, M.faderFromTempo(deck.tempo, deck.range), false);
}
function doSync(d) { const deck = E().decks[d]; if (!deck.sync(other(d))) return false; fitRange(d); return true; }
export async function deckDown(act, arg, el) {
  const e = E(); if (!e) return false;
  const d = arg, deck = VIN_ACTS.has(act) ? e.decks.A : e.decks[d]; // vinil pleyer — bitta deka (A)
  switch (act) {
    case 'play': if (!deck.track) { msg(`${d}: avval trek yuklang`); return true; } deck.toggle(); return true;
    case 'cue': deck.cueDown(); return true;
    case 'sync': if (deck.synced) { deck.synced = false; return true; } if (!doSync(d)) msg('SYNC uchun ikkala dekaga ham trek yuklang'); return true;
    case 'load':
      // «Load lock» (haqiqiy pultlardagi kabi): efirda chalinayotgan dekaga trek yuklanmaydi — tomoshabinlar oldida musiqa uzilib qolmasin
      if (deck.playing && e.master() === deck) { msg(`${d} deka hozir chalinmoqda — avval ❚❚ pauza qiling yoki boshqa dekaga yuklang`); return true; }
      await load(d, TRACK_IDS[S.sel]); return true;
    case 'sel': S.sel = +arg; document.querySelectorAll('.lib tr[data-d]').forEach(r => { const on = +r.dataset.d === S.sel; r.classList.toggle('lsel', on); r.setAttribute('aria-selected', String(on)); }); return true;
    case 'shift': S.shift[d] = true; return true;
    case 'key': deck.setKey(!deck.keylock); return true;
    case 'slip': deck.setSlip(!deck.slip); return true;
    case 'vinyl': deck.vinyl = !deck.vinyl; return true;
    case 'rev': deck.setRev(!deck.rev); return true;
    case 'quant': deck.quant = !deck.quant; return true;
    case 'range': setRange(d); return true;
    case 'loopin': deck.loopIn(); return true;
    case 'loopout': deck.loopOut(); return true;
    case 'auto4': deck.autoLoop(4); return true;
    case 'half': deck.resize(0.5); return true;
    case 'dbl': deck.resize(2); return true;
    case 'reloop': deck.reloop(); return true;
    case 'mode': { const [dd, m] = arg.split(':'); S.mode[dd] = m; document.querySelectorAll(`[data-dj="mode"][data-d^="${dd}:"]`).forEach(b => b.classList.toggle('lit', b.dataset.d === arg)); return true; }
    case 'pad': {
      const [dd, si] = arg.split(':'), i = +si, dk = e.decks[dd], m = S.mode[dd];
      if (m === 'hot') dk.hotcue(i, S.shift[dd]);
      else if (m === 'loop') dk.autoLoop(LOOP_PADS[i]);
      else if (m === 'roll') dk.rollOn(LOOP_PADS[i] / 4);
      else if (m === 'jump') dk.beatJump(JUMP_PADS[i] * (S.shift[dd] ? 4 : 1));
      else if (m === 'samp') samp((dd === 'A' ? 0 : 8) + i);
      return true;
    }
    case 'chcue': e.ch[d].set('cue', !e.ch[d].v.cue); return true;
    case 'split': setSplit(!e.split); return true;
    case 'fxt': S.fxi = (S.fxi + +arg + FX_TYPES.length) % FX_TYPES.length; fxSet({ type: FX_TYPES[S.fxi][0] }); fxShow(); return true;
    case 'fxb': S.fbi = Math.max(0, Math.min(FX_BEATS.length - 1, S.fbi + +arg)); fxSet({ beats: FX_BEATS[S.fbi] }); fxShow(); return true;
    case 'fxc': fxSet({ target: arg }); fxShow(); return true;
    case 'fxon': fxSet({ on: !e.fx.on }); fxShow(); return true;
    case 'curve': setCurve(e.curve === 'smooth' ? 'sharp' : 'smooth'); el.textContent = e.curve === 'sharp' ? 'SCRATCH' : 'CURVE'; return true;
    case 'rec': await recToggle(); return true;
    case 'pair': { const p = S.pairs[+arg]; await Promise.all([load('A', p[0]), load('B', p[1])]); const a = e.decks.A, b = e.decks.B; if (a.track && b.track) { a.play(); b.play(); doSync('B'); setCtl('xf', 0.15); msg('Ikkala trek bir tempda chalinmoqda. Krossfeyderni A dan B ga sekin suring!'); } return true; }
    // vinil
    case 'vstart': if (!deck.track) { msg('Avval plastinka tanlang'); return true; } deck.motor(0.35, 0.9); deck.toggle(); return true;
    case 'v33': case 'v45': S.vin.rpm = act === 'v45' ? 45 : 33; deck.setTempo(M.tempoFromFader(ctl('A.tempo').v, deck.range) * rpmMul()); lit('[data-dj="v33"]', S.vin.rpm === 33); lit('[data-dj="v45"]', S.vin.rpm === 45); { const r = document.querySelector('[data-vrpm]'); if (r) r.textContent = S.vin.rpm === 45 ? '45 ayl/daq' : '33⅓ ayl/daq'; } return true;
    case 'vreset': setCtl('A.tempo', 0); return true;
    case 'vrec': deck.pause(); await load('A', arg); return true;
    case 'vbrake': deck.motor(0.35, 0.25); deck.pause(); setTimeout(() => { if (S.kind === 'vinil') deck.motor(0.35, 0.9); }, 400); return true; // tormozdan keyin odatiy sekin toʻxtash qaytadi
  }
  return false;
}
export function deckUp(act, arg) {
  const e = E(); if (!e) return;
  if (act === 'cue') e.decks[arg].cueUp();
  else if (act === 'shift') S.shift[arg] = false;
  else if (act === 'pad') { const [dd] = arg.split(':'); if (S.mode[dd] === 'roll') e.decks[dd].rollOff(); }
}

/* ---------------- jog gʻildiragi: ustidan — scratch, chetidan — tempo turtkisi (nudge) ---------------- */
export const jog = {
  down(el, ev) {
    const e = E(), d = el.dataset.jog, deck = e?.decks[d]; if (!deck?.track) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, rr = Math.hypot(ev.clientX - cx, ev.clientY - cy) / (r.width / 2);
    const top = (deck.vinyl || S.kind === 'vinil') && rr < 0.8;
    S.scrub = { d, cx, cy, a: Math.atan2(ev.clientY - cy, ev.clientX - cx), top, t: performance.now() };
    if (top) deck.touch(true);
    el.classList.add('touch');
  },
  move(el, ev) {
    const s = S.scrub; if (!s) return;
    const deck = E().decks[s.d], a = Math.atan2(ev.clientY - s.cy, ev.clientX - s.cx);
    let da = a - s.a; if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
    s.a = a;
    const sec = da / (2 * Math.PI) * 1.8; // bir aylanish = 1.8 s (33⅓ ayl/daq)
    if (s.top) deck.scratch(sec);
    else if (deck.playing) deck.bend(Math.max(-0.3, Math.min(0.3, da * 2)));
    else deck.seek(deck.pos() + sec * 0.5);
  },
  up(el) { const s = S.scrub; S.scrub = null; el.classList.remove('touch'); if (s?.top) E().decks[s.d].touch(false); }
};

/** MIDI jog: ushlash (jog ustidagi sensor) va aylantirish (nisbiy qadamlar). Ushlab aylantirilsa — scratch, chetidan — tempo turtkisi. */
export const jogMidi = {
  touch(d, on) {
    const e = E(), deck = e?.decks[d]; if (!deck) return;
    S.mtouch ||= {}; S.mtouch[d] = on;
    if (on && deck.track && (deck.vinyl || S.kind === 'vinil')) deck.touch(true); else if (!on) deck.touch(false);
    document.querySelectorAll(`[data-jog="${d}"]`).forEach(el => el.classList.toggle('touch', on));
  },
  turn(d, delta) {
    const deck = E()?.decks[d]; if (!deck?.track || !delta) return;
    const sec = delta * 0.0055; // ~330 qadam = bir aylanish (1.8 s)
    if (S.mtouch?.[d] && (deck.vinyl || S.kind === 'vinil')) deck.scratch(sec);
    else if (deck.playing) deck.bend(Math.max(-0.3, Math.min(0.3, delta * 0.02)));
    else deck.seek(deck.pos() + sec);
  }
};

/* ---------------- chizish (har kadrda) ---------------- */
function drawZoom(cv, deck) {
  const g = cv.getContext('2d'), W = cv.clientWidth | 0, H = cv.height;
  if (cv.width !== W && W > 0) cv.width = W;
  g.fillStyle = '#0b0b10'; g.fillRect(0, 0, cv.width, H);
  const tr = deck.track; if (!tr) return;
  const p = deck.pos(), span = 7, w = tr.wave, sr = tr.sr, hop = w.hop, mid = H / 2, c0 = cv.width / 2;
  const sp = 60 / tr.bpm, t0 = p - span / 2;
  if (deck.loop.on || deck.loop.b > deck.loop.a) { const x1 = c0 + (deck.loop.a - p) / span * cv.width, x2 = c0 + (deck.loop.b - p) / span * cv.width; g.fillStyle = deck.loop.on ? 'rgba(102,187,106,.28)' : 'rgba(158,158,158,.15)'; g.fillRect(x1, 0, x2 - x1, H); }
  for (let x = 0; x < cv.width; x++) {
    const t = t0 + x / cv.width * span; if (t < 0 || t > tr.dur) continue;
    const i = Math.floor(t * sr / hop), lo = w.lo[i] || 0, md = w.mid[i] || 0, hi = w.hi[i] || 0;
    const a = Math.min(mid, (lo + md + hi) * mid * 1.1), b = Math.min(mid, (md + hi) * mid * 1.2), c = Math.min(mid, hi * mid * 1.6);
    g.fillStyle = x < c0 ? '#1565c0' : '#1e88e5'; g.fillRect(x, mid - a, 1, a * 2);
    g.fillStyle = x < c0 ? '#c66a00' : '#ffa726'; g.fillRect(x, mid - b, 1, b * 2);
    g.fillStyle = '#f5f5f5'; g.fillRect(x, mid - c, 1, c * 2);
  }
  // zarb toʻri: har taktning birinchi zarbi — qizil
  const b0 = Math.ceil((t0 - tr.beat0) / sp);
  for (let b = b0; ; b++) { const t = tr.beat0 + b * sp, x = c0 + (t - p) / span * cv.width; if (x > cv.width) break; g.fillStyle = b % 4 ? 'rgba(255,255,255,.35)' : '#ff5252'; g.fillRect(Math.round(x), 0, 1, b % 4 ? 6 : 10); g.fillRect(Math.round(x), H - (b % 4 ? 6 : 10), 1, b % 4 ? 6 : 10); }
  deck.hot.forEach((h, i) => { if (h == null) return; const x = c0 + (h - p) / span * cv.width; if (x < -8 || x > cv.width + 8) return; g.fillStyle = HOT_COL[i]; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 7, 0); g.lineTo(x, 9); g.fill(); g.fillRect(x, 0, 1, H); });
  { const x = c0 + (deck.cue - p) / span * cv.width; g.fillStyle = '#ffeb3b'; g.beginPath(); g.moveTo(x - 6, H); g.lineTo(x + 6, H); g.lineTo(x, H - 8); g.fill(); }
  g.fillStyle = '#ff1744'; g.fillRect(c0 - 1, 0, 2, H);
}
function overview(d, tr, W, H) {
  const k = `${tr.id}:${W}:${H}`; if (S.ovImg[d]?.k === k) return S.ovImg[d].c;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), w = tr.wave, n = w.lo.length;
  for (let x = 0; x < W; x++) {
    const i0 = Math.floor(x / W * n), i1 = Math.max(i0 + 1, Math.floor((x + 1) / W * n)); let lo = 0, md = 0, hi = 0;
    for (let i = i0; i < i1; i++) { lo = Math.max(lo, w.lo[i]); md = Math.max(md, w.mid[i]); hi = Math.max(hi, w.hi[i]); }
    const a = Math.min(H / 2, (lo + md + hi) * H * 0.55), b = Math.min(H / 2, (md + hi) * H * 0.6);
    g.fillStyle = '#1e88e5'; g.fillRect(x, H / 2 - a, 1, a * 2); g.fillStyle = '#ffa726'; g.fillRect(x, H / 2 - b, 1, b * 2);
  }
  S.ovImg[d] = { k, c };
  return c;
}
function drawOver(cv, deck, d) {
  const g = cv.getContext('2d'), W = cv.clientWidth | 0, H = cv.height;
  if (cv.width !== W && W > 0) cv.width = W;
  g.fillStyle = '#121218'; g.fillRect(0, 0, cv.width, H);
  const tr = deck.track; if (!tr || !cv.width) return;
  g.drawImage(overview(d, tr, cv.width, H), 0, 0);
  const x = deck.pos() / tr.dur * cv.width;
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, x, H);
  (tr.sections || []).forEach(([b]) => { const sx = b * 60 / tr.bpm / tr.dur * cv.width; g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(sx, 0, 1, H); });
  deck.hot.forEach((h, i) => { if (h != null) { g.fillStyle = HOT_COL[i]; g.fillRect(h / tr.dur * cv.width - 1, 0, 3, 5); } });
  g.fillStyle = '#ff1744'; g.fillRect(x - 1, 0, 2, H);
}
let VUL = {};
function drawVu(id, level) {
  const el = document.querySelector(`[data-vu="${id}"]`); if (!el) return;
  const db = 20 * Math.log10(level + 1e-6), n = Math.max(0, Math.min(15, Math.round((db + 36) / 36 * 15)));
  const prev = VUL[id] ?? 0, v = n >= prev ? n : Math.max(n, prev - 0.6); VUL[id] = v;
  const k = Math.round(v); if (el.dataset.n === String(k)) return; el.dataset.n = k;
  [...el.children].forEach((s, i) => s.classList.toggle('on', 14 - i < k));
}
export function frame() {
  const e = E(); if (!e) return;
  fxTick();
  for (const d of ['A', 'B']) {
    const deck = e.decks[d], tr = deck.track;
    // SYNC yoqilgan: boshqa deka (master) tempo oʻzgartirsa — ergashadi
    if (deck.synced && tr) { const o = other(d); if (o.track && e.master() === o) { const t = M.syncTempo(tr.bpm, o.bpm()); if (Math.abs(t - deck.tempo) > 1e-4) { deck.setTempo(t); fitRange(d); } } }
    const cz = document.querySelector(`[data-wz="${d}"]`); if (cz) drawZoom(cz, deck);
    const co = document.querySelector(`[data-wo="${d}"]`); if (co) drawOver(co, deck, d);
    const p = deck.pos(), rem = tr ? tr.dur - p : 0;
    const set = (sel, t) => { const el = document.querySelector(sel); if (el && el.textContent !== t) el.textContent = t; };
    set(`[data-jbpm="${d}"]`, tr ? deck.bpm().toFixed(1) : '—');
    set(`[data-jtime="${d}"]`, tr ? `−${M.fmtTime(rem)}` : '0:00.0');
    set(`[data-jkey="${d}"]`, tr ? `${deck.keylock ? '🔒 ' : ''}${tr.key}` : '');
    set(`[data-tbpm="${d}"]`, tr ? `${deck.bpm().toFixed(1)} BPM (${((deck.tempo - 1) * 100).toFixed(1)}%)` : '');
    set(`[data-ttime="${d}"]`, tr ? `${M.fmtTime(p)} / −${M.fmtTime(rem)}` : '');
    set(`[data-tl="${d}"]`, tr ? [deck.synced ? 'SYNC' : '', e.master() === deck && deck.playing ? 'MASTER' : '', deck.loop.on ? `LOOP ${M.loopLabel(deck.loop.beats)}` : '', deck.slip ? 'SLIP' : ''].filter(Boolean).join(' · ') : '');
    // jog / plastinka aylanishi: 33⅓ ayl/daq — 200° sekundiga
    const ang = (p * 200) % 360;
    document.querySelectorAll(`[data-jog="${d}"] .jplate, [data-jog="${d}"] .record`).forEach(el => { el.style.transform = `rotate(${ang.toFixed(1)}deg)`; });
    // tugmalar holati
    lit(`[data-dj="play"][data-d="${d}"]`, deck.playing || deck.preview);
    lit(`[data-dj="cue"][data-d="${d}"]`, !deck.playing && tr && Math.abs(p - deck.cue) < 0.05);
    lit(`[data-dj="sync"][data-d="${d}"]`, deck.synced); lit(`[data-dj="key"][data-d="${d}"]`, deck.keylock); lit(`[data-dj="slip"][data-d="${d}"]`, deck.slip);
    lit(`[data-dj="vinyl"][data-d="${d}"]`, deck.vinyl); lit(`[data-dj="rev"][data-d="${d}"]`, deck.rev); lit(`[data-dj="quant"][data-d="${d}"]`, deck.quant);
    lit(`[data-dj="reloop"][data-d="${d}"], [data-dj="auto4"][data-d="${d}"]`, deck.loop.on); lit(`[data-dj="loopin"][data-d="${d}"]`, deck.loopPending || deck.loop.on);
    lit(`[data-dj="chcue"][data-d="${d}"]`, e.ch[d].v.cue);
    lit(`[data-dj="vstart"][data-d="${d}"]`, deck.playing);
    // padlar
    const m = S.mode[d];
    document.querySelectorAll(`[data-dj="pad"][data-d^="${d}:"]`).forEach(b => {
      const i = +b.dataset.d.split(':')[1];
      let c = '', on = false;
      if (m === 'hot') { c = deck.hot[i] != null ? HOT_COL[i] : ''; on = c !== ''; }
      else if (m === 'loop' || m === 'roll') { c = m === 'loop' ? '#66bb6a' : '#26c6da'; on = deck.loop.on && Math.abs(deck.loop.beats - (m === 'roll' ? LOOP_PADS[i] / 4 : LOOP_PADS[i])) < 1e-6; b.querySelector('span').textContent = M.loopLabel(m === 'roll' ? LOOP_PADS[i] / 4 : LOOP_PADS[i]); }
      else if (m === 'jump') { c = '#ab47bc'; on = true; b.querySelector('span').textContent = `${JUMP_PADS[i] > 0 ? '+' : ''}${JUMP_PADS[i]}`; }
      else { c = SAMPLER_BANKS[1][1][(d === 'A' ? 0 : 8) + i][1]; on = true; b.querySelector('span').textContent = SAMPLER_BANKS[1][1][(d === 'A' ? 0 : 8) + i][0]; }
      if (m === 'hot') b.querySelector('span').textContent = String(i + 1);
      b.style.setProperty('--pc', c || '#2a2a33'); b.classList.toggle('lit', on);
    });
    drawVu(d, e.ch[d].level());
  }
  drawVu('M', masterLevel());
  lit('[data-dj="split"]', e.split); lit('[data-dj="rec"]', S.rec);
  const rt = document.querySelector('[data-rect]'); if (rt) rt.textContent = S.rec ? M.fmtTime(recSec()).replace(/\.\d$/, '') : '';
  if (S.kind === 'vinil') {
    const deck = e.decks.A, tr = deck.track, arm = document.querySelector('[data-arm] .arm');
    if (arm) arm.style.transform = `rotate(${(tr && (deck.playing || deck.pos() > 0.05) ? 19 + deck.pos() / tr.dur * 18 : 0).toFixed(2)}deg)`;
    const vp = document.querySelector('[data-vpitch]'); if (vp) { const t = (M.tempoFromFader(ctl('A.tempo').v, deck.range) - 1) * 100; vp.textContent = `${t >= 0 ? '+' : ''}${t.toFixed(1)}%`; }
  }
}
export function overviewSeek(ev) {
  const cv = ev.target.closest?.('canvas[data-wo]'); if (!cv) return false;
  const deck = E()?.decks[cv.dataset.wo]; if (!deck?.track) return true;
  const r = cv.getBoundingClientRect(); deck.seek((ev.clientX - r.left) / r.width * deck.track.dur);
  return true;
}

/* ---------------- sahifaga oʻrnatish ---------------- */
export async function mountDecks(kind, host) {
  await engine();
  stopAll();
  S.kind = kind; S.ovImg = {}; S.bank = null; VUL = {}; S.loading = {};
  // pad rejimi, SHIFT va tanlangan trek ham boshlangʻich holatga (aks holda tugma «HOT CUE» koʻrsatadi, padlar esa eski rejimda ishlaydi)
  S.mode = { A: 'hot', B: 'hot' }; S.shift = { A: false, B: false }; S.sel = 0; S.scrub = null;
  const e = E();
  // boshlangʻich holat: hamma tutqichlar markazda, krossfeyder oʻrtada
  for (const d of ['A', 'B']) { const ch = e.ch[d]; ['trim', 'hi', 'mid', 'lo', 'filter'].forEach(k => ch.set(k, 0)); ch.set('vol', 0.8); ch.set('cue', false); const dk = e.decks[d]; dk.setRange(kind === 'vinil' ? 8 : 10); dk.setTempo(1); dk.synced = false; dk.vinyl = true; dk.quant = true; if (dk.keylock) dk.setKey(false); if (dk.slip) dk.setSlip(false); if (dk.rev) dk.setRev(false); dk.motor(0, 0); dk.touch(false); }
  // vinil motori: START — sekin aylanib ketadi, STOP — sekin toʻxtaydi; CDJ (pult) — darhol
  if (kind === 'vinil') e.decks.A.motor(0.35, 0.9);
  setXf(kind === 'vinil' ? 0 : 0.5); setCurve('smooth'); setMaster(0.8); samplerVol(0.8);
  defineControls();
  if (kind === 'vinil') { S.vin = { rpm: 33 }; e.ch.A.set('vol', 1); }
  S.pairs = [['quyosh', 'raqs'], ['bayram', 'raqs'], ['doira', 'ertak']]; // tempi yaqin juftlar (±11% gacha)
  host.innerHTML = kind === 'djpult' ? pultHtml() : kind === 'mikser' ? mikserHtml(S.pairs) : vinilHtml();
  S.fxi = 0; S.fbi = 2; fxSet({ type: 'echo', beats: FX_BEATS[2], depth: 0.5, on: false, target: 'M' }); fxShow();
  // Treklar orqa fonda yuklanadi: uskuna darhol jonli (VU, tugmalar, ekran) — yuklanish tugashini kutib qotib turmaydi
  const mine = kind, live = () => S.kind === mine;
  S.boot = (async () => {
    if (kind === 'djpult') { await Promise.all([load('A', 'quyosh'), load('B', 'raqs')]); if (live() && e.decks.A.track && e.decks.B.track) msg('Ikkala dekada trek tayyor. ▶ ni bosing, keyin ikkinchi dekada SYNC va krossfeyder bilan aralashtiring!'); }
    else if (kind === 'vinil') { await load('A', 'quyosh'); if (live() && e.decks.A.track) msg('START/STOP — plastinkani aylantiradi. Plastinkani ushlab aylantirsangiz — scratch!'); }
    else msg('Pastdagi namunani tanlang: ikkala trek bir tempda chalinadi.');
  })();
}
export function unmountDecks() { S.kind = null; S.loading = {}; S.mtouch = {}; if (S.rec) { S.rec = false; recStop(); } stopAll(); }
/** Audio yozib olish (barcha uskunalarda): birinchi bosish — boshlaydi, ikkinchisi — toʻxtatib faylni yuklab beradi */
export async function recToggle(say = msg) {
  if (!S.rec) { if (recStart()) { S.rec = true; say('Yozib olinmoqda… Tugatgach, yana bosing — fayl yuklab olinadi.'); } else say('Bu brauzer yozib olishni qoʻllamaydi'); }
  else { S.rec = false; const b = await recStop(); if (b) { download(b); say('Yozuv yuklab olindi: «mening-miksim»'); } }
}
