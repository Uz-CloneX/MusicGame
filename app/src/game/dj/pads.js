// Pad va qadamli uskunalar: sempler (MPC uslubi), drum-mashina (TR-808 uslubi), launchpad (klip-launcher).
// Hammasi bitta aniq soat (AudioContext.currentTime) bilan oldindan rejalashtiriladi (lookahead) — zarbdan chiqmaydi.
import { engine, getEngine, playData, setMaster, samplerVol, stopAll, toBuffer, recSec } from '../../lib/dj/engine.js';
import * as M from '../../lib/dj/math.js';
import { STYLES, PARTS, CLIP_BARS, renderClip, renderBank, SAMPLER_BANKS, DM_INST, render808 } from '../../lib/dj/music.js';
import { defCtl, setCtl, ctl, knob, fader, btn, lit } from './controls.js';

import { DS } from './decks.js';
import { ledOut } from './midi.js';
import { lpNote, LP_COL, LP_ON, LP_DIM } from '../../lib/dj/midimsg.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// audio yozib olish (master chiqish → fayl): barcha uskunalarda bir xil
const REC = btn('rec', '', '⏺ YOZIB OLISH', 'sm rec', false, 'Chalganingizni audio fayl qilib yozib olish') + '<output class="rect" data-rect></output>';
const P = { kind: null, timer: 0, msg: '' };
export const PS = P;
const now = () => getEngine().c.currentTime;
function msg(t) { P.msg = t; const el = document.querySelector('[data-djmsg]'); if (el) el.textContent = t; }
function flash(el, ms = 140) { if (!el) return; el.classList.add('dhit'); clearTimeout(el._ft); el._ft = setTimeout(() => el.classList.remove('dhit'), ms); }
const at = (t, fn) => { const d = Math.max(0, (t - now()) * 1000); setTimeout(fn, d); };

/* =====================================================================
   SEMPLER (MPC): 16 pad, 3 bank, sekvenser (REC/PLAY/STOP/ERASE), NOTE REPEAT, FULL LEVEL, metronom
   ===================================================================== */
