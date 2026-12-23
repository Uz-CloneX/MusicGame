// Ustaxona qoʻshimchalari: 🎙 Ovoz laboratoriyasi (oʻz ovozingni yozib, effektlar va «ovoz pianinosi»),
// 🎼 Orkestr dirijyori (4 musiqachi: kuy, ikkinchi ovoz, bas, ritm; dirijyor tayoqchasi bilan tempo),
// 🎲 Sehrli zar (tasodifiy kuy, qulflash, «Mening kuylarim»).
// Ovoz yozuvi faqat shu qurilmada qoladi — hech qayerga yuborilmaydi.
import { ac, out } from '../lib/audio.js';
import { playNote, playHit, loadSampleList, loadInstrument, hasSamples } from '../lib/instsound.js';
import { INST } from '../lib/instruments.js';
import { SONG, fitShift } from '../lib/songs.js';
import { noteName } from '../lib/ranges.js';

let X = null; // { esc, toast, voice }
export function initWorkshop(ctx) { X = ctx; }
const K = { iv: 0, stops: [], rec: null, voice: null, fx: 'plain', o: null, dice: null };
const BASE = () => import.meta.env?.BASE_URL || '/';
const warm = ids => loadSampleList(BASE()).then(() => ids.reduce((p, id) => p.then(() => (hasSamples(id) ? loadInstrument(id) : null)).catch(() => { }), Promise.resolve())).catch(() => { });
const solf = m => noteName(m).replace(/-?\d+$/, '');

export function workExtraStop() {
  clearInterval(K.iv); K.iv = 0; K.stops.forEach(f => { try { f(); } catch { /* */ } }); K.stops = [];
  if (K.rec) { try { K.rec.mr.state !== 'inactive' && K.rec.mr.stop(); } catch { /* */ } K.rec.stream.getTracks().forEach(t => t.stop()); clearTimeout(K.rec.to); K.rec = null; }
  if (K.o) K.o.on = false;
  document.querySelectorAll('[data-act="orkPlay"]').forEach(b => { b.textContent = '▶ Orkestr, boshla!'; b.setAttribute('aria-pressed', 'false'); });
  document.querySelectorAll('[data-act="diceGo"]').forEach(b => b.setAttribute('aria-pressed', 'false'));
}

