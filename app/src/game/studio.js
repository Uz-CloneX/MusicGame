// «Ijodxona»: Bastakor (nota yoʻlida kuy yaratish + «Notani top» oʻyini) va DJ pulti (looplar, effektlar).
// Ikkalasi ham Uskunalar boʻlimida: #uskunalar-bastakor, #uskunalar-dj.
import { INST } from '../lib/instruments.js';
import { playNote, playHit, degreeMidi, degreeName, degreeColor } from '../lib/instsound.js';
import { ac, fx, stopAll, kick, hat, clap, lead, bell, noise, osc } from '../lib/audio.js';

let X = null; // { app, esc, hero, voice, spk, praise }
const T = { timers: [], dj: null, fxUsed: false };
const later = (f, ms) => { T.timers.push(setTimeout(f, ms)); };
const say = text => { if (X.voice.auto) X.voice.speak(text, 'aziza'); };

export function studioStop() {
  T.timers.forEach(clearTimeout); T.timers = [];
  if (T.dj) { clearInterval(T.dj.iv); T.dj = null; }
  C.playing = false;
  if (T.fxUsed) { fx(); T.fxUsed = false; }
}

/* ================= Bastakor ================= */
export const STEPS = 16, BAR = 4;
export const COMPOSER_INST = ['dutor', 'rubob', 'tanbur', 'gijjak', 'chang', 'nay', 'qoshnay', 'surnay'];
const LS = 'mq-songs';
// notes[i]: null — pauza, 0..7 — nota (Do..Do²), -1 — oldingi notaning davomi (yarim nota)
const C = { notes: Array(STEPS).fill(null), cur: 0, len: 1, inst: 'dutor', bpm: 96, drum: true, playing: false, pl: -1 };

/** Notani qoʻyish: len 2 — yarim nota (takt chegarasidan oshmaydi). Yangi massiv qaytaradi. */
export function placeNote(a, i, d, len = 1) {
  a = a.slice();
  const clear = k => {
    if (k < 0 || k >= a.length) return;
    if (a[k] != null && a[k] >= 0 && a[k + 1] === -1) a[k + 1] = null;
    a[k] = null;
  };
  clear(i);
  if (d == null) return a;
  if (len === 2 && i % BAR !== BAR - 1 && i + 1 < a.length) { clear(i + 1); a[i] = d; a[i + 1] = -1; }
  else a[i] = d;
  return a;
}
/** Chalish uchun: [[pogʻona, boshlanish (chorak), uzunlik (chorak)]] */
export const songEvents = a => a.flatMap((d, i) => (d != null && d >= 0 ? [[d, i, a[i + 1] === -1 ? 2 : 1]] : []));
/** Kuy toʻgʻri tuzilganmi: davom belgisi faqat nota ortidan va takt ichida */
export const validSong = a => Array.isArray(a) && a.length === STEPS && a.every((d, i) => d === null || (Number.isInteger(d) && d >= 0 && d <= 7) || (d === -1 && i % BAR !== 0 && a[i - 1] != null && a[i - 1] >= 0));

export const DEMOS = [
  ['Gamma (Do dan Do gacha)', [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0, -1]],
  ['Alla', [5, 5, 4, 3, 2, -1, 3, 4, 2, 1, -1, null, 1, -1, null, null]],
  ['Sakrab-sakrab', [0, 2, 4, 7, 4, 2, 0, -1, 3, 5, 7, 5, 4, -1, 0, -1]],
  ['Qoʻngʻiroqcha', [4, 4, 4, -1, 4, 4, 4, -1, 4, 6, 2, 3, 4, -1, null, null]]
];

const loadSongs = () => { try { const s = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(s) ? s.filter(x => x && validSong(x.a)) : []; } catch { return []; } };
const saveSongs = s => { try { localStorage.setItem(LS, JSON.stringify(s.slice(0, 20))); } catch { /* joy yoʻq */ } };
const cBase = () => (INST[C.inst]?.base >= 72 ? 72 : 60);

