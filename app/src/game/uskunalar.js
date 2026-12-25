// «Uskunalar» boʻlimi: ikki boʻlim — milliy va zamonaviy cholgʻular. Har birini ekranda chalish (haqiqiy ovoz yozuvlari),
// haqiqiy fotosurati, qiziqarli maʼlumot va oʻyinlar: Aks-sado (kuyni takrorlash), Ritmni takrorla (zarbli cholgʻular),
// Qaysi cholgʻu? (ovozdan tanish, har boʻlim uchun alohida), Milliymi yoki zamonaviymi? (ovozdan boʻlimni topish).
import { INSTRUMENTS, INST, FAMILIES, SECTIONS, isMelodic, isSustained, instKeys, instArt } from '../lib/instruments.js';
import { PHOTO } from '../lib/instphoto.js';
import { playNote, playHit, degreeName, degreeColor, degreeMidi, loadSampleList, loadInstrument, hasSamples, demoInfo, playDemo, stopDemo, demoPlaying, sampleCredit } from '../lib/instsound.js';
import { ac } from '../lib/audio.js';
import { tunesFor, tuneSec } from '../lib/tunes.js';
import { hasFull, fullHtml, mountFull } from './fullinst.js';

let X = null; // { app, esc, hero, voice, spk, praise }
const U = { id: null, g: null, timers: [], real: {} };
const Q = { round: 0, score: 0, target: null, opts: [], ans: null, sec: 'milliy' };
const ROUNDS = 5;
const SEC = Object.fromEntries(SECTIONS.map(s => [s[0], s]));
const ofSec = sec => INSTRUMENTS.filter(x => x.sec === sec);

/** Cholgʻuning haqiqiy fotosurati (boʻlmasa — chizmasi) */
export function instPhoto(id, cls = 'uphoto') {
  const p = PHOTO[id];
  if (!p) return `<span class="uthumb">${instArt(id)}</span>`;
  return `<img class="${cls}" src="${import.meta.env?.BASE_URL || '/'}img/inst/${id}.jpg" width="${p.w}" height="${p.h}" alt="${X ? X.esc(INST[id].n) : INST[id].n} — fotosurat" loading="lazy" decoding="async">`;
}
const photoCredit = id => { const p = PHOTO[id]; return p ? `Rasm: ${X.esc(p.by)}, ${X.esc(p.lic)} — <a href="${X.esc(p.src)}" target="_blank" rel="noopener">Wikimedia Commons</a>` : ''; };

const later = (f, ms) => { U.timers.push(setTimeout(f, ms)); };
export function uskStop() { U.timers.forEach(clearTimeout); U.timers = []; U.g = null; stopDemo(); demoBtn(); tuneStop(); if (U.kStop) { U.kStop(); U.kStop = null; } U.full?.destroy(); U.full = null; }