// Namuna ketma-ketliklar (2 takt, 1/16 qadamlar): [qadam, pad]
const MPC_DEMOS = [
  ['Hip-hop', 0, 90, [[0, 0], [6, 0], [10, 0], [4, 1], [12, 1], ...[0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, 2]), [16, 0], [22, 0], [25, 0], [20, 1], [28, 1], ...[16, 18, 20, 22, 24, 26, 28, 30].map(s => [s, 2]), [30, 7]]],
  ['Lazer shou', 1, 120, [[0, 0], [16, 0], [4, 2], [12, 3], [8, 8], [20, 2], [24, 12], [28, 3], [30, 3], [6, 14], [22, 14]]],
  ['Doira usuli', 2, 100, [[0, 0], [3, 1], [6, 1], [8, 0], [10, 2], [12, 1], [14, 2], [16, 0], [19, 1], [22, 1], [24, 0], [26, 2], [28, 3], [30, 4], [0, 10], [16, 11]]]
];
const NR = [1 / 4, 1 / 8, 1 / 16, 1 / 32]; // note repeat oʻlchamlari (taktdan ulush)
function mpcHtml() {
  const pads = [12, 13, 14, 15, 8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3]; // MPC tartibi: 1-pad pastki chapda
  return `<div class="djdev mpc" data-dev="sempler">
   <div class="mpctop"><div class="lcd" aria-live="polite"><b data-mbank>BANK A · Baraban</b><span data-mseq>SEQ: boʻsh · 90 BPM · 2 takt</span><span data-mpad>PAD —</span></div>
    <div class="mknobs">${knob('m.tempo', 'TEMPO', 'Tempo (BPM)')}${knob('m.vol', 'VOLUME', 'Umumiy ovoz')}${knob('m.swing', 'SWING', 'Sving (qadamlarni kechiktirish)', 'sm')}</div></div>
   <div class="mpcmid"><div class="mside">
     <div class="mbanks" role="group" aria-label="Pad banklari">${SAMPLER_BANKS.map((b, i) => btn('mbank', String(i), `BANK ${'ABC'[i]}`, `sm${i ? '' : ' lit'}`, false, `Bank ${'ABC'[i]}: ${b[0]}`)).join('')}</div>
     <div class="mtrans">${btn('mrec', '', '● REC', 'sm rec', false, 'Yozib olish (chalish bilan birga)')}${btn('mover', '', 'OVER DUB', 'sm', false, 'Ustiga qoʻshib yozish')}${btn('mstop', '', '■ STOP', 'sm')}${btn('mplay', '', '▶ PLAY', 'sm dplay')}</div>
     <div class="mtrans">${btn('mnr', '', 'NOTE REPEAT', 'sm', false, 'Padni bosib tursangiz — zarbga takrorlanadi')}${btn('mnrs', '', '1/16', 'sm', false, 'Takrorlash oʻlchami')}${btn('mfull', '', 'FULL LEVEL', 'sm', false, 'Har doim toʻliq kuch bilan')}${btn('mmet', '', 'METRONOM', 'sm', false, 'Metronom')}</div>
     <div class="mtrans">${btn('merase', '', 'ERASE', 'sm', false, 'Ketma-ketlikni oʻchirish')}${btn('mq', '', 'Q 1/16', 'sm lit', false, 'Kvantlash (yozganda zarbga tortish)')}${REC}</div>
     <div class="mdemos" role="group" aria-label="Namuna ketma-ketliklar">${MPC_DEMOS.map((d, i) => btn('mdemo', String(i), `Namuna ${i + 1}: ${d[0]}`, 'sm')).join('')}</div>
   </div>
   <div class="mpads" role="group" aria-label="16 pad">${pads.map(i => btn('mpad', String(i), `<span>${i + 1}</span><small data-pn="${i}"></small>`, 'dpad mp', true, `Pad ${i + 1}`)).join('')}</div></div>
   <p class="djmsg" data-djmsg aria-live="polite"></p><div class="brand">MusicGame MPC-16 · sempler va sekvenser</div></div>`;
}
const MP = { bank: 0, bufs: null, seq: [], rec: false, over: false, play: false, nr: false, nrs: 2, full: false, met: false, q: true, t0: 0, next: 0, step: 0, held: new Map(), steps: 32 };
async function mpcBank(b) {
  MP.bank = b; MP.bufs = null;
  document.querySelectorAll('[data-dj="mbank"]').forEach(x => x.classList.toggle('lit', +x.dataset.d === b));
  const bk = SAMPLER_BANKS[b];
  document.querySelector('[data-mbank]').textContent = `BANK ${'ABC'[b]} · ${bk[0]}`;
  bk[1].forEach(([n, c], i) => { const el = document.querySelector(`[data-pn="${i}"]`); if (el) el.textContent = n; const p = el?.closest('button'); if (p) { p.style.setProperty('--pc', c); p.setAttribute('aria-label', `Pad ${i + 1}: ${n}`); } });
  msg('Padlar tayyorlanmoqda…');
  try { const bufs = await renderBank(b); if (MP.bank === b) { MP.bufs = bufs; msg(`${bk[0]} banki tayyor. Padlarni bosing!`); } } catch (e) { msg(`Bank ochilmadi: ${e?.message || e}`); }
}
const mpcBpm = () => Math.round(ctl('m.tempo').v);
const sp16 = () => 60 / mpcBpm() / 4;
function mpcHit(i, vel = 1, t = 0, bank = MP.bank) {
  const b = bank === MP.bank ? MP.bufs : null; if (!b?.[i]) return;
  playData(b[i], MP.full ? 0.95 : 0.95 * vel, t);
  const el = document.querySelector(`[data-dj="mpad"][data-d="${i}"]`);
  if (t > now() + 0.01) at(t, () => flash(el)); else flash(el);
  const pn = SAMPLER_BANKS[MP.bank][1][i][0]; const d = document.querySelector('[data-mpad]'); if (d) d.textContent = `PAD ${i + 1} · ${pn}`;
}
function mpcSeqText() { const el = document.querySelector('[data-mseq]'); if (el) el.textContent = `SEQ: ${MP.seq.length ? MP.seq.length + ' ta zarba' : 'boʻsh'} · ${mpcBpm()} BPM · 2 takt${MP.rec ? ' · ● REC' : MP.play ? ' · ▶' : ''}`; }
function mpcRecord(i, vel) {
  if (!(MP.rec || MP.over) || !MP.play) return;
  let s = (now() - MP.t0) / sp16(); s = ((MP.q ? Math.round(s) : Math.floor(s)) % MP.steps + MP.steps) % MP.steps;
  if (!MP.seq.some(e => e[0] === s && e[1] === i)) MP.seq.push([s, i, vel]);
  mpcSeqText();
}
function mpcTick() {
  if (!MP.play && !MP.nr) return;
  const horizon = now() + 0.12;
  while (MP.next < horizon) {
    const t = MP.next, s = MP.step % MP.steps, swing = ctl('m.swing').v;
    const st = t + (s % 2 ? swing * sp16() : 0);
    if (MP.play) {
      for (const [ss, i, v] of MP.seq) if (ss === s) mpcHit(i, v ?? 1, st);
      if (MP.met && s % 4 === 0) { const g = getEngine(), o = g.c.createOscillator(), a = g.c.createGain(); o.frequency.value = s % 16 === 0 ? 1600 : 1000; a.gain.setValueAtTime(0.25, st); a.gain.exponentialRampToValueAtTime(0.001, st + 0.05); o.connect(a).connect(g.samp); o.start(st); o.stop(st + 0.06); }
    }
    // NOTE REPEAT: bosib turilgan padlar tanlangan oʻlchamda takrorlanadi
    if (MP.nr) { const every = Math.max(1, Math.round(NR[MP.nrs] * 16)); const sub = NR[MP.nrs] < 1 / 16 ? 2 : 1; if (s % every === 0 || sub > 1) for (const [i] of MP.held) { for (let k = 0; k < sub; k++) { const tt = st + k * sp16() / sub; mpcHit(i, MP.held.get(i), tt); if (MP.rec || MP.over) { const ss = s; if (!MP.seq.some(e => e[0] === ss && e[1] === i)) MP.seq.push([ss, i, MP.held.get(i)]); } } } }
    MP.next += sp16(); MP.step++;
  }
  mpcSeqText();
}
function mpcStart() { if (MP.play) return; MP.play = true; MP.t0 = now() + 0.05; MP.next = MP.t0; MP.step = 0; lit('[data-dj="mplay"]', true); }
function mpcStop() { MP.play = false; MP.rec = false; MP.over = false; lit('[data-dj="mplay"]', false); lit('[data-dj="mrec"]', false); lit('[data-dj="mover"]', false); mpcSeqText(); }