// ----- nota yoʻli (SVG) -----
const SW = 820, SX0 = 112, COLW = (SW - SX0 - 24) / 8, Y0 = 150, S = 16;
export const staffY = p => Y0 - (p - 2) * S / 2;
export const yToDeg = y => Math.max(0, Math.min(7, Math.round(2 - (y - Y0) / (S / 2))));
const colX = j => SX0 + COLW * (j + 0.5);
const CLEF = 'M54 178c-10 3-17-6-10-12 6-5 13 3 7 8M51 174L58 62c2-20 18-16 12 6-6 22-40 38-40 64 0 20 20 28 34 20s10-32-8-30c-14 2-14 20-2 22';
function clef(x = 0) { return `<path d="${CLEF}" transform="translate(${x} 0)" fill="none" stroke="#2b1d14" stroke-width="4" stroke-linecap="round"/>`; }
function staffLines(w) { return [0, 1, 2, 3, 4].map(k => `<line x1="14" x2="${w - 14}" y1="${Y0 - k * S}" y2="${Y0 - k * S}" stroke="#2b1d14" stroke-width="1.6"/>`).join(''); }
function noteSvg(d, x, half, colored = true) {
  const y = staffY(d), col = colored ? degreeColor(d) : '#2b1d14', up = d < 6;
  const ledger = d === 0 ? `<line x1="${x - 17}" x2="${x + 17}" y1="${y}" y2="${y}" stroke="#2b1d14" stroke-width="2"/>` : '';
  const stem = up ? `<line x1="${x + 9.5}" x2="${x + 9.5}" y1="${y - 2}" y2="${y - 54}" stroke="#2b1d14" stroke-width="2.4"/>`
    : `<line x1="${x - 9.5}" x2="${x - 9.5}" y1="${y + 2}" y2="${y + 54}" stroke="#2b1d14" stroke-width="2.4"/>`;
  return `${ledger}${stem}<ellipse cx="${x}" cy="${y}" rx="10.5" ry="7.5" transform="rotate(-20 ${x} ${y})" fill="${half ? '#fff' : col}" stroke="${half ? col : '#2b1d14'}" stroke-width="${half ? 4.5 : 1.2}"/>`;
}
const restSvg = x => `<path d="M${x - 3} 104l7 8-7 7 7 8M${x + 4} 127q-10-4-5 8" fill="none" stroke="#9a8a7a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
function systemSvg(sys) {
  let h = `<svg class="cstaff-svg" viewBox="0 0 ${SW} 214" role="img" aria-label="Nota yoʻli, ${sys * 2 + 1}–${sys * 2 + 2}-taktlar">`;
  for (let j = 0; j < 8; j++) {
    const i = sys * 8 + j;
    h += `<rect class="ccol${i === C.cur ? ' cur' : ''}${i === C.pl ? ' pl' : ''}" data-col="${i}" x="${SX0 + COLW * j}" y="56" width="${COLW}" height="158" rx="10"/>`;
  }
  h += staffLines(SW) + clef();
  const bx = SX0 + COLW * 4;
  h += `<line x1="${bx}" x2="${bx}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="2"/>`;
  h += sys === 1 ? `<line x1="${SW - 22}" x2="${SW - 22}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="2"/><line x1="${SW - 15}" x2="${SW - 15}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="6"/>`
    : `<line x1="${SW - 14}" x2="${SW - 14}" y1="${Y0 - 4 * S}" y2="${Y0}" stroke="#2b1d14" stroke-width="2"/>`;
  h += `<text x="${SX0 + 4}" y="74" class="cbar">${sys * 2 + 1}</text><text x="${bx + 4}" y="74" class="cbar">${sys * 2 + 2}</text>`;
  for (let j = 0; j < 8; j++) {
    const i = sys * 8 + j, d = C.notes[i], x = colX(j);
    if (d === -1) continue;
    if (d == null) { h += restSvg(x); continue; }
    const half = C.notes[i + 1] === -1;
    if (half) h += `<rect x="${x - 14}" y="200" width="${COLW + 28}" height="7" rx="3.5" fill="${degreeColor(d)}" opacity=".55"/>`;
    h += noteSvg(d, x, half) + `<text x="${x}" y="194" class="cname" fill="${degreeColor(d)}">${degreeName(d)}</text>`;
  }
  return h + '</svg>';
}
function cDraw() {
  const el = document.getElementById('cstaff');
  if (el) el.innerHTML = systemSvg(0) + systemSvg(1);
  document.querySelectorAll('[data-act=cLen]').forEach(b => b.classList.toggle('on', +b.dataset.l === C.len));
  const pb = document.getElementById('cplay');
  if (pb) { pb.textContent = C.playing ? '■ Toʻxtatish' : '▶ Chalish'; pb.dataset.act = C.playing ? 'cStop' : 'cPlay'; }
}
const lenIcon = l => `<svg viewBox="0 0 30 40" width="20" height="28" aria-hidden="true"><line x1="21" x2="21" y1="30" y2="4" stroke="currentColor" stroke-width="3"/><ellipse cx="13" cy="31" rx="9" ry="6.5" transform="rotate(-20 13 31)" fill="${l === 1 ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="3"/></svg>`;
const keyRow = (act, attr) => Array.from({ length: 8 }, (_, i) => `<button class="ukey" data-act="${act}" data-${attr}="${i}" style="--kc:${degreeColor(i)}"><b>${degreeName(i)}</b><kbd>${i + 1}</kbd></button>`).join('');
function songsHtml() {
  const s = loadSongs();
  return s.length ? `<ul class="csongs">${s.map((x, k) => `<li><button class="btn ghost sm" data-act="cLoad" data-i="${k}">▶ ${X.esc(x.n)}</button><span class="mut small">${INST[x.i]?.n || ''} · ${x.b} BPM</span><button class="btn ghost sm" data-act="cDel" data-i="${k}" aria-label="Oʻchirish">✕</button></li>`).join('')}</ul>`
    : '<p class="mut small">Hali saqlangan kuy yoʻq. Kuy yarating va «Saqlash» ni bosing.</p>';
}