/* ---------- namuna kuylar: oldindan rejalashtiruvchi (lookahead) — toʻxtatilganda kelajakdagi notalar chalinmaydi ---------- */
let TP = null; // { id, tune, i, t, iv, stops }
function tuneStop() {
  if (!TP) return;
  clearInterval(TP.iv); TP.stops.forEach(f => { try { f(); } catch { /* */ } }); TP = null;
  document.querySelectorAll('[data-act="uTune"]').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('on'); });
}
function tuneEvent(id, ev, t, dur) {
  const x = INST[id], v = ev[0], c = ac(), ms = Math.max(0, (t - c.currentTime) * 1000);
  if (v == null) return;
  if (TP.tune.kind === 'key') { const m = instKeys(id)[v]; const st = playNote(id, m, dur * 0.95, t); if (typeof st === 'function') TP.stops.push(st); later(() => flash(`.ukey[data-key="${m}"], .uart [data-k="${v}"]`, 'on', Math.min(600, dur * 900)), ms); return; }
  if (TP.tune.kind === 'hit') {
    [].concat(v).forEach(h => { const k = typeof h === 'number' ? x.hits[h % x.hits.length][0] : h; playHit(id, k, t); later(() => flash(`.ukey[data-hitkey="${k}"]`), ms); });
    return;
  }
  const m = degreeMidi(v, x.base), st = playNote(id, m, dur * 0.92, t);
  if (typeof st === 'function' && isSus(id)) TP.stops.push(st);
  later(() => { flash(`.ukey[data-key="${m}"]`, 'on', Math.min(500, dur * 900)); flash(`.uart .pkey[data-midi="${m}"], .uart .xbar[data-midi="${m}"], .uart [data-deg="${v}"]`, 'on', 220); }, ms);
}
async function tunePlay(id, tid, btn) {
  const same = TP && TP.id === id && TP.tune.id === tid;
  uskStop(); if (same) return;
  const tune = tunesFor(id).find(t => t.id === tid); if (!tune) return;
  btn?.setAttribute('aria-pressed', 'true'); btn?.classList.add('on');
  await warmUp(id);
  if (U.id !== id || btn?.getAttribute('aria-pressed') !== 'true') return;
  const c = ac(), spb = 60 / tune.bpm, list = tune.notes || tune.steps;
  TP = { id, tune, i: 0, t: c.currentTime + 0.12, stops: [], iv: 0 };
  const me = TP;
  const pump = () => {
    if (TP !== me) return;
    while (me.i < list.length && me.t < c.currentTime + 0.25) { const ev = list[me.i++], d = ev[1] * spb; tuneEvent(id, ev, me.t, d); me.t += d; }
    if (me.i >= list.length && c.currentTime > me.t + 0.3) tuneStop();
    if (me.stops.length > 16) me.stops.splice(0, me.stops.length - 16);
  };
  me.iv = setInterval(pump, 50); pump();
}
const say = text => { if (X.voice.auto) X.voice.speak(text, 'guide'); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const ICON_STAFF = `<svg viewBox="0 0 200 90" aria-hidden="true">${[0, 1, 2, 3, 4].map(k => `<line x1="8" x2="192" y1="${22 + k * 11}" y2="${22 + k * 11}" stroke="#5b4636" stroke-width="2"/>`).join('')}${[[40, 77, '#e53935'], [72, 60, '#fdd835'], [104, 44, '#00acc1'], [136, 55, '#43a047'], [168, 38, '#8e24aa']].map(([x, y, c]) => `<line x1="${x + 8}" x2="${x + 8}" y1="${y}" y2="${y - 34}" stroke="#2b1d14" stroke-width="2.5"/><ellipse cx="${x}" cy="${y}" rx="9" ry="6.5" transform="rotate(-20 ${x} ${y})" fill="${c}" stroke="#2b1d14"/>`).join('')}</svg>`;
const ICON_EAR = `<svg viewBox="0 0 200 90" aria-hidden="true"><path d="M86 70c-8 0-12-6-12-12 0-10 10-12 10-24a20 20 0 0 1 40 0c0 8-4 12-8 16" fill="none" stroke="#5b4636" stroke-width="7" stroke-linecap="round"/><path d="M96 36a8 8 0 0 1 16 0" fill="none" stroke="#5b4636" stroke-width="5" stroke-linecap="round"/>${[0, 1, 2].map(k => `<path d="M${140 + k * 12} ${30 - k * 4}q10 15 0 30" fill="none" stroke="#e53935" stroke-width="4" stroke-linecap="round" opacity="${1 - k * 0.25}"/>`).join('')}<text x="44" y="62" font-size="40" font-weight="800" fill="#fb8c00">?</text></svg>`;
const ICON_VS = `<svg viewBox="0 0 200 90" aria-hidden="true"><circle cx="56" cy="45" r="32" fill="#a35d27"/><circle cx="144" cy="45" r="32" fill="#1e88e5"/><text x="56" y="53" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">M</text><text x="144" y="53" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">Z</text><text x="100" y="54" text-anchor="middle" font-size="20" font-weight="800" fill="#5b4636">?</text></svg>`;
const ICON_DJ = `<svg viewBox="0 0 200 90" aria-hidden="true"><rect x="6" y="8" width="188" height="76" rx="14" fill="#2d2440"/><circle cx="52" cy="46" r="30" fill="#151020"/><circle cx="52" cy="46" r="20" fill="none" stroke="#3b3152" stroke-width="2"/><circle cx="52" cy="46" r="7" fill="#e53935"/><circle cx="148" cy="46" r="30" fill="#151020"/><circle cx="148" cy="46" r="20" fill="none" stroke="#3b3152" stroke-width="2"/><circle cx="148" cy="46" r="7" fill="#1e88e5"/><rect x="92" y="20" width="16" height="52" rx="4" fill="#3b3152"/><rect x="90" y="38" width="20" height="10" rx="3" fill="#fdd835"/></svg>`;

/* ---------- roʻyxat: bosh sahifa (ikki boʻlim) va boʻlim sahifasi ---------- */
const DJ_COL = ['djpult', 'vinil', 'sempler', 'launchpad'];
const card = x => `<a class="ucard" href="#uskuna-${x.id}" style="--c:${x.color}"><span class="uimg">${instPhoto(x.id)}</span><b>${x.n}</b></a>`;
export function vUsk(sec = '') {
  uskStop();
  if (SEC[sec]) return vSection(sec);
  const intro = 'Bu yerda oʻzbek milliy cholgʻulari, zamonaviy cholgʻular hamda DJ va elektron uskunalar bor. Boʻlimni tanlang!';
  const collage = s => ofSec(s).slice(0, 4).map(x => instPhoto(x.id, 'ucol')).join('');
  X.app.innerHTML = `<div class="wrap usk"><div class="hero"><div><h1>Uskunalar</h1><p class="mut">Cholgʻularni bosib, chalib koʻring: har birining haqiqiy ovozi va fotosurati bor.</p></div></div>
  <div class="ugide"><div class="mini-hero">${X.hero('guide')}</div><div class="bubble">${X.spk(intro, 'guide')}${X.esc(intro)}</div></div>
  <div class="usecs">${SECTIONS.map(([s, n, d, c]) => `<a class="usec" href="#uskunalar-${s}" style="--c:${c}"><span class="ucols">${collage(s)}</span><b>${n}</b><small class="mut">${d}</small><span class="ucount">${ofSec(s).length} ta cholgʻu</span></a>`).join('')}
    <a class="usec" href="#uskunalar-dj" style="--c:#6a1b9a"><span class="ucols">${DJ_COL.map(id => `<img class="ucol" src="${import.meta.env?.BASE_URL || '/'}img/inst/${id}.jpg" width="${PHOTO[id]?.w || 4}" height="${PHOTO[id]?.h || 3}" alt="" loading="lazy" decoding="async">`).join('')}</span><b>DJ va elektron uskunalar</b><small class="mut">DJ pulti, vinil pleyer, mikser, sempler, drum-mashina va launchpad — haqiqiysidek ishlaydi</small><span class="ucount">6 ta uskuna</span></a></div>
  <section><h2>Oʻyinlar</h2><div class="ucards">
    <a class="ucard scard" href="#uskunalar-oyin" style="--c:#a35d27"><span class="uthumb">${ICON_EAR}</span><b>Qaysi milliy cholgʻu?</b><small class="mut">Ovozidan tanish</small></a>
    <a class="ucard scard" href="#uskunalar-oyin-z" style="--c:#1e88e5"><span class="uthumb">${ICON_EAR}</span><b>Qaysi zamonaviy cholgʻu?</b><small class="mut">Ovozidan tanish</small></a>
    <a class="ucard scard" href="#uskunalar-farq" style="--c:#2e7d32"><span class="uthumb">${ICON_VS}</span><b>Milliymi yoki zamonaviymi?</b><small class="mut">Ovozga qarab boʻlimni toping</small></a></div></section>
  <section><h2>Ijodxona</h2><p class="mut small">Oʻz kuyingizni notalar bilan yozing yoki DJ boʻlib, ritm va kuylarni aralashtiring.</p><div class="ucards">
    <a class="ucard scard" href="#uskunalar-bastakor" style="--c:#1e88e5"><span class="uthumb">${ICON_STAFF}</span><b>Bastakor</b><small class="mut">Notalar bilan kuy yaratish</small></a>
    <a class="ucard scard" href="#uskunalar-dj-djpult" style="--c:#6a1b9a"><span class="uthumb">${ICON_DJ}</span><b>DJ pulti</b><small class="mut">Ikki trekni aralashtirish</small></a>
    <a class="ucard scard" href="#uskunalar-loop" style="--c:#8e24aa"><span class="uthumb">${ICON_DJ}</span><b>Loop studiyasi</b><small class="mut">Ritm, bas va kuyni tugmalar bilan yoqish</small></a></div></section></div>`;
}
function vSection(sec) {
  const [, n, d] = SEC[sec], other = SECTIONS.find(s => s[0] !== sec);
  const intro = sec === 'milliy' ? 'Bular — oʻzbek xalqining milliy cholgʻulari. Birini tanlab, chalib koʻring!' : 'Bular — butun dunyoda chalinadigan zamonaviy cholgʻular. Birini tanlab, chalib koʻring!';
  X.app.innerHTML = `<div class="wrap usk"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="uskunalar">← Uskunalar</button><h2>${n}</h2><a class="btn ghost sm" href="#uskunalar-${other[0]}">${other[1]} →</a></div>
  <p class="mut">${d}</p>
  <div class="ugide"><div class="mini-hero">${X.hero('guide')}</div><div class="bubble">${X.spk(intro, 'guide')}${X.esc(intro)}</div></div>
  <div class="row"><a class="btn pom" href="#uskunalar-oyin${sec === 'milliy' ? '' : '-z'}">Oʻyin: Qaysi cholgʻu?</a><a class="btn ghost" href="#uskunalar-farq">Milliymi yoki zamonaviymi?</a></div>
  ${FAMILIES.map(([f, fn, fd]) => {
    const L = ofSec(sec).filter(x => x.fam === f);
    return L.length ? `<section><h2>${fn}</h2><p class="mut small">${fd}</p><div class="ucards">${L.map(card).join('')}</div></section>` : '';
  }).join('')}</div>`;
}

/* ---------- bitta cholgʻu ---------- */
const HOW = {
  akkordeon: 'Klavishlarni bosing: akkordeonning mehlari havo haydaydi, tilchalar kuylaydi. Rangli nuqta — pastdagi notaning rangi.',
  arfa: 'Torlarni chering: uzun torlar past, kalta torlar baland. Qizil tor — «Do», koʻk tor — «Fa».',
  ksilofon: 'Plastinkalarga uring: uzun plastinka past, kalta plastinka baland ovoz beradi.',
  baraban: 'Barabanlar va tarelkalarga uring: katta baraban — «bum», kichik baraban — «chak», tarelka — «chiss».',
  truba: 'Klapanlarni bosing yoki pastdagi tugmalardan notani tanlang.',
  changovuz: 'Tilchani chering — «ding», ramkani bosing — «vau». Pastdagi tugmalar ham chaladi.',
  qayroq: 'Chap juft toshlarni bosing — «tak», oʻng juftni — «tirr».',
  sato: 'Torni bosing — kamon tortiladi. Dastaning qayerini bossangiz, oʻsha parda chalinadi.',
  organ: 'Klavishlarni bosing: organ quvurlariga havo kiradi va ular kuylaydi. Klavishni qancha ushlab tursangiz, nota shuncha choʻziladi.',
  marimba: 'Plastinkalarga uring: ostidagi quvurlar ovozni kuchaytiradi. Uzun plastinka — past, kalta — baland.',
  glokenshpil: 'Metall plastinkalarga uring — qoʻngʻiroqchadek jaranglaydi.',
  qongiroqlar: 'Quvurlarga uring: uzun quvur past, kalta quvur baland ovoz beradi.',
  timpani: 'Litavralarga uring: katta qozon past, kichigi baland nota chaladi. Ustidagi yozuv — notasi.',
  trombon: 'Kulisa holatini tanlang: 1 — eng qisqa (baland), 7 — eng uzun (past). Pastdagi tugmalar ham chaladi.',
  valtorna: 'Klapanlarni bosing yoki pastdagi tugmalardan notani tanlang.',
  tuba: 'Klapanlarni bosing yoki pastdagi tugmalardan notani tanlang.',
  garmonika: 'Teshiklarga «puflang» — bosing: chapdagi teshiklar past, oʻngdagilar baland.',
  uchburchak: 'Uchburchakka uring — «ding». Tepadagi ushlagichni bossangiz — ovoz qisqa «jim» boʻladi. Ichini bossangiz — tez-tez «trel».',
  tamburin: 'Oʻrtasiga uring — «chak», jarangdoqlarini bosing — «shiq».',
  konga: 'Kongalarga kaft bilan uring: kattasi past, kichigi baland.',
  marakas: 'Marakaslarni bosing — ular shiqillaydi.',
  kastanyet: 'Qobiqchalarni bosing — «chak-chik»!',
  gong: 'Gongning oʻrtasiga uring — kuchli «gong», chetiga — yengil ovoz.'
};
export function vInst(id) {
  uskStop();
  const x = INST[id];
  if (!x) { location.hash = 'uskunalar'; return; }
  U.id = id;
  const mel = isMelodic(id), keys = mel ? instKeys(id) : [];
  const row = mel
    ? keys.map((m, i) => `<button class="ukey" data-key="${m}" style="--kc:${x.keys ? x.color : degreeColor(i)}"><b>${x.keyNames ? x.keyNames[i] : degreeName(i)}</b><kbd>${i + 1}</kbd></button>`).join('')
    : x.hits.map(([k, n, h], i) => `<button class="ukey uhit" data-hitkey="${k}" style="--kc:${['#c0392b', '#a84c10', '#5d6d6e', '#2e6b8a', '#7b5e10'][i]}"><b>${n}</b><small>${h}</small><kbd>${i + 1}</kbd></button>`).join('');
  const how = HOW[id] || { chertma: 'Torni bosing: dastaning qayerini bossangiz, oʻsha parda chalinadi. Pastdagi rangli tugmalar — notalar.', kamonli: 'Torni bosing — kamon tortiladi. Dastaning qayerini bossangiz, oʻsha nota chiqadi.', urma: 'Har bir tor — alohida nota. Uzun torlar past, kalta torlar baland chalinadi.', puflama: x.keys ? 'Karnayni bosing yoki pastdagi tugmalardan tanlang.' : 'Teshiklarni bosing: har teshik rangi pastdagi notaning rangi bilan bir xil.', zarbli: x.id === 'doira' ? 'Doiraning oʻrtasiga, chetiga yoki halqachalariga uring.' : 'Katta yoki kichik nogʻoraga uring.', klavishli: 'Klavishlarni bosing: oq klavishdagi rangli nuqta — pastdagi notaning rangi. Qora klavishlar — oraliq notalar.' }[x.fam];
  const game = mel ? ['uEcho', 'Aks-sado oʻyini', 'Cholgʻu kuy chaladi — siz takrorlang!'] : ['uRhythm', 'Ritmni takrorla', `${x.n} zarblarini eshiting va takrorlang!`];
  const [, secName] = SEC[x.sec];
  X.app.innerHTML = `<div class="wrap usk"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="uskunalar-${x.sec}">← ${secName}</button><h2>${x.n}</h2><span class="mut small" id="usrc"></span><a class="btn pom sm" href="#chal-${id}">🎓 Chalishni oʻrganish — 30 ta ${hasFull(id) ? 'kuy' : 'ritm'}</a></div>
  <div class="usk-stage card" style="--c:${x.color}"><div class="uart">${instArt(id)}</div><p class="mut small uhow">${how}</p><div class="ukeys${mel ? '' : ' hits'}">${row}</div></div>
  ${hasFull(id) ? `<section class="card ufull" id="ufull"><h3>Toʻliq cholgʻu — haqiqiy diapazon</h3>${fullHtml(id, X.esc)}</section>` : ''}
  <div id="udemo" class="udemo" hidden></div><p id="ucred" class="mut small ucred" hidden></p>
  <div class="grid2"><section class="card"><h3>Haqiqiy koʻrinishi</h3><figure class="ufig">${instPhoto(id, 'uphoto big')}<figcaption class="mut small">${photoCredit(id)}</figcaption></figure></section>
  <section class="card"><h3>Bilasizmi?</h3><div class="ugide"><div class="mini-hero">${X.hero('guide')}</div><div class="bubble">${X.spk(x.fact, 'guide')}${X.esc(x.fact)}</div></div></section></div>
  <section class="card"><h3>Namuna ${mel ? 'kuylar' : 'ritmlar'}</h3><p class="mut small">${x.n} oʻz ovozi bilan chaladi — kuy chalinayotganda ${mel ? 'notalar' : 'zarblar'} yorishadi. Qayta bossangiz, toʻxtaydi.</p>
  <div class="utunes">${tunesFor(id).map(t => `<button class="utune" data-act="uTune" data-t="${t.id}" aria-pressed="false"><b>▶ ${X.esc(t.n)}</b><small class="mut">${X.esc(t.d)} · ${Math.round(tuneSec(t))} s</small></button>`).join('')}</div></section>
  <section class="card"><h3>${game[1]}</h3><p class="mut small">${game[2]}</p><div id="ugame" aria-live="polite"><button class="btn tq" data-act="${game[0]}">Boshlash</button></div></section></div>`;
  srcLabel(id);
  if (hasFull(id)) U.full = mountFull(document.getElementById('ufull'), id);
  loadSampleList(import.meta.env.BASE_URL).then(() => { if (U.id === id) demoBox(id); return hasSamples(id) ? loadInstrument(id) : false; }).then(ok => { U.real[id] = !!ok; if (U.id === id) srcLabel(id); });
}
/* haqiqiy ijrodan parcha: «🎧 Haqiqiy ijroni tinglang» */
function demoBox(id) {
  const el = document.getElementById('udemo'), d = demoInfo(id), cr = document.getElementById('ucred'), c = sampleCredit(id);
  if (cr && c) { cr.textContent = 'Ovoz yozuvlari: ' + c; cr.hidden = false; }
  if (!el || !d) return;
  el.innerHTML = `<button class="btn pom" data-act="uDemo" aria-pressed="false">🎧 Haqiqiy ijroni tinglang</button>${d.cap ? `<small class="mut">${X.esc(d.cap)}</small>` : ''}`;
  el.hidden = false;
}
function demoBtn(state = demoPlaying() ? 'play' : 'idle') {
  const b = document.querySelector('[data-act="uDemo"]'); if (!b) return;
  b.textContent = { idle: '🎧 Haqiqiy ijroni tinglang', load: '⏳ Yuklanmoqda…', play: '⏹ Toʻxtatish', err: '⚠ Ochilmadi — yana bosing' }[state];
  b.setAttribute('aria-pressed', state === 'play' || state === 'load' ? 'true' : 'false');
}
async function toggleDemo() {
  if (demoPlaying()) { stopDemo(); return demoBtn('idle'); }
  if (U.demoLoad) return;
  const id = U.id; U.timers.forEach(clearTimeout); U.timers = []; U.g = null;
  U.demoLoad = true; demoBtn('load');
  try { const ok = await playDemo(id, () => demoBtn('idle')); if (U.id === id) demoBtn(ok ? 'play' : 'idle'); }
  catch { if (U.id === id) demoBtn('err'); }
  finally { U.demoLoad = false; }
}
function srcLabel(id) {
  const el = document.getElementById('usrc');
  if (el) el.textContent = U.real[id] ? '🎙 Haqiqiy ovoz yozuvi' : demoInfo(id) ? 'Tugmalar: sintez ovozi · haqiqiy ijro — pastda' : 'Ovoz: sintez (haqiqiy yozuv hali qoʻshilmagan)';
}

// tugma yoki tor yorishadi
function flash(sel, cls = 'on', ms = 220) {
  document.querySelectorAll(sel).forEach(el => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); });
}
// Nota davomiyligi (soniya): [erkin chalish, oʻyin]. Puflama va kamonli cholgʻular choʻziladi
// (yozuvning barqaror qismi takrorlanadi), karnay — uzun «puflash». Chertma/urma — yozuv oʻzi soʻnadi.
const DUR = { karnay: [2.2, 1.1], sustain: [1.2, 0.55], pluck: [0.5, 0.5] };
const isSus = id => id === 'karnay' || isSustained(id);
const durOf = (id, game) => (id === 'karnay' ? DUR.karnay : isSus(id) ? DUR.sustain : DUR.pluck)[game ? 1 : 0];
const stepMs = () => (U.id === 'karnay' ? 1350 : 650);
function sound(v, game = false) {
  const id = U.id;
  if (typeof v === 'number') {
    const d = durOf(id, game);
    if (isSus(id)) { // bitta ijrochi: yangi nota oldingisini almashtiradi (ustma-ust gʻovur boʻlmasin)
      if (U.kStop) { U.kStop(); U.kStop = null; }
      const st = playNote(id, v, d);
      if (typeof st === 'function') U.kStop = st;
    } else playNote(id, v, d);
    flash(`.ukey[data-key="${v}"]`, 'on', !game && isSus(id) ? 600 : 220);
    flash(`.uart .pkey[data-midi="${v}"], .uart .xbar[data-midi="${v}"]`, 'on', 220); // klavish / plastinka ham yorishadi
  }
  else { playHit(id, v); flash(`.ukey[data-hitkey="${v}"]`); flash(`.uart svg`, 'thump', 160); }
}

