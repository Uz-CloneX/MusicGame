// «Yangi kuy yaratishni oʻrganamiz» (Oʻrganish → Chalishni oʻrganamiz): 8 ta qadamma-qadam bastakorlik darsi.
// Har bir darsda bola kataklarga nota qoʻyadi, ilova qoidani tekshiradi (masalan, «kuy Do notasida tugasin»),
// kuyni tanlangan milliy cholgʻu chaladi. Oxirgi darsdagi 16 notali kuy Bastakorga oʻtkaziladi yoki saqlanadi.
// #kuyyarat — darslar roʻyxati, #kuyyarat-<n> — dars. Yulduzlar qurilmada (mq.chal.v1 → «kuy»).
import { INST } from '../lib/instruments.js';
import { rangeOf } from '../lib/ranges.js';
import { RHYTHMS_M } from '../lib/songs.js';
import { playNote, playHit, degreeMidi, degreeName, degreeColor, loadSampleList, loadInstrument } from '../lib/instsound.js';
import { ac, stopAll } from '../lib/audio.js';
import { composerLoad, composerSave } from './studio.js';

let X = null; // { app, esc, hero, voice, spk, praise }
export function initKuy(ctx) { X = ctx; }

/* ---------- darslar (sof maʼlumot — testlarda tekshiriladi) ---------- */
const PENTA = [0, 1, 2, 4, 5], ALL = [0, 1, 2, 3, 4, 5, 6, 7];
export const KY_INST = ['rubob', 'dutor', 'tanbur', 'chang', 'qoshnay', 'nay', 'surnay', 'sato', 'gijjak'];
export const RHY = [ // 8 ta nota uchun davomiyliklar (chorakda)
  ['tekis', 'Tekis qadam', [1, 1, 1, 1, 1, 1, 1, 1]],
  ['ot', 'Ot choptirish', [0.5, 0.5, 1, 0.5, 0.5, 1, 1, 3]],
  ['lapar', 'Lapar', [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 3]],
  ['alla', 'Alla (uch sanoq)', [2, 1, 2, 1, 2, 1, 1, 2]]
];
export const USUL = ['qadam', 'lapar', 'bahorusul', 'yalla']; // RHYTHMS_M dan
const filled = a => a.every(d => d != null);
const endsHome = a => a[a.length - 1] === 0 || a[a.length - 1] === 7;
/** tepalik: avval koʻtariladi, keyin tushadi */
export function isHill(a) {
  if (!filled(a)) return false;
  const mx = Math.max(...a), p = a.indexOf(mx);
  if (a[0] >= mx || a[a.length - 1] >= mx) return false;
  for (let i = 1; i <= p; i++) if (a[i] < a[i - 1]) return false;
  for (let i = p + 1; i < a.length; i++) if (a[i] > a[i - 1]) return false;
  return true;
}
// rule(notes, state) → '' (toʻgʻri) yoki maslahat matni
export const LESSONS = [
  { n: 'Beshta sehrli nota', d: 'Do, Re, Mi, Sol, Lya — qanday qoʻysangiz ham chiroyli', slots: 8, allow: PENTA, demo: [0, 2, 4, 5, 4, 2, 1, 0],
    say: 'Bu beshta nota sehrli: ularni qanday tartibda qoʻysangiz ham kuy chiroyli chiqadi. Sakkizta katakni toʻldiring va tinglang!',
    learn: 'Beshta notadan iborat bu tovushqator — <b>pentatonika</b>. U oʻzbek va dunyo xalq kuylarida juda koʻp uchraydi.',
    rule: a => (filled(a) ? '' : 'Hamma kataklarni toʻldiring.') },
  { n: 'Kuyning uyi', d: 'Kuy Do notasida tugasa, uyiga qaytgandek tinchlanadi', slots: 8, allow: PENTA, demo: [4, 5, 4, 2, 1, 2, 1, 0], cmp: [4, 5, 4, 2, 1, 2, 1, 1],
    say: 'Har bir kuyning uyi bor — bu Do notasi. Kuy Do bilan tugasa, uyiga qaytgandek tinch tugaydi. Kuy yarating va oxirgi katakka Do qoʻying!',
    learn: 'Kuy tayanadigan asosiy nota — <b>tonika</b> («uy notasi»). «Namuna» tugmasi avval Re bilan (tugamagandek), keyin Do bilan tugaydigan kuyni chaladi.',
    rule: a => (!filled(a) ? 'Hamma kataklarni toʻldiring.' : !endsHome(a) ? 'Oxirgi katakka Do qoʻying — kuy uyiga qaytsin.' : '') },
  { n: 'Savol va javob', d: 'Qahramon savol beradi — siz kuy bilan javob berasiz', slots: 8, allow: ALL, fixed: [0, 2, 1, 4], demo: [0, 2, 1, 4, 2, 1, 1, 0],
    say: 'Men kuy bilan savol beraman: Do, Mi, Re, Sol. Savol Sol notasida osilib qoldi. Endi siz toʻrtta nota bilan javob bering — javob Do bilan tugasin!',
    learn: 'Kuyning birinchi yarmi <b>savol</b> (tugamagan), ikkinchi yarmi <b>javob</b> (uyga qaytadi). Xalq qoʻshiqlari koʻpincha shunday tuzilgan.',
    rule: a => (!filled(a) ? 'Javobning toʻrtta katagini toʻldiring.' : !endsHome(a) ? 'Javob Do notasida tugasin.' : '') },
  { n: 'Tepalik', d: 'Kuy yuqoriga chiqadi, keyin pastga tushadi', slots: 8, allow: ALL, demo: [0, 1, 2, 4, 5, 4, 2, 0],
    say: 'Kuy ham tepalikka chiqqandek boʻladi! Notalarni avval yuqoriga, keyin pastga qoʻying — tepalik shakli chiqsin.',
    learn: 'Kuyning yuqoriga va pastga harakati — <b>kuy chizigʻi</b>. Eng baland nota — kuyning <b>choʻqqisi</b>.',
    rule: a => (!filled(a) ? 'Hamma kataklarni toʻldiring.' : !isHill(a) ? 'Avval yuqoriga chiqing, keyin pastga tushing: oʻrtada eng baland nota boʻlsin.' : '') },
  { n: 'Naqsh: takrorlash', d: 'Toʻrt notali naqshdan 16 notali kuy', slots: 4, allow: PENTA, demo: [4, 2, 4, 5], motif: true,
    say: 'Toʻrtta notadan kichik naqsh yarating. Men uni takrorlab, bir pogʻona koʻtarib va oxirida uyga qaytarib, katta kuy qilaman!',
    learn: 'Bastakorlar kichik <b>naqsh</b>ni (motivni) takrorlab va oʻzgartirib katta kuy yasaydi: A — A — B — A.',
    rule: a => (filled(a) ? '' : 'Toʻrtta katakni toʻldiring.') },
  { n: 'Uzun va qisqa', d: 'Bir xil notalar — har xil ritm', slots: 8, allow: PENTA, demo: [0, 0, 2, 4, 4, 2, 1, 0], rhy: true, demoRhy: 'ot',
    say: 'Kuyni ritm jonlantiradi. Notalarni qoʻying, keyin ritmni tanlang: tekis qadam, ot choptirish, lapar yoki alla. Har birini tinglab koʻring!',
    learn: '<b>Ritm</b> — uzun va qisqa tovushlarning navbatlashuvi. Bir xil notalar boshqa ritmda butunlay boshqa kuy boʻlib eshitiladi.',
    rule: (a, s) => (!filled(a) ? 'Hamma kataklarni toʻldiring.' : !s.rhy ? 'Ritmlardan birini tanlang.' : '') },
  { n: 'Oʻzbekona usul', d: 'Milliy cholgʻu, doira usuli va bezak', slots: 8, allow: ALL, demo: [4, 5, 4, 3, 2, 1, 2, 0], usul: true, demoUsul: 'lapar',
    say: 'Endi kuyingizni oʻzbekona qilamiz! Cholgʻuni tanlang, doira usulini tanlang va bezakni yoqing. Kuy Do bilan tugasin.',
    learn: 'Oʻzbek kuylarida doira <b>usuli</b> (takrorlanuvchi zarb) va <b>bezaklar</b> (notadan oldingi tez qoʻshni nota) muhim — ular qoʻshnay, sato va rubobda ayniqsa koʻp.',
    rule: (a, s) => (!filled(a) ? 'Hamma kataklarni toʻldiring.' : !endsHome(a) ? 'Oxirgi nota Do boʻlsin.' : !s.usul ? 'Doira usulini tanlang.' : '') },
  { n: 'Mening birinchi kuyim', d: '16 notali kuy: savol, javob, naqsh — hammasi birga', slots: 16, allow: ALL, demo: [0, 2, 4, 4, 5, 4, 2, 1, 2, 4, 2, 1, 2, 1, 1, 0], final: true,
    say: 'Siz endi haqiqiy bastakorsiz! Oʻn olti notali kuy yarating: birinchi yarmi savol, ikkinchi yarmi javob boʻlsin va Do bilan tugasin. Keyin uni saqlang!',
    learn: 'Kuyingizni <b>Bastakor</b>da ochib davom ettirishingiz yoki «Mening kuylarim»ga saqlashingiz mumkin.',
    rule: a => (!filled(a) ? 'Hamma 16 ta katakni toʻldiring.' : !endsHome(a) ? 'Kuy Do bilan tugasin.' : new Set(a).size < 3 ? 'Kamida uch xil nota ishlating.' : '') }
];
export const KY_N = LESSONS.length;