export function vComposer() {
  studioStop();
  const intro = 'Rangli tugmalarni bosib, nota yoʻliga notalar qoʻying. Keyin «Chalish» ni bosing — kuyingizni tanlangan cholgʻu chaladi!';
  X.app.innerHTML = `<div class="wrap usk studio"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="uskunalar">← Uskunalar</button><h2>Bastakor</h2><span class="mut small">Notalar bilan kuy yarating</span></div>
  <div class="ugide"><div class="mini-hero">${X.hero('aziza')}</div><div class="bubble">${X.spk(intro, 'aziza')}${X.esc(intro)}</div></div>
  <div class="card cbox">
    <div class="ctools">
      <span class="mut small">Nota:</span>
      <button class="btn ghost sm" data-act="cLen" data-l="1">${lenIcon(1)} Chorak</button>
      <button class="btn ghost sm" data-act="cLen" data-l="2">${lenIcon(2)} Yarim</button>
      <button class="btn ghost sm" data-act="cRest">Pauza</button>
      <button class="btn ghost sm" data-act="cBack">⌫ Oʻchirish</button>
      <button class="btn ghost sm" data-act="cClear">Tozalash</button>
    </div>
    <div id="cstaff" class="cstaff"></div>
    <div class="ukeys ckeys">${keyRow('cNote', 'd')}</div>
    <div class="cctl">
      <button class="btn tq" id="cplay" data-act="cPlay">▶ Chalish</button>
      <label>Cholgʻu <select id="cinst">${COMPOSER_INST.map(i => `<option value="${i}"${i === C.inst ? ' selected' : ''}>${INST[i].n}</option>`).join('')}</select></label>
      <label>Tezlik <input type="range" id="cbpm" min="60" max="160" step="4" value="${C.bpm}"> <output id="cbpmv">${C.bpm}</output></label>
      <label class="chk"><input type="checkbox" id="cdrum"${C.drum ? ' checked' : ''}> Doira joʻrligi</label>
      <label>Namuna <select id="cdemo"><option value="">— tanlang —</option>${DEMOS.map((d, k) => `<option value="${k}">${X.esc(d[0])}</option>`).join('')}</select></label>
    </div>
  </div>
  <div class="grid2">
    <section class="card"><h3>Mening kuylarim</h3><form id="csaveF" class="row"><input name="n" maxlength="30" placeholder="Kuy nomi" aria-label="Kuy nomi"><button class="btn pom sm">Saqlash</button></form><div id="csongs">${songsHtml()}</div>
      <p class="mut small">Saqlangan kuyni DJ pultida «Mening kuyim» treki sifatida ham chalish mumkin.</p></section>
    <section class="card"><h3>Notani top</h3><p class="mut small">Nota yoʻlida qaysi nota turibdi? Toʻgʻri rangli tugmani bosing.</p><div id="ngame" aria-live="polite"><button class="btn tq" data-act="ngStart">Boshlash</button></div></section>
  </div>
  <section class="card clesson"><h3>Nota yoʻli nima?</h3>
    <p>Musiqa <b>nota yoʻli</b>ga yoziladi — u <b>5 ta chiziq</b>dan iborat. Boshidagi belgi — <b>Sol kaliti</b>: u ikkinchi chiziqni «Sol» deb belgilaydi.</p>
    <p><b style="color:${degreeColor(0)}">Do</b> — pastdagi qoʻshimcha chiziqda, <b style="color:${degreeColor(2)}">Mi</b> — birinchi chiziqda, <b style="color:${degreeColor(4)}">Sol</b> — ikkinchi chiziqda, <b style="color:${degreeColor(6)}">Si</b> — uchinchi chiziqda. Ular oraligʻida <b style="color:${degreeColor(1)}">Re</b>, <b style="color:${degreeColor(3)}">Fa</b>, <b style="color:${degreeColor(5)}">Lya</b>, <b style="color:${degreeColor(7)}">Do²</b> joylashadi.</p>
    <p><b>Chorak nota</b> (toʻla) — bir zarb, <b>yarim nota</b> (ichi boʻsh) — ikki zarb davom etadi. <b>Pauza</b> — jimlik. Har bir <b>takt</b>da 4 ta zarb bor.</p></section></div>`;
  cDraw();
}