/* ---------- oʻyinlar: aks-sado va ritm ---------- */
function gStatus(html) { const el = document.getElementById('ugame'); if (el) el.innerHTML = html; }
function gRound() {
  const g = U.g; if (!g) return;
  const pool = g.mel ? instKeys(U.id).slice(0, U.id === 'karnay' ? 3 : 6) : INST[U.id].hits.map(h => h[0]);
  g.seq = Array.from({ length: g.lvl + 1 }, () => pool[Math.floor(Math.random() * pool.length)]);
  g.i = 0; g.busy = true;
  gStatus(`<p><b>${g.lvl}-bosqich.</b> Diqqat bilan tinglang…</p>${dots(g)}`);
  g.seq.forEach((v, k) => later(() => sound(v, true), 300 + k * stepMs()));
  later(() => { if (U.g !== g) return; g.busy = false; gStatus(`<p><b>${g.lvl}-bosqich.</b> Endi siz takrorlang!</p>${dots(g)}<button class="btn ghost sm" data-act="uReplay">Yana tinglash</button>`); }, 300 + g.seq.length * stepMs());
}
const dots = g => `<div class="udots">${g.seq.map((_, k) => `<i class="${k < g.i ? 'ok' : ''}"></i>`).join('')}</div>`;
function gInput(v) {
  const g = U.g; if (!g || g.busy) return;
  if (v !== g.seq[g.i]) {
    g.busy = true; g.miss++;
    gStatus(`<p class="uno">Biroz boshqacha edi. Yana tinglang!</p>${dots(g)}`);
    later(gReplay, 1100);
    return;
  }
  g.i++;
  if (g.i < g.seq.length) return gStatus(`<p><b>${g.lvl}-bosqich.</b> Davom eting…</p>${dots(g)}`);
  g.busy = true;
  if (g.lvl >= 5) {
    const msg = `Ajoyib! Siz haqiqiy sozandasiz! ${g.miss ? '' : 'Bitta ham xato qilmadingiz!'}`;
    gStatus(`<p class="uok"><b>${X.esc(msg)}</b></p><button class="btn tq" data-act="${g.mel ? 'uEcho' : 'uRhythm'}">Yana oʻynash</button>`);
    say(msg); U.g = null; return;
  }
  const p = X.praise();
  gStatus(`<p class="uok"><b>${X.esc(p)}</b> Keyingi bosqich…</p>${dots(g)}`);
  say(p);
  g.lvl++; later(gRound, 1400);
}
function gReplay() {
  const g = U.g; if (!g) return;
  g.i = 0; g.busy = true;
  gStatus(`<p>Tinglang…</p>${dots(g)}`);
  g.seq.forEach((v, k) => later(() => sound(v, true), 200 + k * stepMs()));
  later(() => { if (U.g !== g) return; g.busy = false; gStatus(`<p>Endi siz takrorlang!</p>${dots(g)}<button class="btn ghost sm" data-act="uReplay">Yana tinglash</button>`); }, 200 + g.seq.length * stepMs());
}
function gStart(mel) {
  uskStop(); ac();
  U.g = { mel, lvl: 1, seq: [], i: 0, busy: true, miss: 0 };
  say(mel ? 'Tinglang va takrorlang!' : 'Zarblarni tinglang va takrorlang!');
  gRound();
}