/** Naqsh darsi: A A B A (B — bir pogʻona yuqori, oxirgi A — Do bilan tugaydi) */
export function motifTune(a) { const up = a.map(d => Math.min(7, d + 1)); return [...a, ...a, ...up, ...a.slice(0, 3), 0]; }
/** Chalish uchun hodisalar: [[pogʻona, boshlanish (chorak), uzunlik (chorak), katak]] */
export function tuneEvents(L, a, s = {}) {
  if (L.motif) return motifTune(a).map((d, i) => [d, i, 1, i % 4]);
  const dur = L.rhy ? (RHY.find(r => r[0] === s.rhy)?.[2] || RHY[0][2]) : a.map(() => 1);
  let t = 0; const ev = a.map((d, i) => { const e = [d, t, dur[i], i]; t += dur[i]; return e; });
  if (L.usul) { const len = t; return [...ev, ...ev.map(([d, s0, l, i]) => [d, s0 + len, l, i])]; }
  return ev;
}

/* ---------- yulduzlar ---------- */
const KEY = 'mq.chal.v1', SID = 'kuy';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const kyStars = n => load()[SID]?.['k' + n] || 0;
export const kyTotal = () => Object.values(load()[SID] || {}).reduce((a, b) => a + b, 0);
function save(n, st) {
  const all = load(); all[SID] ||= {};
  if (st > (all[SID]['k' + n] || 0)) { all[SID]['k' + n] = st; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* */ } return true; }
  return false;
}
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);