function cPlayNote(d, dur = 0.45) { playNote(C.inst, degreeMidi(d, cBase()), dur); }
function cPut(i, d) {
  C.notes = placeNote(C.notes, i, d, C.len);
  if (d != null) cPlayNote(d, C.len === 2 ? 0.9 : 0.45);
  C.cur = Math.min(STEPS - 1, i + (d != null && C.notes[i + 1] === -1 ? 2 : 1));
  cDraw();
}
function cMark(i) {
  C.pl = i;
  document.querySelectorAll('#cstaff .ccol').forEach(r => r.classList.toggle('pl', +r.dataset.col === i));
}
function cPlay() {
  studioStop(); stopAll();
  const c = ac(), b = 60 / C.bpm, t0 = c.currentTime + 0.12, base = cBase();
  const ev = songEvents(C.notes);
  if (!ev.length) { say('Avval bir nechta nota qoʻying!'); return; }
  ev.forEach(([d, i, l]) => playNote(C.inst, degreeMidi(d, base), l * b * 0.92, t0 + i * b));
  if (C.drum) for (let bar = 0; bar < STEPS / BAR; bar++) [[0, 'bum'], [1, 'tak'], [1.5, 'tak'], [2, 'bum'], [2.5, 'bum'], [3, 'tak']].forEach(([o, k]) => playHit('doira', k, t0 + (bar * BAR + o) * b));
  C.playing = true; cDraw();
  for (let i = 0; i < STEPS; i++) later(() => cMark(i), 120 + i * b * 1000);
  later(() => { cMark(-1); C.playing = false; cDraw(); }, 120 + STEPS * b * 1000);
}
function cStopPlay() { studioStop(); stopAll(); cMark(-1); cDraw(); }