/* =====================================================================
   DRUM-MASHINA (TR-808): 16 qadam, 10 cholgʻu, har biriga ovoz/tus/soʻnish, tempo, shuffle, accent, 3 naqsh
   ===================================================================== */
const DM_PRESETS = [
  ['Elektro', 118, { BD: '1000001000100000', SD: '0000100000001000', CH: '1010101010101010', OH: '0000000000000010', CP: '0000100000001000', CB: '0000000100000000' }],
  ['Hip-hop', 92, { BD: '1000000100100000', SD: '0000100000001001', CH: '1011101010111010', RS: '0001000000000100', OH: '0000001000000000', CY: '1000000000000000' }],
  ['Raqs (house)', 124, { BD: '1000100010001000', CP: '0000100000001000', CH: '0010001000100010', OH: '0010001000100010', LT: '0000000000010000', HT: '0000000000000100', CB: '1000000000000000' }]
];
const DM = { pat: {}, inst: 'BD', play: false, next: 0, step: 0, t0: 0, accent: '0000000000000000', bufs: {}, want: {}, mute: {} };
function dmHtml() {
  return `<div class="djdev tr" data-dev="drummashina">
   <div class="trtop"><div class="trlogo"><b>Rhythm Composer</b><small>MusicGame TR-16</small></div>
    <div class="trk">${knob('d.tempo', 'TEMPO', 'Tempo (BPM)')}${knob('d.shuffle', 'SHUFFLE', 'Shuffle (sakrash)', 'sm')}${knob('d.vol', 'VOLUME', 'Umumiy ovoz')}${knob('d.acc', 'ACCENT', 'Urgʻu kuchi', 'sm')}</div>
    <div class="lcd" aria-live="polite"><b data-dmlcd>BD · Katta baraban</b><span data-dmstep>— / 16</span></div></div>
   <div class="trinst" role="group" aria-label="Cholgʻular">${DM_INST.map(([k, n]) => `<div class="trcol">${knob(`d.${k}.lvl`, 'LEVEL', `${n}: ovoz`, 'xs')}${k === 'BD' || k === 'OH' ? knob(`d.${k}.dec`, 'DECAY', `${n}: soʻnish`, 'xs') : k === 'SD' || k === 'LT' || k === 'HT' ? knob(`d.${k}.tune`, 'TUNE', `${n}: tus`, 'xs') : '<div class="djk xs ph"></div>'}${btn('dmsel', k, `<b>${k}</b><small>${esc(n)}</small>`, `trsel${k === 'BD' ? ' lit' : ''}`, false, `${n} tanlash`)}${btn('dmmute', k, 'M', 'xs', false, `${n}: oʻchirish (mute)`)}</div>`).join('')}${`<div class="trcol">${btn('dmsel', 'AC', '<b>AC</b><small>Urgʻu</small>', 'trsel', false, 'Urgʻu (accent) qadamlari')}</div>`}</div>
   <div class="trsteps" role="group" aria-label="16 qadam">${Array.from({ length: 16 }, (_, i) => btn('dmstep', String(i), `<i></i><small>${i + 1}</small>`, `step g${Math.floor(i / 4)}`, false, `Qadam ${i + 1}`)).join('')}</div>
   <div class="trbot">${btn('dmplay', '', 'START / STOP', 'startstop', false, 'START / STOP')}${btn('dmclear', '', 'CLEAR', 'sm', false, 'Tanlangan cholgʻu qadamlarini tozalash')}${btn('dmclearall', '', 'CLEAR ALL', 'sm', false, 'Hammasini tozalash')}${REC}
    <div class="mdemos" role="group" aria-label="Namuna naqshlar">${DM_PRESETS.map((p, i) => btn('dmpre', String(i), `Namuna ${i + 1}: ${p[0]}`, 'sm')).join('')}</div></div>
   <p class="djmsg" data-djmsg aria-live="polite"></p></div>`;
}
const dmName = k => (k === 'AC' ? 'Urgʻu (accent)' : DM_INST.find(x => x[0] === k)[1]);
function dmShow() {
  const row = DM.inst === 'AC' ? DM.accent : DM.pat[DM.inst] || '0'.repeat(16);
  document.querySelectorAll('[data-dj="dmstep"]').forEach(b => { const on = row[+b.dataset.d] === '1'; b.classList.toggle('lit', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll('[data-dj="dmsel"]').forEach(b => { b.classList.toggle('lit', b.dataset.d === DM.inst); b.classList.toggle('has', b.dataset.d !== 'AC' && (DM.pat[b.dataset.d] || '').includes('1')); });
  document.querySelectorAll('[data-dj="dmmute"]').forEach(b => b.classList.toggle('lit', !!DM.mute[b.dataset.d]));
  const l = document.querySelector('[data-dmlcd]'); if (l) l.textContent = `${DM.inst} · ${dmName(DM.inst)}`;
}
async function dmBuf(k) {
  const tune = ctl(`d.${k}.tune`)?.v ?? 0, dec = ctl(`d.${k}.dec`)?.v ?? 0.5, key = `${k}:${tune}:${dec}`;
  if (DM.bufs[k]?.key === key) return DM.bufs[k].d;
  DM.want[k] = key;
  const d = await render808(k, Math.round(tune), Math.round(dec * 10) / 10);
  // tutqich tez burilganda eski (kechikib tugagan) ovoz yangisining ustiga yozilmasin
  if (DM.want[k] === key || !DM.bufs[k]) DM.bufs[k] = { key, d };
  return d;
}
function dmHit(k, t = 0, acc = false) {
  if (DM.mute[k]) return;
  const b = DM.bufs[k]; if (!b) { dmBuf(k); return; }
  const lvl = ctl(`d.${k}.lvl`).v, a = acc ? 1 + ctl('d.acc').v * 0.6 : 1;
  playData(b.d, 0.85 * lvl * a, t);
}
function dmTick() {
  if (!DM.play) return;
  const bpm = Math.round(ctl('d.tempo').v), s16 = 60 / bpm / 4, horizon = now() + 0.12;
  while (DM.next < horizon) {
    const s = DM.step % 16, sh = ctl('d.shuffle').v, t = DM.next + (s % 2 ? sh * s16 * 0.66 : 0), acc = DM.accent[s] === '1';
    for (const [k] of DM_INST) if ((DM.pat[k] || '')[s] === '1') dmHit(k, t, acc);
    at(t, () => { document.querySelectorAll('[data-dj="dmstep"]').forEach(b => b.classList.toggle('run', +b.dataset.d === s)); const e = document.querySelector('[data-dmstep]'); if (e) e.textContent = `${s + 1} / 16 · ${bpm} BPM`; });
    DM.next += s16; DM.step++;
  }
}
async function dmPreset(i) {
  const [n, bpm, pat] = DM_PRESETS[i];
  DM.pat = { ...pat }; DM.accent = '1000100010001000';
  setCtl('d.tempo', bpm); dmShow();
  await Promise.all(DM_INST.map(([k]) => dmBuf(k)));
  if (!DM.play) { DM.play = true; DM.next = now() + 0.05; DM.step = 0; lit('[data-dj="dmplay"]', true); }
  msg(`«${n}» naqshi chalinmoqda — ${bpm} BPM. Qadamlarni bosib, oʻzgartiring!`);
}

/* =====================================================================
   LAUNCHPAD: 8×8 tugma. 8 ustun — 8 qism (baraban, bas…), qatorlar — klip variantlari; oʻng tomonda — sahna tugmalari.
   Klip keyingi takt boshida, zarb fazasi bilan birga ishga tushadi (haqiqiy Ableton/Launchpad kabi).
   ===================================================================== */
const LP_SETS = ['quyosh', 'doira', 'kosmos'];
const LP_ROWS = 4; // har ustunda 4 xil variant; 5–8 qatorlar — STOP/MUTE/SOLO/ovoz
const LP = { set: 'quyosh', clips: {}, playing: Array(8).fill(null), queued: Array(8).fill(undefined), src: Array(8).fill(null), gain: [], t0: 0, bar: 0, mute: Array(8).fill(false), solo: -1, out: null, run: false, mode: 'clip', load: 0 };
function lpHtml() {
  const grid = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const [, pn] = PARTS[c];
    if (r < LP_ROWS) grid.push(btn('lp', `${r}:${c}`, '', 'lpb', false, `${pn}, ${r + 1}-variant`));
    else if (r === 4) grid.push(btn('lpstop', String(c), '■', 'lpb fn stop', false, `${pn}: toʻxtatish`));
    else if (r === 5) grid.push(btn('lpmute', String(c), 'M', 'lpb fn mute', false, `${pn}: oʻchirish (mute)`));
    else if (r === 6) grid.push(btn('lpsolo', String(c), 'S', 'lpb fn solo', false, `${pn}: yakka (solo)`));
    else grid.push(`<div class="lpvol">${fader(`lp.v${c}`, '', `${pn}: ovoz`, 'v', 'lpf')}</div>`);
  }
  return `<div class="djdev lp" data-dev="launchpad">
   <div class="lpsets" role="group" aria-label="Namuna toʻplamlar">${LP_SETS.map((id, i) => btn('lpset', id, `Namuna ${i + 1}: ${esc(STYLES[id].n)}`, `sm${i ? '' : ' lit'}`)).join('')}</div>
   <div class="lpbody"><div class="lptop">${PARTS.map(([, n, c]) => `<span style="--pc:${c}">${esc(n)}</span>`).join('')}<span></span></div>
    <div class="lpgrid">${grid.map((g, i) => (i % 8 === 7 ? g + sceneBtn(Math.floor(i / 8)) : g)).join('')}</div></div>
   <div class="lpinfo"><span class="lcd"><b data-lpbar>Takt 1 · 1</b> <span data-lpbpm></span></span>${btn('lpstopall', '', 'STOP ALL', 'sm', false, 'Hamma kliplarni toʻxtatish')}${REC}</div>
   <p class="djmsg" data-djmsg aria-live="polite"></p><div class="brand">MusicGame Launch-64 · klip-launcher</div></div>`;
}
const sceneBtn = r => (r < LP_ROWS ? btn('lpscene', String(r), '▶', 'lpb lscene', false, `${r + 1}-sahna: butun qatorni ishga tushirish`) : '<span class="lpb blank"></span>');
const lpBar = () => 4 * 60 / STYLES[LP.set].bpm; // bitta takt (s)
async function lpLoadSet(id) {
  lpStopAll(true);
  LP.set = id; LP.clips = {}; LP.load++;
  const my = LP.load;
  document.querySelectorAll('[data-dj="lpset"]').forEach(b => b.classList.toggle('lit', b.dataset.d === id));
  const b = document.querySelector('[data-lpbpm]'); if (b) b.textContent = `${STYLES[id].bpm} BPM · ${STYLES[id].key}`;
  msg('Kliplar tayyorlanmoqda…');
  document.querySelectorAll('[data-dj="lp"]').forEach(x => { x.classList.add('load'); x.style.setProperty('--pc', PARTS[+x.dataset.d.split(':')[1]][2]); });
  let done = 0;
  await Promise.all(Array.from({ length: LP_ROWS * 8 }, async (_, k) => {
    const r = Math.floor(k / 8), c = k % 8, part = PARTS[c][0];
    try { const d = await renderClip(id, part, r); if (LP.load !== my) return; LP.clips[`${r}:${c}`] = d; done++; const el = document.querySelector(`[data-dj="lp"][data-d="${r}:${c}"]`); el?.classList.remove('load'); el?.classList.add('has'); } catch { /* */ }
  }));
  if (LP.load === my) lpPaint();
  if (LP.load === my) msg(`${done} ta klip tayyor. Rangli tugmani bosing — klip keyingi taktdan qoʻshiladi. ▶ — butun qator.`);
}
function lpEnsure() {
  const e = getEngine();
  if (!LP.out) { LP.out = e.c.createGain(); LP.out.connect(e.samp); LP.gain = PARTS.map((_, c) => { const g = e.c.createGain(); g.gain.value = 0.8; g.connect(LP.out); return g; }); }
  if (!LP.run) { LP.run = true; LP.t0 = now() + 0.08; LP.schedFor = 0; lpGains(); }
}
function lpGains() {
  const t = now();
  LP.gain.forEach((g, c) => { const on = !LP.mute[c] && (LP.solo < 0 || LP.solo === c); g.gain.setTargetAtTime(on ? M.faderGain(ctl(`lp.v${c}`).v) * 1.2 : 0, t, 0.02); });
}
function lpLaunch(c, r) {
  lpEnsure();
  LP.queued[c] = r; // keyingi takt boshida
  lpPaint();
}
function lpTick() {
  if (!LP.run) return;
  const bar = lpBar(), t = now(), nb = M.nextBar(t + 0.06, bar, LP.t0);
  // takt chegarasiga yaqinlashganda navbatdagi kliplar rejalashtiriladi
  if (nb - t < 0.12 && LP.schedFor !== nb) {
    LP.schedFor = nb;
    for (let c = 0; c < 8; c++) {
      if (LP.queued[c] === undefined) continue;
      const r = LP.queued[c]; LP.queued[c] = undefined;
      const old = LP.src[c]; if (old) { try { old.stop(nb); } catch { /* */ } LP.src[c] = null; }
      if (r === null) { LP.playing[c] = null; continue; }
      const d = LP.clips[`${r}:${c}`]; if (!d) continue;
      const e = getEngine(), s = e.c.createBufferSource(), clipLen = CLIP_BARS * bar;
      s.buffer = toBuffer(d); s.loop = true; s.connect(LP.gain[c]);
      const off = ((nb - LP.t0) % clipLen + clipLen) % clipLen; // ustunlar orasida faza bir xil: klip toʻplam soatiga bogʻlanadi
      s.start(nb, off);
      LP.src[c] = s; LP.playing[c] = r;
    }
    setTimeout(lpPaint, Math.max(0, (nb - now()) * 1000));
  }
  const b = (t - LP.t0) / bar, el = document.querySelector('[data-lpbar]');
  if (el && b >= 0) { const s = `Takt ${Math.floor(b) % CLIP_BARS + 1} · ${Math.floor((b % 1) * 4) + 1}`; if (el.textContent !== s) el.textContent = s; }
  // miltillash: navbatdagi klip — zarb bilan yonib-oʻchadi
  const blink = b >= 0 && (b * 4) % 1 < 0.5;
  document.querySelectorAll('[data-dj="lp"].lq').forEach(x => x.classList.toggle('blink', blink));
}
function lpPaint() {
  document.querySelectorAll('[data-dj="lp"]').forEach(x => {
    const [r, c] = x.dataset.d.split(':').map(Number);
    x.classList.toggle('lplay', LP.playing[c] === r); x.classList.toggle('lq', LP.queued[c] === r);
    x.setAttribute('aria-pressed', String(LP.playing[c] === r));
  });
  document.querySelectorAll('[data-dj="lpmute"]').forEach(x => x.classList.toggle('lit', LP.mute[+x.dataset.d]));
  document.querySelectorAll('[data-dj="lpsolo"]').forEach(x => x.classList.toggle('lit', LP.solo === +x.dataset.d));
  document.querySelectorAll('[data-dj="lpstop"]').forEach(x => x.classList.toggle('lit', LP.playing[+x.dataset.d] != null));
  lpLed();
}
/** Haqiqiy Launchpad chiroqlari: ekrandagi holat bilan bir xil (chalinayotgan — yashil, navbatda — miltillaydi) */
function lpLed() {
  const L = [];
  for (let r = 0; r < LP_ROWS; r++) for (let c = 0; c < 8; c++) {
    const has = !!LP.clips[`${r}:${c}`], q = LP.queued[c] === r;
    L.push({ n: lpNote(r, c), col: LP.playing[c] === r || q ? LP_ON : has ? LP_COL[c] : 0, flash: q });
  }
  for (let c = 0; c < 8; c++) {
    L.push({ n: lpNote(4, c), col: LP.playing[c] != null ? 5 : LP_DIM });
    L.push({ n: lpNote(5, c), col: LP.mute[c] ? 9 : LP_DIM });
    L.push({ n: lpNote(6, c), col: LP.solo === c ? 37 : LP_DIM });
  }
  for (let r = 0; r < LP_ROWS; r++) L.push({ n: (8 - r) * 10 + 9, col: 21, cc: true });
  ledOut(L, lpLed);
}
function lpStopAll(hard) {
  const t = getEngine() ? now() : 0;
  for (let c = 0; c < 8; c++) { if (hard) { try { LP.src[c]?.stop(t); } catch { /* */ } LP.src[c] = null; LP.playing[c] = null; LP.queued[c] = undefined; } else if (LP.playing[c] != null || LP.queued[c] !== undefined) LP.queued[c] = null; }
  if (hard) { LP.run = false; LP.schedFor = 0; }
  lpPaint();
}

/* ---------------- tugmalar ---------------- */
export async function padDown(act, d, el, e) {
  if (!getEngine()) return false;
  switch (act) {
    // sempler
    case 'mbank': await mpcBank(+d); return true;
    case 'mpad': {
      const i = +d, vel = Math.max(0.15, Math.min(1, e?.vel ?? 1)); // MIDI pad kuchi (velocity) — sekin urilsa — sekinroq
      // NOTE REPEAT: birinchi pad bosilganda zarb toʻri boshlanadi; ikkinchisi oʻsha toʻrga qoʻshiladi (qayta boshlamaydi)
      if (MP.nr) { if (!MP.play && !MP.held.size) { MP.next = now() + 0.01; MP.step = 0; MP.t0 = MP.next; } MP.held.set(i, vel); }
      else { mpcHit(i, vel); mpcRecord(i, vel); }
      return true;
    }
    case 'mplay': if (MP.play) mpcStop(); else mpcStart(); return true;
    case 'mstop': mpcStop(); return true;
    case 'mrec': MP.rec = !MP.rec; MP.over = false; if (MP.rec) { if (!MP.over) MP.seq = []; mpcStart(); msg('Yozilmoqda: padlarni zarbga chaling. Metronom yordam beradi.'); } lit('[data-dj="mrec"]', MP.rec); lit('[data-dj="mover"]', false); mpcSeqText(); return true;
    case 'mover': MP.over = !MP.over; MP.rec = false; if (MP.over) mpcStart(); lit('[data-dj="mover"]', MP.over); lit('[data-dj="mrec"]', false); return true;
    case 'merase': MP.seq = []; mpcSeqText(); msg('Ketma-ketlik oʻchirildi'); return true;
    case 'mnr': MP.nr = !MP.nr; MP.held.clear(); lit('[data-dj="mnr"]', MP.nr); return true;
    case 'mnrs': MP.nrs = (MP.nrs + 1) % NR.length; el.textContent = `1/${Math.round(1 / NR[MP.nrs])}`; return true;
    case 'mfull': MP.full = !MP.full; lit('[data-dj="mfull"]', MP.full); return true;
    case 'mmet': MP.met = !MP.met; lit('[data-dj="mmet"]', MP.met); return true;
    case 'mq': MP.q = !MP.q; lit('[data-dj="mq"]', MP.q); el.textContent = MP.q ? 'Q 1/16' : 'Q OFF'; return true;
    case 'mdemo': { const [n, b, bpm, seq] = MPC_DEMOS[+d]; mpcStop(); setCtl('m.tempo', bpm); await mpcBank(b); MP.seq = seq.map(([s, i]) => [s, i, 1]); mpcStart(); msg(`«${n}» chalinmoqda. Ustiga oʻzingiz ham chaling yoki OVER DUB bilan qoʻshing!`); return true; }
    // drum-mashina
    case 'dmsel': DM.inst = d; dmShow(); if (d !== 'AC') { await dmBuf(d); dmHit(d); } return true;
    case 'dmstep': {
      const i = +d; if (DM.inst === 'AC') { const a = DM.accent.split(''); a[i] = a[i] === '1' ? '0' : '1'; DM.accent = a.join(''); }
      else { const row = (DM.pat[DM.inst] || '0'.repeat(16)).split(''); row[i] = row[i] === '1' ? '0' : '1'; DM.pat[DM.inst] = row.join(''); await dmBuf(DM.inst); if (row[i] === '1' && !DM.play) dmHit(DM.inst); }
      dmShow(); return true;
    }
    case 'dmmute': DM.mute[d] = !DM.mute[d]; dmShow(); return true;
    case 'dmplay': if (DM.play) { DM.play = false; document.querySelectorAll('[data-dj="dmstep"]').forEach(b => b.classList.remove('run')); } else { await Promise.all(DM_INST.map(([k]) => dmBuf(k))); DM.play = true; DM.next = now() + 0.05; DM.step = 0; } lit('[data-dj="dmplay"]', DM.play); return true;
    case 'dmclear': if (DM.inst === 'AC') DM.accent = '0'.repeat(16); else DM.pat[DM.inst] = '0'.repeat(16); dmShow(); return true;
    case 'dmclearall': DM.pat = {}; DM.accent = '0'.repeat(16); dmShow(); return true;
    case 'dmpre': await dmPreset(+d); return true;
    // launchpad
    case 'lpset': await lpLoadSet(d); return true;
    case 'lp': { const [r, c] = d.split(':').map(Number); if (!LP.clips[d]) return true; if (LP.playing[c] === r && LP.queued[c] === undefined) lpLaunch(c, null); else lpLaunch(c, r); return true; }
    case 'lpscene': { const r = +d; for (let c = 0; c < 8; c++) if (LP.clips[`${r}:${c}`]) lpLaunch(c, r); return true; }
    case 'lpstop': if (LP.run) { LP.queued[+d] = null; lpPaint(); } return true;
    case 'lpmute': LP.mute[+d] = !LP.mute[+d]; if (LP.out) lpGains(); lpPaint(); return true;
    case 'lpsolo': LP.solo = LP.solo === +d ? -1 : +d; if (LP.out) lpGains(); lpPaint(); return true;
    case 'lpstopall': lpStopAll(false); return true;
  }
  return false;
}
export function padUp(act, d) {
  if (act === 'mpad' && MP.nr) MP.held.delete(+d);
}
export function padTick() {
  if (P.kind === 'sempler') mpcTick(); else if (P.kind === 'drummashina') dmTick(); else if (P.kind === 'launchpad') lpTick();
  lit('[data-dj="rec"]', DS.rec);
  const rt = document.querySelector('[data-rect]'); if (rt) { const s = DS.rec ? M.fmtTime(recSec()).replace(/\.\d$/, '') : ''; if (rt.textContent !== s) rt.textContent = s; }
}

/* ---------------- oʻrnatish ---------------- */
export async function mountPads(kind, host) {
  await engine(); stopAll();
  P.kind = kind;
  setMaster(0.8); samplerVol(0.8);
  if (kind === 'sempler') {
    Object.assign(MP, { seq: [], rec: false, over: false, play: false, nr: false, held: new Map(), full: false, met: false, q: true, nrs: 2 });
    defCtl('m.tempo', { min: 60, max: 160, def: 90, step: 1, fmt: v => `${Math.round(v)} BPM` });
    defCtl('m.vol', { min: 0, max: 1, def: 0.8, step: 0.04, fmt: v => `${Math.round(v * 100)}%`, set: samplerVol });
    defCtl('m.swing', { min: 0, max: 0.5, def: 0, step: 0.02, fmt: v => `${Math.round(50 + v * 50)}%` });
    host.innerHTML = mpcHtml();
    await mpcBank(0);
  } else if (kind === 'drummashina') {
    Object.assign(DM, { pat: {}, inst: 'BD', play: false, accent: '0'.repeat(16), bufs: {}, want: {}, mute: {} });
    defCtl('d.tempo', { min: 60, max: 180, def: 118, step: 1, fmt: v => `${Math.round(v)} BPM` });
    defCtl('d.shuffle', { min: 0, max: 0.5, def: 0, step: 0.02, fmt: v => `${Math.round(v * 200)}%` });
    defCtl('d.vol', { min: 0, max: 1, def: 0.8, step: 0.04, fmt: v => `${Math.round(v * 100)}%`, set: samplerVol });
    defCtl('d.acc', { min: 0, max: 1, def: 0.5, step: 0.05, fmt: v => `${Math.round(v * 100)}%` });
    for (const [k] of DM_INST) {
      defCtl(`d.${k}.lvl`, { min: 0, max: 1, def: 0.8, step: 0.05, fmt: v => `${Math.round(v * 100)}%` });
      if (k === 'BD' || k === 'OH') defCtl(`d.${k}.dec`, { min: 0, max: 1, def: 0.5, step: 0.1, fmt: v => `${Math.round(v * 100)}%`, set: () => dmBuf(k) });
      if (k === 'SD' || k === 'LT' || k === 'HT') defCtl(`d.${k}.tune`, { min: -6, max: 6, def: 0, snap: 0, step: 1, fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)} yarim ton`, set: () => dmBuf(k) });
    }
    host.innerHTML = dmHtml(); dmShow();
    await Promise.all(DM_INST.map(([k]) => dmBuf(k)));
    msg('Cholgʻuni tanlang (BD, SD…), keyin 16 qadamdan kerakligini bosing va START ni bosing. Yoki namunani tanlang.');
  } else if (kind === 'launchpad') {
    lpStopAll(true); LP.mute = Array(8).fill(false); LP.solo = -1;
    PARTS.forEach((_, c) => defCtl(`lp.v${c}`, { min: 0, max: 1, def: 0.8, step: 0.04, fmt: v => `${Math.round(v * 100)}%`, set: () => { if (LP.out) lpGains(); } }));
    host.innerHTML = lpHtml();
    await lpLoadSet('quyosh');
  }
}
export function unmountPads() {
  if (P.kind === 'sempler') mpcStop();
  if (P.kind === 'drummashina') DM.play = false;
  if (P.kind === 'launchpad') lpStopAll(true);
  P.kind = null;
}