/* ---------- holat ---------- */
const K = { n: 0, a: [], cur: 0, fails: 0, inst: 'rubob', rhy: '', usul: '', bezak: true, timers: [], done: false };
const later = (f, ms) => K.timers.push(setTimeout(f, ms));
export function kuyStop() { K.timers.forEach(clearTimeout); K.timers = []; document.querySelectorAll('.kxs.pl').forEach(e => e.classList.remove('pl')); }
const say = t => { if (X.voice.auto && t) X.voice.speak(t, 'guide'); };
const warm = id => loadSampleList(import.meta.env?.BASE_URL || '/').then(() => loadInstrument(id)).catch(() => {});
const BPM = 100;
/** Do notasi cholgʻu diapazoniga sigʻadigan oktavada */
function baseOf(id) {
  const r = rangeOf(id); if (!r) return 60;
  return [60, 72, 48].find(b => b >= r.lo && b + 12 <= r.hi) ?? 60;
}

/* ---------- sahifalar ---------- */
export function vKuy(path = '') {
  kuyStop();
  if (!path) return vList();
  const n = +path;
  if (!(n >= 1 && n <= KY_N)) { location.hash = 'kuyyarat'; return; }
  return vLesson(n);
}
const bubble = t => `<div class="ugide"><div class="mini-hero">${X.hero('guide')}</div><div class="bubble">${X.spk(t, 'guide')}${X.esc(t)}</div></div>`;
function vList() {
  const next = LESSONS.findIndex((_, i) => !kyStars(i + 1)) + 1;
  const intro = next ? `Oʻzingiz kuy yaratishni oʻrganamiz! ${KY_N} ta dars bor — ${next}-darsdan boshlaymiz.` : 'Siz hamma darslarni tugatdingiz — endi haqiqiy bastakorsiz!';
  X.app.innerHTML = `<div class="wrap chal kx"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="chal">← Chalishni oʻrganamiz</button><h2>Yangi kuy yaratishni oʻrganamiz</h2><span class="chstars">★ ${kyTotal()} / ${KY_N * 3}</span></div>
  ${bubble(intro)}
  <p class="mut">Har bir darsda rangli tugmalar bilan kataklarga nota qoʻyasiz, «Tekshirish» ni bosasiz — kuyingizni rubob, qoʻshnay, sato yoki boshqa milliy cholgʻu chaladi.</p>
  <div class="chsongs">${LESSONS.map((l, i) => { const st = kyStars(i + 1); return `<a class="chsong${i + 1 === next ? ' next' : ''}" href="#kuyyarat-${i + 1}"><b>${i + 1}. ${X.esc(l.n)}</b><small class="mut">${X.esc(l.d)}</small><span class="chstars" aria-label="${st} ta yulduz">${starStr(st)}</span>${i + 1 === next ? '<span class="chnext">Navbatdagi</span>' : ''}</a>`; }).join('')}</div>
  <p class="mut small">Erkin ijod uchun: <a href="#uskunalar-bastakor">Bastakor</a> · <a href="#ustaxona">Ustaxona</a> (Sehrli zar, Orkestr dirijyori).</p></div>`;
}