// ----- «Notani top» -----
const N = { r: 0, score: 0, d: null, busy: false };
const NG_ROUNDS = 10;
function miniStaff(d, colored) {
  return `<svg class="ngstaff" viewBox="0 0 300 200" role="img" aria-label="Nota yoʻlidagi nota">${staffLines(300)}${clef()}${noteSvg(d, 196, false, colored)}${colored ? `<text x="196" y="194" class="cname" fill="${degreeColor(d)}">${degreeName(d)}</text>` : ''}</svg>`;
}
function ngNext() {
  let d; do d = Math.floor(Math.random() * 8); while (d === N.d);
  N.d = d; N.busy = false;
  const el = document.getElementById('ngame');
  if (el) el.innerHTML = `<p class="small"><b>${N.r + 1} / ${NG_ROUNDS}</b> · ${N.score} ta toʻgʻri</p>${miniStaff(d, false)}<div class="ukeys ngkeys">${keyRow('ngAns', 'd')}</div>`;
}
function ngAnswer(d) {
  if (N.busy || N.d == null) return;
  N.busy = true;
  const ok = d === N.d, el = document.getElementById('ngame');
  if (ok) N.score++;
  cPlayNote(N.d, 0.6);
  const msg = ok ? X.praise() : `Bu — ${degreeName(N.d)}.`;
  say(ok ? msg : `Bu ${degreeName(N.d)} notasi.`);
  if (el) el.innerHTML = `<p class="small"><b>${N.r + 1} / ${NG_ROUNDS}</b> · ${N.score} ta toʻgʻri</p>${miniStaff(N.d, true)}<p class="${ok ? 'uok' : 'uno'}"><b>${X.esc(msg)}</b></p>`;
  N.r++;
  later(() => {
    if (N.r < NG_ROUNDS) return ngNext();
    const fin = N.score >= 8 ? 'Barakalla! Siz notalarni juda yaxshi bilasiz!' : N.score >= 5 ? 'Yaxshi! Yana bir oz mashq qilsangiz, hammasini topasiz.' : 'Harakat qilganingiz uchun rahmat! Nota yoʻlini yana koʻrib chiqing.';
    say(fin);
    const e2 = document.getElementById('ngame');
    if (e2) e2.innerHTML = `<p class="big">${N.score} / ${NG_ROUNDS}</p><p class="uok"><b>${X.esc(fin)}</b></p><button class="btn tq" data-act="ngStart">Yana oʻynash</button>`;
  }, ok ? 1000 : 1700);
}