/* ---------- Qaysi cholgʻu? ---------- */
export function signature(id, t0 = ac().currentTime + 0.05) {
  const x = INST[id];
  if (!isMelodic(id)) {
    const [pat, step] = {
      doira: [['bum', 'tak', 'tak', 'bum', 'shiq'], 0.3], nogora: [['dum', 'tak', 'dum', 'dum', 'tak'], 0.3],
      baraban: [['kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'snare', 'crash'], 0.25], changovuz: [['ding', 'vau'], 0.7], qayroq: [['tak', 'tak', 'tir', 'tak'], 0.35]
    }[id] || [x.hits.map(h => h[0]), 0.3];
    pat.forEach((k, i) => playHit(id, k, t0 + i * step));
    return;
  }
  const ks = instKeys(id), seq = x.keys ? [1, 2, 1] : [0, 2, 4, 7, 4];
  const [d, step] = x.keys ? [0.75, 0.85] : [0.42, 0.45]; // karnay: kamroq, lekin uzunroq puflashlar
  seq.forEach((k, i) => playNote(id, ks[Math.min(k, ks.length - 1)], d, t0 + i * step));
}
/** Ovozi tinglanadigan cholgʻu: yozuvi yuklanmagan boʻlsa — avval yuklab olinadi (sintez emas, haqiqiy ovoz eshitilsin) */
async function warmUp(id) {
  try { await loadSampleList(import.meta.env.BASE_URL); if (hasSamples(id)) await Promise.race([loadInstrument(id), new Promise(r => setTimeout(r, 4000))]); } catch { /* sintez bilan chalinadi */ }
}
function qNew() {
  const all = ofSec(Q.sec).map(x => x.id), target = all[Math.floor(Math.random() * all.length)];
  const others = shuffle(all.filter(i => i !== target && INST[i].fam !== INST[target].fam)).slice(0, 2);
  Q.target = target; Q.opts = shuffle([target, ...others]); Q.ans = null;
}
export function vQuiz(reset = true, sec = Q.sec) {
  uskStop();
  if (reset) { Q.sec = SEC[sec] ? sec : 'milliy'; Q.round = 0; Q.score = 0; qNew(); }
  const title = Q.sec === 'milliy' ? 'Qaysi milliy cholgʻu?' : 'Qaysi zamonaviy cholgʻu?', back = `<button class="btn ghost sm" data-act="go" data-h="uskunalar-${Q.sec}">← ${SEC[Q.sec][1]}</button>`;
  if (Q.round >= ROUNDS) {
    const msg = Q.score === ROUNDS ? 'Barakalla! Hamma cholgʻuni topdingiz!' : Q.score >= 3 ? 'Juda yaxshi! Cholgʻularni yaxshi taniysiz.' : 'Yaxshi harakat! Cholgʻularni yana tinglab koʻring.';
    say(msg);
    X.app.innerHTML = `<div class="wrap usk"><div class="bar">${back}<h2>${title}</h2></div><div class="card uquiz-end"><div class="mini-hero">${X.hero('guide')}</div><h2>${X.spk(msg, 'guide')} ${X.esc(msg)}</h2><p class="big">${Q.score} / ${ROUNDS}</p><button class="btn tq" data-act="uQuizNew">Yana oʻynash</button></div></div>`;
    return;
  }
  const done = Q.ans != null, ok = Q.ans === Q.target;
  X.app.innerHTML = `<div class="wrap usk"><div class="bar">${back}<h2>${title}</h2><span class="mut small">${Q.round + 1} / ${ROUNDS} · ${Q.score} ta toʻgʻri</span></div>
  <div class="card"><div class="row"><button class="btn tq" data-act="uQuizPlay">▶ Tinglash</button><span class="mut">Ovozni tinglang va qaysi cholgʻu ekanini toping.</span></div>
  <div class="uopts">${Q.opts.map(i => `<button class="uopt ${done ? (i === Q.target ? 'ok' : i === Q.ans ? 'no' : '') : ''}" data-act="uQuizAns" data-i="${i}" ${done ? 'disabled' : ''}><span class="uimg">${instPhoto(i)}</span><b>${INST[i].n}</b></button>`).join('')}</div>
  ${done ? `<p class="${ok ? 'uok' : 'uno'}"><b>${ok ? X.esc(X.praise()) : `Bu — ${INST[Q.target].n}.`}</b> ${X.esc(INST[Q.target].fact.split('.')[0])}.</p><button class="btn tq" data-act="uQuizNext">Keyingisi →</button>` : ''}</div></div>`;
  if (!done) { const t = Q.target; warmUp(t).then(() => { if (Q.target === t && Q.ans == null && location.hash.startsWith('#uskunalar-oyin')) later(() => signature(t), 150); }); }
}

/* ---------- Milliymi yoki zamonaviymi? ---------- */
const F = { round: 0, score: 0, target: null, ans: null, used: [] };
function fNew() {
  // boʻlimlar navbatma-navbat emas, tasodifiy; bir cholgʻu bir oʻyinda takrorlanmaydi
  const sec = Math.random() < 0.5 ? 'milliy' : 'zamonaviy', pool = ofSec(sec).map(x => x.id).filter(i => !F.used.includes(i));
  F.target = pool[Math.floor(Math.random() * pool.length)]; F.used.push(F.target); F.ans = null;
}
export function vFarq(reset = true) {
  uskStop();
  if (reset) { F.round = 0; F.score = 0; F.used = []; fNew(); }
  const back = '<button class="btn ghost sm" data-act="go" data-h="uskunalar">← Uskunalar</button>';
  if (F.round >= ROUNDS) {
    const msg = F.score === ROUNDS ? 'Barakalla! Milliy va zamonaviy cholgʻularni ajoyib farqlaysiz!' : F.score >= 3 ? 'Juda yaxshi! Cholgʻularni yaxshi farqlaysiz.' : 'Yaxshi harakat! Cholgʻularni yana tinglab koʻring.';
    say(msg);
    X.app.innerHTML = `<div class="wrap usk"><div class="bar">${back}<h2>Milliymi yoki zamonaviymi?</h2></div><div class="card uquiz-end"><div class="mini-hero">${X.hero('guide')}</div><h2>${X.spk(msg, 'guide')} ${X.esc(msg)}</h2><p class="big">${F.score} / ${ROUNDS}</p><button class="btn tq" data-act="uFarqNew">Yana oʻynash</button></div></div>`;
    return;
  }
  const done = F.ans != null, x = INST[F.target], ok = F.ans === x.sec;
  X.app.innerHTML = `<div class="wrap usk"><div class="bar">${back}<h2>Milliymi yoki zamonaviymi?</h2><span class="mut small">${F.round + 1} / ${ROUNDS} · ${F.score} ta toʻgʻri</span></div>
  <div class="card"><div class="row"><button class="btn tq" data-act="uFarqPlay">▶ Tinglash</button><span class="mut">Ovozni tinglang: bu milliy cholgʻumi yoki zamonaviy cholgʻumi?</span></div>
  <div class="uopts ufarq">${SECTIONS.map(([s, n, , c]) => `<button class="uopt ${done ? (s === x.sec ? 'ok' : s === F.ans ? 'no' : '') : ''}" style="--c:${c}" data-act="uFarqAns" data-s="${s}" ${done ? 'disabled' : ''}><span class="ucols">${ofSec(s).slice(0, 4).map(y => instPhoto(y.id, 'ucol')).join('')}</span><b>${n}</b></button>`).join('')}</div>
  ${done ? `<div class="ufarq-ans"><span class="uimg">${instPhoto(x.id)}</span><p class="${ok ? 'uok' : 'uno'}"><b>${ok ? X.esc(X.praise()) : 'Biroz boshqacha.'}</b> Bu — ${X.esc(x.n)}, ${x.sec === 'milliy' ? 'oʻzbek milliy cholgʻusi' : 'zamonaviy cholgʻu'}.</p></div><button class="btn tq" data-act="uFarqNext">Keyingisi →</button>` : ''}</div></div>`;
  if (!done) { const t = F.target; warmUp(t).then(() => { if (F.target === t && F.ans == null && location.hash === '#uskunalar-farq') later(() => signature(t), 150); }); }
}

/* ---------- tugmalar va bosish ---------- */
export const UACT = {
  uEcho: () => gStart(true),
  uRhythm: () => gStart(false),
  uReplay: () => gReplay(),
  uDemo: () => toggleDemo(),
  uTune: b => tunePlay(U.id, b.dataset.t, b),
  uQuizPlay: () => signature(Q.target),
  uQuizAns: b => { if (Q.ans != null) return; Q.ans = b.dataset.i; if (Q.ans === Q.target) Q.score++; say(Q.ans === Q.target ? 'Toʻgʻri!' : `Bu ${INST[Q.target].n} edi.`); vQuiz(false); },
  uQuizNext: () => { Q.round++; if (Q.round < ROUNDS) qNew(); vQuiz(false); },
  uQuizNew: () => vQuiz(true),
  uFarqPlay: () => signature(F.target),
  uFarqAns: b => { if (F.ans != null) return; F.ans = b.dataset.s; const ok = F.ans === INST[F.target].sec; if (ok) F.score++; say(ok ? 'Toʻgʻri!' : `Bu ${INST[F.target].n} edi.`); vFarq(false); },
  uFarqNext: () => { F.round++; if (F.round < ROUNDS) fNew(); vFarq(false); },
  uFarqNew: () => vFarq(true)
};

function svgPoint(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
/** Pardali cholgʻu: bosilgan joy → parda raqami (0 — ochiq tor) */
export function fretAt(x, nut, bridge, neckX) {
  if (x < neckX) return 0;
  const L = nut - bridge, d = Math.min(nut - x, L * 0.8);
  return d <= 0 ? 0 : Math.max(0, Math.min(19, Math.round(-12 * Math.log2(1 - d / L))));
}
/** Doira: markazdan masofa (radiusga nisbatan) → zarb */
export const drumZone = rel => (rel < 0.42 ? 'bum' : rel < 0.8 ? 'tak' : 'shiq');

function onDown(e) {
  if (!e.target.closest || !e.target.closest('.usk-stage')) return;
  const id = U.id, x = INST[id]; if (!x) return;
  let el, v = null;
  if ((el = e.target.closest('[data-key]'))) v = +el.dataset.key;
  else if ((el = e.target.closest('[data-hitkey]'))) v = el.dataset.hitkey;
  else if ((el = e.target.closest('[data-deg]'))) { v = degreeMidi(+el.dataset.deg, x.base); flash(`[data-deg="${el.dataset.deg}"]`, 'on', 200); }
  else if ((el = e.target.closest('[data-midi]'))) {
    v = +el.dataset.midi;
    if (el.classList.contains('pkey') || el.classList.contains('xbar')) { el.classList.remove('on'); void el.getBoundingClientRect(); el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 220); }
    else { const s = el.previousElementSibling?.previousElementSibling; if (s?.classList.contains('str')) { s.classList.remove('vib'); void s.getBoundingClientRect(); s.classList.add('vib'); } } // chang, arfa: tor tebranadi
  }
  else if ((el = e.target.closest('[data-k]'))) v = instKeys(id)[+el.dataset.k];
  else if ((el = e.target.closest('[data-hit]'))) v = el.dataset.hit;
  else if ((el = e.target.closest('[data-drum]'))) { const svg = el.ownerSVGElement, p = svgPoint(svg, e), r = Math.hypot(p.x - +el.getAttribute('cx'), p.y - +el.getAttribute('cy')) / +el.getAttribute('r'); v = drumZone(r); }
  else if ((el = e.target.closest('[data-str]'))) {
    const svg = el.ownerSVGElement, p = svgPoint(svg, e), i = +el.dataset.str, open = svg.dataset.open.split(',').map(Number);
    const n = fretAt(p.x, +svg.dataset.nut, +svg.dataset.bridge, +svg.dataset.neck);
    v = x.base + open[i] + n;
    const s = el.previousElementSibling; if (s) { s.classList.remove('vib'); void s.getBoundingClientRect(); s.classList.add('vib'); }
  }
  if (v == null) return;
  e.preventDefault();
  sound(v, !!U.g);
  gInput(v);
}
function onKey(e) {
  if (!location.hash.startsWith('#uskuna-') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.repeat) return;
  const k = +e.key; if (!(k >= 1 && k <= 8)) return;
  const x = INST[U.id]; if (!x) return;
  const v = isMelodic(U.id) ? instKeys(U.id)[k - 1] : x.hits[k - 1]?.[0];
  if (v == null) return;
  sound(v, !!U.g); gInput(v);
}
export function initUsk(ctx) {
  X = ctx;
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('keydown', onKey);
}