function vLesson(n) {
  const L = LESSONS[n - 1];
  Object.assign(K, { n, a: Array(L.slots).fill(null), cur: 0, fails: 0, rhy: '', usul: '', done: false });
  (L.fixed || []).forEach((d, i) => { K.a[i] = d; });
  K.cur = firstFree();
  warm(K.inst); if (L.usul) warm('doira');
  const nx = n < KY_N ? n + 1 : 0;
  X.app.innerHTML = `<div class="wrap chal kx"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="kuyyarat">← Darslar</button><h2>${n}-dars: ${X.esc(L.n)}</h2><span class="chstars" id="kxst" aria-label="${kyStars(n)} ta yulduz">${starStr(kyStars(n))}</span></div>
  ${bubble(L.say)}
  <section class="card kxbox">
    <div class="kxslots${L.slots > 8 ? ' wide' : ''}" id="kxslots" role="group" aria-label="Kuy kataklari"></div>
    ${L.motif ? '<p class="mut small">Naqshingiz: <b>A</b> — <b>A</b> — <b>B</b> (bir pogʻona yuqori) — <b>A</b> (Do bilan tugaydi).</p>' : ''}
    <div class="ukeys ckeys kxkeys">${L.allow.map(d => `<button class="ukey" data-act="kyNote" data-d="${d}" style="--kc:${degreeColor(d)}"><b>${degreeName(d)}</b><kbd>${d + 1}</kbd></button>`).join('')}</div>
    <div class="row kxtools"><button class="btn ghost sm" data-act="kyBack">⌫ Oʻchirish</button><button class="btn ghost sm" data-act="kyClear">Tozalash</button>
      <label>Cholgʻu <select id="kxinst">${KY_INST.map(i => `<option value="${i}"${i === K.inst ? ' selected' : ''}>${X.esc(INST[i].n)}</option>`).join('')}</select></label></div>
    ${L.rhy ? `<div class="kxopts" role="group" aria-label="Ritm">${RHY.map(([id, nm, d]) => `<button class="btn ghost sm" data-act="kyRhy" data-r="${id}" aria-pressed="false">${X.esc(nm)} <span class="kxrh" aria-hidden="true">${d.map(x => `<i style="flex:${x}"></i>`).join('')}</span></button>`).join('')}</div>` : ''}
    ${L.usul ? `<div class="kxopts" role="group" aria-label="Doira usuli">${USUL.map(id => { const r = RHYTHMS_M.find(x => x.id === id); return `<button class="btn ghost sm" data-act="kyUsul" data-u="${id}" aria-pressed="false">🥁 ${X.esc(r.n)}</button>`; }).join('')}
      <label class="chk"><input type="checkbox" id="kxbezak"${K.bezak ? ' checked' : ''}> Bezak (tez qoʻshni nota)</label></div>` : ''}
    <div class="row kxplay"><button class="btn ghost" data-act="kyDemo">👂 Namuna</button><button class="btn tq" data-act="kyPlay">▶ Mening kuyim</button><button class="btn pom" data-act="kyCheck">✔ Tekshirish</button></div>
    <p class="kxmsg" id="kxmsg" aria-live="polite"></p>
    <div class="chres" id="kxres" hidden></div>
  </section>
  <section class="card kxlearn"><h3>Bilib oling</h3><p>${L.learn}</p></section>
  <div class="row chnav">${n > 1 ? `<a class="btn ghost" href="#kuyyarat-${n - 1}">← Oldingi dars</a>` : ''}${nx ? `<a class="btn ghost" href="#kuyyarat-${nx}">Keyingi dars →</a>` : ''}</div></div>`;
  draw();
  say(L.say);
}
const isFixed = i => i < (LESSONS[K.n - 1]?.fixed?.length || 0);
function firstFree() { const i = K.a.findIndex((d, k) => d == null && !isFixed(k)); return i < 0 ? K.a.length - 1 : i; }
function draw() {
  const el = document.getElementById('kxslots'); if (!el) return;
  el.innerHTML = K.a.map((d, i) => `<button class="kxs${i === K.cur ? ' cur' : ''}${isFixed(i) ? ' fix' : ''}${d == null ? ' empty' : ''}" data-act="kySlot" data-i="${i}" style="--kc:${d == null ? 'transparent' : degreeColor(d)}" aria-label="${i + 1}-katak: ${d == null ? 'boʻsh' : degreeName(d)}${isFixed(i) ? ' (qahramonning savoli)' : ''}"${isFixed(i) ? ' aria-disabled="true"' : ''}>${d == null ? '' : degreeName(d)}</button>`).join('');
}
function msg(t, ok) { const m = document.getElementById('kxmsg'); if (m) { m.textContent = t; m.classList.toggle('ok', !!ok); } }