/* ================= DJ pulti ================= */
export const DJ_TRACKS = [
  ['doira', 'Doira', 'Ritm', '#c0392b'], ['nogora', 'Nogʻora', 'Ritm', '#8d6e63'], ['beat', 'Beat', 'Ritm', '#455a64'], ['qarsak', 'Qarsak', 'Ritm', '#ef8f00'],
  ['bass', 'Bas', 'Bas', '#6a1b9a'], ['dutor', 'Dutor', 'Kuy', '#a35d27'], ['nay', 'Nay', 'Kuy', '#b08a3e'], ['kuyim', 'Mening kuyim', 'Kuy', '#1e88e5']
];
export const DJ_PADS = [['karnay', 'Karnay!'], ['qongiroq', 'Qoʻngʻiroq'], ['shuu', 'Shuuu…'], ['bum', 'BUM!']];
export const DJ_LOOP = 64; // 4 takt × 16 ta oʻn oltitalik
const HITS = { doira: { bum: [0, 8, 10], tak: [4, 6, 12] }, nogora: { dum: [0, 8], tak: [4, 12, 14] }, beat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14] }, qarsak: { clap: [4, 12] } };
const CHORDS = [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]]; // Do, Lya minor, Fa, Sol
const NAY = [4, 2, 4, 7, 5, 4, 2, -1, 3, 5, 7, 5, 6, 4, 6, -1];
const BASS = [0, 3, 6, 8, 11, 14];
/** Bitta trekning shu qadamdagi tovushlari. mine — «Mening kuyim» notalari (16 chorak). */
export function djEvents(id, step, mine) {
  const s = ((step % DJ_LOOP) + DJ_LOOP) % DJ_LOOP, s16 = s % 16, bar = Math.floor(s / 16), ch = CHORDS[bar];
  if (HITS[id]) return Object.entries(HITS[id]).flatMap(([k, at]) => (at.includes(s16) ? [[id === 'beat' || id === 'qarsak' ? k : id, k]] : []));
  if (id === 'bass') return BASS.includes(s16) ? [['bass', degreeMidi(ch[0], 36), 2]] : [];
  if (id === 'dutor') return s16 % 2 === 0 ? [['dutor', degreeMidi(ch[[0, 1, 2, 1][(s16 / 2) % 4]], 60), 2]] : [];
  if (s % 4) return [];
  const q = s / 4, a = id === 'nay' ? NAY : id === 'kuyim' ? mine : null;
  if (!a || a[q] == null || a[q] < 0) return [];
  return [[id === 'nay' ? 'nay' : 'kuyim', degreeMidi(a[q], id === 'nay' ? 72 : 60), a[q + 1] === -1 ? 8 : 4]];
}
const D = { on: { doira: true }, bpm: 112, cut: 100, echo: false, mine: null, mineInst: 'rubob' };
const cutHz = v => 180 * 2 ** (v / 100 * Math.log2(20000 / 180));
function djFx() { T.fxUsed = true; fx({ cut: cutHz(D.cut), echo: D.echo ? 0.32 : 0, delay: 60 / D.bpm * 0.75 }); }
function fire(e, t, s16) {
  const [k, a, b] = e;
  if (k === 'doira' || k === 'nogora') return playHit(k, a, t);
  if (k === 'kick') return kick(t);
  if (k === 'hat') return hat(t);
  if (k === 'clap') return clap(t, false);
  if (k === 'bass') return lead(a, t, b * s16 * 0.9, 0.16, 'sawtooth');
  if (k === 'dutor') return playNote('dutor', a, b * s16, t);
  if (k === 'nay') return playNote('nay', a, b * s16 * 0.95, t);
  if (k === 'kuyim') return playNote(D.mineInst, a, b * s16 * 0.95, t);
}
function djLight(step) {
  const s16 = step % 16;
  document.querySelectorAll('.djsteps i').forEach((el, k) => el.classList.toggle('on', k === s16));
  const bar = document.getElementById('djbar'); if (bar) bar.textContent = `${Math.floor(step / 16) + 1} / 4-takt`;
}
function djPulse(id) {
  const el = document.querySelector(`.djt[data-t="${id}"]`); if (!el) return;
  el.classList.remove('beat'); void el.getBoundingClientRect(); el.classList.add('beat');
}
function djTick() {
  const d = T.dj; if (!d) return;
  const c = ac(), s16 = 60 / D.bpm / 4;
  while (d.next < c.currentTime + 0.12) {
    const st = d.step % DJ_LOOP, t = d.next;
    const hit = [];
    for (const [id] of DJ_TRACKS) if (D.on[id]) { const ev = djEvents(id, st, D.mine); ev.forEach(e => fire(e, t, s16)); if (ev.length) hit.push(id); }
    setTimeout(() => { if (T.dj !== d) return; djLight(st); hit.forEach(djPulse); }, Math.max(0, (t - c.currentTime) * 1000));
    d.next += s16; d.step++;
  }
}
function djStart() {
  if (T.dj) return;
  const c = ac(); djFx();
  T.dj = { next: c.currentTime + 0.1, step: 0, iv: setInterval(djTick, 25) };
  djTick(); djBtn();
}
function djStop() { if (T.dj) { clearInterval(T.dj.iv); T.dj = null; } djLight(-1); djBtn(); }
function djBtn() {
  const b = document.getElementById('djplay');
  if (b) { b.textContent = T.dj ? '■ Toʻxtatish' : '▶ Boshlash'; b.dataset.act = T.dj ? 'djStop' : 'djStart'; }
}
function djPad(k) {
  const t = ac().currentTime + 0.01;
  if (k === 'karnay') { playNote('karnay', 46, 0.8, t); playNote('karnay', 53, 1.1, t + 0.55); }
  else if (k === 'qongiroq') { bell(84, t); bell(88, t + 0.16); bell(91, t + 0.32); }
  else if (k === 'shuu') { osc(t, 'sawtooth', 180, 0.9, 0.3, 0.07, 1800); noise(t, 1.3, 'highpass', 2500, 0.7, 0.9, 0.35, 0.3); }
  else if (k === 'bum') { kick(t); playHit('doira', 'bum', t); noise(t, 1.2, 'highpass', 5000, 0.7, 0.002, 1, 0.35); }
  const el = document.querySelector(`.djpad[data-p="${k}"]`);
  if (el) { el.classList.remove('beat'); void el.getBoundingClientRect(); el.classList.add('beat'); }
}
function mineSong() {
  if (songEvents(C.notes).length) return { a: C.notes, i: C.inst, n: 'Hozirgi kuy' };
  const s = loadSongs()[0];
  return s ? { a: s.a, i: s.i, n: s.n } : null;
}
export function vDj() {
  studioStop();
  const m = mineSong();
  D.mine = m ? m.a : null; D.mineInst = m ? m.i : 'rubob';
  if (!m) delete D.on.kuyim;
  const intro = 'Siz — DJ! Treklarni yoqing: avval ritm, keyin bas va kuy. Hammasi bir tempda chalinadi. Effekt tugmalarini ham bosib koʻring!';
  const groups = ['Ritm', 'Bas', 'Kuy'];
  X.app.innerHTML = `<div class="wrap usk studio"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="uskunalar">← Uskunalar</button><h2>DJ pulti</h2><span class="mut small" id="djbar">4 taktli halqa</span></div>
  <div class="ugide"><div class="mini-hero">${X.hero('aziza')}</div><div class="bubble">${X.spk(intro, 'aziza')}${X.esc(intro)}</div></div>
  <div class="card djbox">
    <div class="djtop"><button class="btn tq" id="djplay" data-act="djStart">▶ Boshlash</button><div class="djsteps" aria-hidden="true">${'<i></i>'.repeat(16)}</div></div>
    ${groups.map(g => `<div class="djgroup"><span class="djg">${g}</span><div class="djtracks">${DJ_TRACKS.filter(x => x[2] === g).map(([id, n, , col]) => `<button class="djt${D.on[id] ? ' on' : ''}" data-act="djToggle" data-t="${id}" style="--c:${col}" aria-pressed="${!!D.on[id]}"${id === 'kuyim' && !m ? ' disabled title="Avval Bastakorda kuy yarating"' : ''}><b>${n}</b>${id === 'kuyim' ? `<small>${m ? X.esc(m.n) + ' · ' + INST[m.i].n : 'Bastakorda kuy yarating'}</small>` : ''}</button>`).join('')}</div></div>`).join('')}
    <div class="djgroup"><span class="djg">Effekt</span><div class="djtracks">${DJ_PADS.map(([k, n]) => `<button class="djpad" data-act="djPad" data-p="${k}"><b>${n}</b></button>`).join('')}</div></div>
    <div class="cctl">
      <label>Tezlik <input type="range" id="djbpm" min="80" max="150" step="2" value="${D.bpm}"> <output id="djbpmv">${D.bpm}</output></label>
      <label>Filtr: boʻgʻiq <input type="range" id="djcut" min="0" max="100" value="${D.cut}"> tiniq</label>
      <label class="chk"><input type="checkbox" id="djecho"${D.echo ? ' checked' : ''}> Aks-sado</label>
    </div>
  </div>
  <section class="card clesson"><h3>DJ nima qiladi?</h3><p>DJ tayyor boʻlaklarni — <b>ritm</b>, <b>bas</b> va <b>kuy</b>ni — bir-biriga qoʻshib, yangi musiqa yaratadi. Hamma boʻlaklar bir xil <b>tezlik</b>da (BPM) chalinadi, shuning uchun ular birga yoqimli eshitiladi. <b>Filtr</b> ovozni boʻgʻiq yoki tiniq qiladi, <b>aks-sado</b> esa tovushni takrorlaydi — xuddi togʻda baqirgandek!</p></section></div>`;
}