/* =================== 🎙 Ovoz laboratoriyasi =================== */
const FX = [['plain', '🙂 Oddiy'], ['mouse', '🐿 Sincap'], ['giant', '🐻 Gigant'], ['robot', '🤖 Robot'], ['echo', '⛰ Aks-sado'], ['back', '🔄 Teskari']];
const VKEYS = [0, 2, 4, 5, 7, 9, 11, 12];
function labHtml() {
  return `<section class="card wx wlab"><h2>🎙 Ovoz laboratoriyasi</h2>
  <p class="mut small">Mikrofonga biror soʻz ayting yoki kuylang (5 soniyagacha). Keyin ovozingizni sehrli effektlar bilan tinglang va undan pianino yasang! Ovoz faqat shu qurilmada qoladi.</p>
  <div class="row"><button class="btn pom" data-act="labRec" aria-pressed="false">🎙 Yozish</button><span class="mut small" id="labst" aria-live="polite">${K.voice ? 'Ovozingiz tayyor.' : 'Hali yozilmagan.'}</span></div>
  <div class="row wfx" role="group" aria-label="Effektlar">${FX.map(([k, n]) => `<button class="btn ghost sm" data-act="labFx" data-k="${k}" aria-pressed="false"${K.voice ? '' : ' disabled'}>${n}</button>`).join('')}</div>
  <h3>Ovoz pianinosi</h3><div class="vkeys">${VKEYS.map((s, i) => `<button class="vkey" data-act="labKey" data-s="${s}" style="--h:${i * 40}"${K.voice ? '' : ' disabled'}>${solf(60 + s)}${s === 12 ? '²' : ''}</button>`).join('')}</div></section>`;
}
function labState(t) { const s = document.getElementById('labst'); if (s) s.textContent = t; }
function labEnable() { document.querySelectorAll('[data-act="labFx"], [data-act="labKey"]').forEach(b => { b.disabled = !K.voice; }); }
async function labRec(btn) {
  if (K.rec) { try { K.rec.mr.stop(); } catch { /* */ } return; }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { labState('Bu brauzerda mikrofon ishlamaydi.'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch { labState('Mikrofonga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering.'); return; }
  const chunks = [], mr = new MediaRecorder(stream);
  K.rec = { mr, stream, to: 0 };
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  mr.onstop = async () => {
    stream.getTracks().forEach(t => t.stop()); clearTimeout(K.rec?.to); K.rec = null;
    btn.textContent = '🎙 Yozish'; btn.setAttribute('aria-pressed', 'false'); btn.classList.remove('on');
    try {
      const buf = await ac().decodeAudioData(await new Blob(chunks).arrayBuffer());
      K.voice = trimSilence(buf); labState(`Ovozingiz tayyor (${K.voice.duration.toFixed(1)} s). Effektni tanlang!`); labEnable(); labPlay('plain');
    } catch { labState('Yozuvni ochib boʻlmadi. Yana urinib koʻring.'); }
  };
  mr.start(); btn.textContent = '⏹ Toʻxtatish'; btn.setAttribute('aria-pressed', 'true'); btn.classList.add('on'); labState('Yozilmoqda… gapiring yoki kuylang!');
  K.rec.to = setTimeout(() => { try { mr.state !== 'inactive' && mr.stop(); } catch { /* */ } }, 5000);
}
/** boshidagi/oxiridagi jimlikni kesish */
function trimSilence(b) {
  const d = b.getChannelData(0), th = 0.02; let a = 0, z = d.length - 1;
  while (a < d.length && Math.abs(d[a]) < th) a++; while (z > a && Math.abs(d[z]) < th) z--;
  a = Math.max(0, a - 800); z = Math.min(d.length, z + 2000);
  if (z - a < 2000) return b;
  const c = ac(), o = c.createBuffer(1, z - a, b.sampleRate), od = o.getChannelData(0);
  let pk = 0; for (let i = a; i < z; i++) pk = Math.max(pk, Math.abs(d[i]));
  const g = pk > 0 ? Math.min(4, 0.9 / pk) : 1; for (let i = a; i < z; i++) od[i - a] = d[i] * g;
  return o;
}
function labPlay(fx, rate = 1) {
  const c = ac(), b = K.voice; if (!b) return;
  if (c.state === 'suspended') c.resume().catch(() => { });
  K.fx = fx; document.querySelectorAll('[data-act="labFx"]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === fx)));
  const t = c.currentTime + 0.02, src = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.9;
  if (fx === 'back') { const r = c.createBuffer(1, b.length, b.sampleRate), s = b.getChannelData(0), d = r.getChannelData(0); for (let i = 0; i < s.length; i++) d[i] = s[s.length - 1 - i]; src.buffer = r; } else src.buffer = b;
  src.playbackRate.value = rate * (fx === 'mouse' ? 1.75 : fx === 'giant' ? 0.62 : 1);
  let node = src;
  if (fx === 'robot') { const m = c.createGain(), o = c.createOscillator(); m.gain.value = 0; o.frequency.value = 55; o.type = 'square'; o.connect(m.gain); src.connect(m); node = m; o.start(t); o.stop(t + b.duration / src.playbackRate.value + 0.1); }
  node.connect(g).connect(out());
  if (fx === 'echo') { const dl = c.createDelay(1), fb = c.createGain(); dl.delayTime.value = 0.28; fb.gain.value = 0.45; g.connect(dl).connect(fb).connect(dl); fb.connect(out()); setTimeout(() => { try { fb.disconnect(); } catch { /* */ } }, (b.duration / src.playbackRate.value + 3) * 1000); }
  src.start(t);
}

/* =================== 🎼 Orkestr dirijyori =================== */
const ORK_SONGS = ['yulduzcha', 'shodlik', 'aka', 'ordak', 'avliyolar', 'oynuri'];
const ROLES = [
  ['mel', 'Kuy', 'Asosiy kuyni chaladi', ['skripka', 'fleyta', 'fortepiano', 'truba', 'klarnet', 'dutor', 'nay']],
  ['sec', 'Ikkinchi ovoz', 'Kuyga uyqash pastroq ovoz', ['klarnet', 'alt', 'goboy', 'saksofon', 'valtorna', 'gijjak']],
  ['bas', 'Bas', 'Past, mustahkam ovoz', ['violonchel', 'kontrabas', 'basgitara', 'fagot', 'tuba']],
  ['rit', 'Ritm', 'Zarb beradi', ['doira', 'baraban', 'nogora', 'tamburin', 'konga']]
];
const O0 = () => ({ song: 'yulduzcha', bpm: 100, on: false, use: { mel: true, sec: true, bas: true, rit: true }, inst: { mel: 'skripka', sec: 'klarnet', bas: 'violonchel', rit: 'doira' }, taps: [] });
function orkHtml() {
  const o = K.o ||= O0();
  return `<section class="card wx"><h2>🎼 Orkestr dirijyori</h2>
  <p class="mut small">Siz — dirijyorsiz! Kuyni tanlang, har bir musiqachiga cholgʻu bering, kerak boʻlmaganini oʻchiring. «Dirijyor tayoqchasi»ni zarbga moslab bir necha marta bossangiz — orkestr sizning tempingizda chaladi.</p>
  <div class="row"><label class="ck">Kuy <select id="orksong">${ORK_SONGS.map(id => `<option value="${id}"${id === o.song ? ' selected' : ''}>${X.esc(SONG[id].n)}</option>`).join('')}</select></label>
   <label class="ck">Temp <input type="range" id="orkbpm" min="60" max="160" value="${o.bpm}" style="width:130px"> <output id="orkbpmv">${o.bpm}</output></label>
   <button class="btn ghost" data-act="orkTap">🪄 Dirijyor tayoqchasi</button></div>
  <div class="orkband">${ROLES.map(([k, n, d, list]) => `<div class="orkm${o.use[k] ? ' on' : ''}" data-role="${k}"><button class="orkt" data-act="orkUse" data-k="${k}" aria-pressed="${o.use[k]}"><b>${n}</b><small>${d}</small></button>
    <select data-orki="${k}" aria-label="${n}: cholgʻu">${list.map(id => `<option value="${id}"${o.inst[k] === id ? ' selected' : ''}>${X.esc(INST[id]?.n || id)}</option>`).join('')}</select><span class="orkn" data-orkn="${k}" aria-hidden="true">♪</span></div>`).join('')}</div>
  <div class="row"><button class="btn tq" data-act="orkPlay" aria-pressed="false">▶ Orkestr, boshla!</button><span class="orknow" id="orknow" aria-live="off"></span></div></section>`;
}
const SCALE = new Set([0, 2, 4, 5, 7, 9, 11]);
const below3 = m => (SCALE.has(((m - 3) % 12 + 12) % 12) ? m - 3 : m - 4);
const CHORDS = [[0, [0, 4, 7]], [7, [7, 11, 2]], [5, [5, 9, 0]], [9, [9, 0, 4]]];
const rootFor = pc => (CHORDS.find(([, set]) => set.includes(pc)) || CHORDS[0])[0];
function octIn(id, m) { const sh = fitShift(id, [[m, 1]]); return sh == null ? m : m + sh; }
function orkPlay(btn) {
  const o = K.o; if (o.on) { workExtraStop(); return; }
  workExtraStop(); o.on = true; btn.textContent = '⏹ Toʻxtatish'; btn.setAttribute('aria-pressed', 'true');
  const c = ac(); if (c.state === 'suspended') c.resume().catch(() => { });
  const S = SONG[o.song], mel = S.notes, beats = S.ts || 4;
  const melSh = fitShift(o.inst.mel, mel) ?? 0, secSh = fitShift(o.inst.sec, mel.map(([m, d]) => [m == null ? null : below3(m), d])) ?? 0;
  // voqealar roʻyxati: [zarb vaqti, rol, qiymat, davomiylik]
  const ev = []; let b = 0;
  for (const [m, d] of mel) { if (m != null) { ev.push([b, 'mel', m + melSh, d]); ev.push([b, 'sec', below3(m) + secSh, d]); } b += d; }
  const total = b;
  // bas: har 2 zarbda — shu oʻrindagi kuy notasiga mos akkord asosi
  for (let x = 0; x < total; x += 2) { let acc = 0, pc = 0; for (const [m, d] of mel) { if (acc + d > x && m != null) { pc = m % 12; break; } acc += d; } ev.push([x, 'bas', rootFor(pc), 2]); }
  for (let x = 0; x < total; x++) ev.push([x, 'rit', x % beats === 0 ? 0 : 1, 1]);
  ev.sort((p, q) => p[0] - q[0]);
  let i = 0, t0 = c.currentTime + 0.15, last = 0;
  const flash = (k, txt) => { const el = document.querySelector(`[data-orkn="${k}"]`); if (!el) return; el.textContent = txt; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 160); };
  const pump = () => {
    if (!o.on) return;
    const spb = 60 / o.bpm;
    // tempo oʻzgarsa ham joriy oʻrin saqlanadi
    while (i < ev.length) {
      const [x, role, v, d] = ev[i], t = t0 + (x - last) * spb;
      if (t > c.currentTime + 0.2) break;
      i++;
      if (!o.use[role]) continue;
      const id = o.inst[role], ms = Math.max(0, (t - c.currentTime) * 1000);
      if (role === 'rit') {
        const hits = INST[id]?.hits || []; const k = hits[v === 0 ? 0 : Math.min(1, hits.length - 1)]?.[0];
        if (id === 'baraban') { playHit(id, v === 0 ? 'kick' : x % 2 ? 'hat' : 'snare', t); } else if (k) playHit(id, k, t);
        setTimeout(() => flash('rit', v === 0 ? '●' : '•'), ms);
      } else {
        const m = role === 'bas' ? octIn(id, v + 36) : v;
        const st = playNote(id, m, d * spb * 0.92, t, true); if (typeof st === 'function') K.stops.push(st);
        setTimeout(() => { flash(role, solf(m)); if (role === 'mel') { const n = document.getElementById('orknow'); if (n) n.textContent = solf(m); } }, ms);
      }
    }
    if (K.stops.length > 24) K.stops.splice(0, K.stops.length - 24);
    if (i >= ev.length) { const endT = t0 + (total - last) * spb; if (c.currentTime > endT + 0.3) { workExtraStop(); const n = document.getElementById('orknow'); if (n) n.textContent = 'Bravo! 👏'; } }
  };
  // temp oʻzgarganda: hozirgi zarbdan qayta hisoblash
  o.retempo = nb => { const spb = 60 / o.bpm, now = c.currentTime, x = last + (now - t0) / spb; last = x; t0 = now; o.bpm = nb; };
  K.iv = setInterval(pump, 30); pump();
  warm(Object.values(o.inst));
}
function orkTap() {
  const o = K.o, now = performance.now(); o.taps = o.taps.filter(t => now - t < 3000); o.taps.push(now);
  if (o.taps.length >= 3) {
    const d = (o.taps[o.taps.length - 1] - o.taps[0]) / (o.taps.length - 1), bpm = Math.max(60, Math.min(160, Math.round(60000 / d)));
    setBpm(bpm);
  }
  const b = document.querySelector('[data-act="orkTap"]'); b?.classList.add('on'); setTimeout(() => b?.classList.remove('on'), 120);
}
function setBpm(v) { const o = K.o; if (o.on && o.retempo) o.retempo(v); else o.bpm = v; const r = document.getElementById('orkbpm'), out2 = document.getElementById('orkbpmv'); if (r) r.value = v; if (out2) out2.textContent = v; }

/* =================== 🎲 Sehrli zar =================== */
const PENTA = [60, 62, 64, 67, 69, 72, 74, 76];
const DLEN = [1, 1, 1, 0.5, 2];
const DKEY = 'mq.dice.v1';
const DINST = ['marimba', 'fortepiano', 'ksilofon', 'dutor', 'fleyta', 'chang'];
function diceNew() { return { notes: Array.from({ length: 8 }, () => [PENTA[(Math.random() * PENTA.length) | 0], DLEN[(Math.random() * DLEN.length) | 0]]), lock: Array(8).fill(false), inst: 'marimba' }; }
const saved = () => { try { return JSON.parse(localStorage.getItem(DKEY)) || []; } catch { return []; } };
function diceHtml() {
  const D = K.dice ||= diceNew();
  return `<section class="card wx"><h2>🎲 Sehrli zar</h2>
  <p class="mut small">Zarni tashlang — yangi kuy paydo boʻladi! Yoqqan notani 🔒 bilan qulflang: keyingi tashlashda u oʻzgarmaydi. Eng yaxshi kuylaringizni saqlang.</p>
  <div class="row"><button class="btn pom" data-act="diceRoll">🎲 Zar tashlash</button><button class="btn tq" data-act="diceGo" aria-pressed="false">▶ Chalish</button>
   <label class="ck">Cholgʻu <select id="diceinst">${DINST.map(id => `<option value="${id}"${D.inst === id ? ' selected' : ''}>${X.esc(INST[id]?.n || id)}</option>`).join('')}</select></label>
   <button class="btn ghost" data-act="diceSave">💾 Saqlash</button></div>
  <div class="zar" id="dice">${D.notes.map(([m, d], i) => `<div class="zcell${D.lock[i] ? ' lock' : ''}" style="--h:${PENTA.indexOf(m) * 40}"><b>${solf(m)}</b><small>${d === 0.5 ? '♪ qisqa' : d === 2 ? '𝅗𝅥 uzun' : '♩'}</small><button class="zlk" data-act="diceLock" data-i="${i}" aria-pressed="${D.lock[i]}" aria-label="${i + 1}-nota: qulflash">${D.lock[i] ? '🔒' : '🔓'}</button></div>`).join('')}</div>
  <div class="zsaved">${saved().map((s, i) => `<button class="btn ghost sm" data-act="diceLoad" data-i="${i}">♫ ${X.esc(s.name)}</button>`).join('') || '<span class="mut small">Saqlangan kuylar shu yerda chiqadi.</span>'}</div></section>`;
}
function diceRender() { const host = document.getElementById('dice')?.closest('section'); if (host) host.outerHTML = diceHtml(); }
function diceRoll() {
  const D = K.dice; D.notes = D.notes.map((n, i) => (D.lock[i] ? n : [PENTA[(Math.random() * PENTA.length) | 0], DLEN[(Math.random() * DLEN.length) | 0]]));
  // kuy Do bilan tugasin — eshitganda «tugallangan» tuyuladi
  if (!D.lock[7]) D.notes[7] = [60, 2];
  diceRender(); diceGo();
}
function diceGo() {
  workExtraStop();
  const D = K.dice, c = ac(); if (c.state === 'suspended') c.resume().catch(() => { });
  const spb = 60 / 112; let t = c.currentTime + 0.1;
  warm([D.inst]);
  D.notes.forEach(([m, d], i) => {
    const st = playNote(D.inst, m, d * spb * 0.9, t, true); if (typeof st === 'function') K.stops.push(st);
    const ms = (t - c.currentTime) * 1000; setTimeout(() => { const el = document.querySelectorAll('#dice .zcell')[i]; el?.classList.add('on'); setTimeout(() => el?.classList.remove('on'), Math.max(150, d * spb * 800)); }, ms);
    t += d * spb;
  });
}
function diceSave() {
  const list = saved(); const name = `Kuy ${list.length + 1}`;
  list.unshift({ name, notes: K.dice.notes, inst: K.dice.inst }); try { localStorage.setItem(DKEY, JSON.stringify(list.slice(0, 10))); } catch { /* */ }
  X.toast?.(`«${name}» saqlandi`); diceRender();
}

/* =================== umumiy =================== */
const LINKS = [['#chal', '🎓 Chalishni oʻrganish', 'Har bir cholgʻuda 30 tadan ortiq kuy'], ['#kuyyarat', '✍️ Kuy yaratish', '8 ta bastakorlik darsi'], ['#djmaktab', '🎧 DJ maktabi', '13 ta dars, 20 ta trek'],
  ['#uskunalar-bastakor', '🎹 Bastakor', 'Notalar bilan kuy yozish'], ['#uskunalar-loop', '🔁 Loop studiyasi', 'Ritm halqalari'], ['#uskunalar-dj', '🎚 DJ uskunalari', 'Pult, mikser, vinil']];
const linksHtml = () => `<section><h2>Yana ijod qilamiz</h2><div class="wlinks">${LINKS.map(([h, n, d]) => `<a class="wlink" href="${h}"><b>${n}</b><small>${d}</small></a>`).join('')}</div></section>`;
export const workExtraHtml = () => labHtml() + orkHtml() + diceHtml() + linksHtml();
export function mountWorkExtra() {
  const sb = document.getElementById('orksong'); if (sb) sb.onchange = () => { workExtraStop(); K.o.song = sb.value; };
  const r = document.getElementById('orkbpm'); if (r) r.oninput = () => setBpm(+r.value);
  document.querySelectorAll('[data-orki]').forEach(s => { s.onchange = () => { K.o.inst[s.dataset.orki] = s.value; warm([s.value]); }; });
  if (!K.lis) { K.lis = true; document.addEventListener('change', onDiceInst); }
  warm([...Object.values(K.o.inst), K.dice.inst]);
}
function onDiceInst(e) { if (e.target.id === 'diceinst') { K.dice.inst = e.target.value; warm([K.dice.inst]); } }
export const WXACT = {
  labRec: b => labRec(b),
  labFx: b => labPlay(b.dataset.k),
  labKey: b => labPlay(K.fx === 'back' || K.fx === 'echo' || K.fx === 'robot' ? K.fx : 'plain', 2 ** (+b.dataset.s / 12)),
  orkPlay: b => orkPlay(b),
  orkTap: () => orkTap(),
  orkUse: b => { const k = b.dataset.k, o = K.o; o.use[k] = !o.use[k]; b.setAttribute('aria-pressed', String(o.use[k])); b.closest('.orkm')?.classList.toggle('on', o.use[k]); },
  diceRoll: () => diceRoll(),
  diceGo: () => diceGo(),
  diceLock: b => { const i = +b.dataset.i, D = K.dice; D.lock[i] = !D.lock[i]; diceRender(); },
  diceSave: () => diceSave(),
  diceLoad: b => { const s = saved()[+b.dataset.i]; if (!s) return; K.dice = { notes: s.notes, lock: Array(8).fill(false), inst: s.inst || 'marimba' }; diceRender(); diceGo(); }
};