/* ---------- chalish ---------- */
function play(a, opts = {}) {
  kuyStop(); stopAll();
  const L = LESSONS[K.n - 1], s = { rhy: opts.rhy ?? K.rhy, usul: opts.usul ?? K.usul }, b = 60 / BPM, base = baseOf(K.inst);
  const ev = tuneEvents(L, a.map(d => d ?? null), s).filter(e => e[0] != null);
  const t0 = ac().currentTime + 0.12;
  let end = 0;
  for (const [d, st, len, slot] of ev) {
    const t = t0 + st * b;
    if (L.usul && K.bezak && len >= 1 && d < 7) { playNote(K.inst, degreeMidi(d + 1, base), 0.09, t, true); playNote(K.inst, degreeMidi(d, base), len * b * 0.92 - 0.08, t + 0.08, true); }
    else playNote(K.inst, degreeMidi(d, base), len * b * 0.92, t, true);
    later(() => markSlot(slot), (t - ac().currentTime) * 1000);
    end = Math.max(end, st + len);
  }
  if (L.usul && s.usul) {
    const r = RHYTHMS_M.find(x => x.id === s.usul), keys = ['bum', 'tak', 'shiq'];
    for (let t = 0, k = 0; t < end - 0.01; k++) { const [z, dur] = r.steps[k % r.steps.length]; if (z != null) playHit('doira', keys[z], t0 + t * b); t += dur; }
  }
  later(() => markSlot(-1), (t0 - ac().currentTime + end * b) * 1000 + 150);
  return end * b;
}
function markSlot(i) { document.querySelectorAll('#kxslots .kxs').forEach(e => e.classList.toggle('pl', +e.dataset.i === i)); }