/* ---------- tugmalar ---------- */
export const SACT = {
  cLen: b => { C.len = +b.dataset.l; cDraw(); },
  cNote: b => cPut(C.cur, +b.dataset.d),
  cRest: () => cPut(C.cur, null),
  cBack: () => { const i = C.notes[C.cur] == null && C.cur > 0 ? C.cur - 1 : C.cur; const j = C.notes[i] === -1 ? i - 1 : i; C.notes = placeNote(C.notes, j, null); C.cur = j; cDraw(); },
  cClear: () => { C.notes = Array(STEPS).fill(null); C.cur = 0; cDraw(); },
  cPlay: () => cPlay(),
  cStop: () => cStopPlay(),
  cLoad: b => { const s = loadSongs()[+b.dataset.i]; if (!s) return; C.notes = s.a.slice(); C.inst = s.i in INST ? s.i : 'dutor'; C.bpm = s.b || 96; C.drum = s.d !== false; C.cur = 0; vComposer(); cPlay(); },
  cDel: b => { const s = loadSongs(); s.splice(+b.dataset.i, 1); saveSongs(s); const el = document.getElementById('csongs'); if (el) el.innerHTML = songsHtml(); },
  ngStart: () => { N.r = 0; N.score = 0; N.d = null; ngNext(); say('Bu qaysi nota? Rangli tugmani bosing.'); },
  ngAns: b => ngAnswer(+b.dataset.d),
  djStart: () => djStart(),
  djStop: () => djStop(),
  djToggle: b => { const id = b.dataset.t; D.on[id] = !D.on[id]; b.classList.toggle('on', D.on[id]); b.setAttribute('aria-pressed', String(D.on[id])); if (!T.dj && D.on[id]) djStart(); },
  djPad: b => djPad(b.dataset.p)
};

function onDown(e) {
  const col = e.target.closest && e.target.closest('#cstaff [data-col]');
  if (!col) return;
  e.preventDefault();
  const svg = col.ownerSVGElement, p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const y = p.matrixTransform(svg.getScreenCTM().inverse()).y, i = +col.dataset.col, d = yToDeg(y);
  if (C.notes[i] === d) { C.notes = placeNote(C.notes, i, null); C.cur = i; cDraw(); return; }
  if (y > Y0 + 26) { C.cur = i; cDraw(); return; } // nota nomlari qatori — faqat kursorni qoʻyadi
  cPut(i, d);
}
function onKey(e) {
  if (location.hash !== '#uskunalar-bastakor' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.repeat) return;
  const k = +e.key;
  if (k >= 1 && k <= 8) { if (N.d != null && !N.busy && document.querySelector('.ngkeys')) return; cPut(C.cur, k - 1); }
  else if (e.key === 'Backspace') { e.preventDefault(); SACT.cBack(); }
  else if (e.key === 'ArrowLeft') { C.cur = Math.max(0, C.cur - 1); cDraw(); }
  else if (e.key === 'ArrowRight') { C.cur = Math.min(STEPS - 1, C.cur + 1); cDraw(); }
  else if (e.key === ' ') { e.preventDefault(); C.playing ? cStopPlay() : cPlay(); }
}
function onInput(e) {
  const id = e.target.id;
  if (id === 'cbpm') { C.bpm = +e.target.value; const o = document.getElementById('cbpmv'); if (o) o.textContent = C.bpm; }
  else if (id === 'djbpm') { D.bpm = +e.target.value; const o = document.getElementById('djbpmv'); if (o) o.textContent = D.bpm; if (T.dj) djFx(); }
  else if (id === 'djcut') { D.cut = +e.target.value; djFx(); }
}
function onChange(e) {
  const id = e.target.id;
  if (id === 'cinst') { C.inst = e.target.value; cPlayNote(4); }
  else if (id === 'cdrum') C.drum = e.target.checked;
  else if (id === 'cdemo' && e.target.value !== '') { C.notes = DEMOS[+e.target.value][1].slice(); C.cur = 0; cDraw(); cPlay(); }
  else if (id === 'djecho') { D.echo = e.target.checked; djFx(); }
}
function onSubmit(e) {
  if (e.target.id !== 'csaveF') return;
  e.preventDefault();
  if (!songEvents(C.notes).length) { say('Avval bir nechta nota qoʻying!'); return; }
  const n = String(new FormData(e.target).get('n') || '').trim().slice(0, 30) || `Kuy ${new Date().toLocaleDateString('uz')}`;
  const s = loadSongs(); s.unshift({ n, i: C.inst, b: C.bpm, d: C.drum, a: C.notes.slice() }); saveSongs(s);
  e.target.reset();
  const el = document.getElementById('csongs'); if (el) el.innerHTML = songsHtml();
  say(`«${n}» saqlandi! ${X.praise()}`);
}
export function initStudio(ctx) {
  X = ctx;
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('keydown', onKey);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('submit', onSubmit);
}