function check() {
  const L = LESSONS[K.n - 1], hint = L.rule(K.a, K);
  if (hint) { K.fails++; msg(hint); say(hint); return; }
  const stars = K.fails === 0 ? 3 : K.fails <= 2 ? 2 : 1, better = save(K.n, stars), n = K.n, nx = n < KY_N ? n + 1 : 0;
  msg('Toʻgʻri! Kuyingizni tinglang.', true);
  const sec = play(K.a);
  const st = document.getElementById('kxst'); if (st) { st.textContent = starStr(kyStars(n)); st.setAttribute('aria-label', `${kyStars(n)} ta yulduz`); }
  const head = stars === 3 ? 'Ajoyib, siz bastakorsiz!' : stars === 2 ? 'Juda yaxshi!' : 'Barakalla, dars tugadi!';
  const r = document.getElementById('kxres');
  if (r) {
    r.innerHTML = `<p class="chbig">${starStr(stars)}</p><p><b>${head}</b>${better ? ' Yangi rekord!' : ''}</p>
      ${L.final ? `<form id="kxsaveF" class="row"><input name="n" maxlength="30" value="Mening kuyim" aria-label="Kuy nomi"><button class="btn pom sm">💾 Saqlash</button><button type="button" class="btn ghost sm" data-act="kyOpen">🎹 Bastakorda ochish</button></form>` : ''}
      <div class="row"><a class="btn" href="#kuyyarat">Barcha darslar</a>${nx ? `<a class="btn tq" href="#kuyyarat-${nx}">Keyingi dars: ${X.esc(LESSONS[nx - 1].n)} →</a>` : ''}</div>`;
    r.hidden = false;
  }
  K.done = true;
  later(() => say(`${X.praise()} ${head}`), sec * 1000 + 300);
}
function put(d) {
  const L = LESSONS[K.n - 1]; if (!L || !L.allow.includes(d)) return;
  if (isFixed(K.cur)) K.cur = firstFree();
  K.a[K.cur] = d; playNote(K.inst, degreeMidi(d, baseOf(K.inst)), 0.45, undefined, true);
  const nxt = K.a.findIndex((x, k) => k > K.cur && x == null && !isFixed(k));
  K.cur = nxt >= 0 ? nxt : Math.min(K.a.length - 1, K.cur + 1);
  msg(''); draw();
}
function back() {
  let i = K.a[K.cur] != null && !isFixed(K.cur) ? K.cur : K.cur - 1;
  while (i >= 0 && isFixed(i)) i--;
  if (i < 0) return;
  K.a[i] = null; K.cur = i; draw();
}
function press(sel, attr, v) { document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === v))); }

export const KYACT = {
  kyNote: b => put(+b.dataset.d),
  kySlot: b => { const i = +b.dataset.i; if (isFixed(i)) { msg('Bu qahramonning savoli — uni oʻzgartirib boʻlmaydi.'); return; } K.cur = i; const d = K.a[i]; if (d != null) playNote(K.inst, degreeMidi(d, baseOf(K.inst)), 0.4, undefined, true); draw(); },
  kyBack: back,
  kyClear: () => { const L = LESSONS[K.n - 1]; K.a = Array(L.slots).fill(null); (L.fixed || []).forEach((d, i) => { K.a[i] = d; }); K.cur = firstFree(); msg(''); draw(); },
  kyDemo: () => {
    const L = LESSONS[K.n - 1]; if (!L) return;
    const o = { rhy: L.demoRhy, usul: L.demoUsul };
    if (L.cmp) { const s1 = play(L.cmp, o); later(() => play(L.demo, o), s1 * 1000 + 700); msg('Avval Re bilan (tugamagandek), keyin Do bilan (uyiga qaytdi) tinglang.'); }
    else play(L.demo, o);
  },
  kyPlay: () => { if (K.a.every(d => d == null)) { msg('Avval rangli tugmalar bilan nota qoʻying.'); return; } play(K.a); },
  kyCheck: check,
  kyRhy: b => { K.rhy = b.dataset.r; press('[data-act=kyRhy]', 'r', K.rhy); msg(''); if (K.a.some(d => d != null)) play(K.a); },
  kyUsul: b => { K.usul = b.dataset.u; press('[data-act=kyUsul]', 'u', K.usul); msg(''); warm('doira'); if (K.a.some(d => d != null)) play(K.a); },
  kyOpen: () => { if (composerLoad(K.a.slice(), K.inst, BPM)) location.hash = 'uskunalar-bastakor'; }
};

if (typeof document !== 'undefined') {
  document.addEventListener('change', e => {
    if (e.target.id === 'kxinst') { K.inst = e.target.value; warm(K.inst); }
    if (e.target.id === 'kxbezak') K.bezak = e.target.checked;
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'kxsaveF') return;
    e.preventDefault();
    const nm = String(new FormData(e.target).get('n') || '').trim() || 'Mening kuyim';
    const ok = composerSave(nm, K.a.slice(), K.inst, BPM);
    msg(ok ? `«${nm}» saqlandi — uni Bastakordagi «Mening kuylarim» roʻyxatida topasiz.` : 'Saqlab boʻlmadi.', ok);
  });
  document.addEventListener('keydown', e => {
    if (!/^#kuyyarat-\d/.test(location.hash) || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const m = /^Digit([1-8])$/.exec(e.code);
    if (m) { put(+m[1] - 1); e.preventDefault(); }
    else if (e.code === 'Backspace') { back(); e.preventDefault(); }
  });
}
