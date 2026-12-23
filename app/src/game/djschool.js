// «DJ maktabi» (Oʻrganish → Chalishni oʻrganamiz): DJ pultida qadamma-qadam darslar.
// Har dars — bir nechta qadam; qadam pult holatini (getEngine) kuzatib, bola toʻgʻri ish qilganda oʻzi oʻtadi.
// Kerakli tugma/tutqich sariq rangda miltillaydi. 13 dars, 14 ta yangi zamonaviy trek bilan.
// #djmaktab — darslar roʻyxati, #djmaktab-<n> — dars (pult bilan).
import { getEngine } from '../lib/dj/engine.js';
import { STYLES, TRACK_IDS } from '../lib/dj/music.js';
import { DS } from './dj/decks.js';
import { vGear, djStop } from './dj.js';

import { DJ_KEY as KEY, DJ_SID as SID, DJ_N, djStars, djTotal } from './djmeta.js';
export { djStars, djTotal };

let X = null;
export function initDjSchool(ctx) { X = ctx; }
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
function save(n, s) { const all = load(); all[SID] ||= {}; if (s > (all[SID]['d' + n] || 0)) { all[SID]['d' + n] = s; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* */ } } }
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);

/* ---------- qadam yasovchilar ---------- */
const ix = id => TRACK_IDS.indexOf(id);
const tn = id => `«${STYLES[id].n}» (${STYLES[id].genre})`;
const dk = (E, d) => E.decks[d], cv = (E, d) => E.ch[d].v;
const pick = id => ({ t: `Ekrandagi roʻyxatdan ${tn(id)} trekini bosib tanlang.`, sel: `.lib tr[data-d="${ix(id)}"]`, ok: () => DS.sel === ix(id) });
const loadTo = (id, d) => ({ t: `<b>LOAD ${d}</b> tugmasini bosing — trek ${d} dekaga yuklanadi.`, sel: `[data-dj="load"][data-d="${d}"]`, ok: E => dk(E, d).track?.id === id, skip: E => dk(E, d).track?.id === id });
const playD = d => ({ t: `<b>▶ ❚❚</b> (${d}) tugmasini bosing — musiqa boshlanadi.`, sel: `[data-dj="play"][data-d="${d}"]`, ok: E => dk(E, d).playing });
const both = (id, d) => [pick(id), loadTo(id, d), playD(d)];
const listen = (d, s) => ({ t: `Tinglang… (${s} soniya). Ekrandagi toʻlqin qanday harakatlanayotganiga qarang.`, ok: (E, m) => { if (!dk(E, d).playing) return false; m.l ??= performance.now(); return performance.now() - m.l > s * 1000; } });
const ctl = (key, text, f) => ({ t: text, sel: `[data-c="${key}"]`, ok: E => { const [d, k] = key.includes('.') ? key.split('.') : [null, key]; return f(d ? cv(E, d)[k] : E[k]); } });

export const LESSONS = [
  { n: 'Birinchi trek', d: 'Trekni tanlash, dekaga yuklash va chalish', trk: ['pop'],
    steps: [...both('pop', 'A'), listen('A', 6)] },
  { n: 'Pauza va CUE', d: 'Musiqani toʻxtatish va boshlash nuqtasiga qaytish', trk: ['lofi'],
    steps: [...both('lofi', 'A'), listen('A', 4), { t: '<b>CUE</b> tugmasini bosing — trek boshlash nuqtasiga qaytib toʻxtaydi.', sel: '[data-dj="cue"][data-d="A"]', ok: E => { const a = dk(E, 'A'); return !a.playing && Math.abs(a.pos() - a.cue) < 0.15; } },
      { t: 'Yana <b>▶ ❚❚</b> ni bosing — musiqa shu nuqtadan boshlanadi.', sel: '[data-dj="play"][data-d="A"]', ok: E => dk(E, 'A').playing }] },
  { n: 'Ovoz feyderi', d: 'Kanal feyderi bilan ovozni pasaytirish va koʻtarish', trk: ['reggeton'],
    steps: [...both('reggeton', 'A'), ctl('A.vol', 'A kanal <b>feyderini pastga</b> suring — ovoz deyarli eshitilmasin.', v => v < 0.2), ctl('A.vol', 'Endi feyderni <b>yuqoriga</b> koʻtaring — ovoz qaytadi.', v => v > 0.7)] },
  { n: 'Ikki deka', d: 'Ikkita trekni bir vaqtda chalish', trk: ['pop', 'afro'],
    steps: [...both('pop', 'A'), pick('afro'), loadTo('afro', 'B'), playD('B'), { t: 'Ikkala deka ham chalinyapti — tinglang, ikki trek birga qanday jaranglayapti?', ok: (E, m) => dk(E, 'A').playing && dk(E, 'B').playing && (m.l ??= performance.now(), performance.now() - m.l > 3000) }] },
  { n: 'Krossfeyder', d: 'Bir trekdan ikkinchisiga oʻtish', trk: ['texno', 'trans'],
    steps: [...both('texno', 'A'), pick('trans'), loadTo('trans', 'B'), playD('B'), ctl('xf', '<b>Krossfeyder</b>ni butunlay chapga suring — faqat A eshitiladi.', v => v < 0.05), ctl('xf', 'Endi uni butunlay oʻngga suring — faqat B eshitiladi.', v => v > 0.95), ctl('xf', 'Oʻrtaga qaytaring — ikkalasi birga.', v => v > 0.4 && v < 0.6)] },
  { n: 'Tempo', d: 'Trek tezligini oʻzgartirish', trk: ['fank'],
    steps: [...both('fank', 'A'), { t: '<b>TEMPO</b> feyderini suring — trek tezlashadi yoki sekinlashadi (ekranda BPM oʻzgaradi).', sel: '[data-c="A.tempo"]', ok: E => Math.abs(dk(E, 'A').tempo - 1) > 0.02 },
      { t: 'TEMPO feyderini <b>ikki marta bosing</b> — tezlik 0% ga qaytadi.', sel: '[data-c="A.tempo"]', ok: E => Math.abs(dk(E, 'A').tempo - 1) < 0.004 }] },
  { n: 'SYNC — tempni tenglash', d: 'Ikki trekning BPM ini bir xil qilish', trk: ['garaj', 'texno'],
    steps: [...both('garaj', 'A'), pick('texno'), loadTo('texno', 'B'), playD('B'), { t: `Ikki trek tezligi har xil: ${STYLES.garaj.bpm} va ${STYLES.texno.bpm} BPM. B dekadagi <b>SYNC</b> ni bosing.`, sel: '[data-dj="sync"][data-d="B"]', ok: E => dk(E, 'B').synced && Math.abs(dk(E, 'A').bpm() - dk(E, 'B').bpm()) < 0.3 },
      listen('B', 4)] },
  { n: 'EQ — bas va jarang', d: 'LOW va HI tutqichlari', trk: ['dnb'],
    steps: [...both('dnb', 'A'), ctl('A.lo', 'A kanaldagi <b>LOW</b> tutqichini butunlay chapga buring — bas yoʻqoladi.', v => v < -0.95), ctl('A.hi', '<b>HI</b> tutqichini chapga buring — xet va jaranglar pasayadi.', v => v < -0.5),
      { t: 'Ikkala tutqichni <b>ikki marta bosib</b> oʻrtaga qaytaring.', sel: '[data-c="A.lo"], [data-c="A.hi"]', ok: E => Math.abs(cv(E, 'A').lo) < 0.08 && Math.abs(cv(E, 'A').hi) < 0.08 }] },
  { n: 'Filtr', d: 'Ovozni boʻgʻiq va ingichka qilish', trk: ['dabstep'],
    steps: [...both('dabstep', 'A'), ctl('A.filter', '<b>FILTER</b>ni chapga buring — ovoz suv ostidagidek boʻgʻiq boʻladi.', v => v < -0.5), ctl('A.filter', 'Endi oʻngga buring — faqat ingichka ovozlar qoladi.', v => v > 0.5), ctl('A.filter', 'Oʻrtaga qaytaring (ikki marta bosing).', v => Math.abs(v) < 0.05)] },
  { n: 'Halqa (loop)', d: 'Trek boʻlagini takrorlash', trk: ['trep'],
    steps: [...both('trep', 'A'), { t: '<b>4 BEAT</b> tugmasini bosing — 4 zarb qayta-qayta takrorlanadi.', sel: '[data-dj="auto4"][data-d="A"]', ok: E => dk(E, 'A').loop.on },
      { t: '<b>½×</b> ni bosing — halqa ikki barobar qisqaradi.', sel: '[data-dj="half"][data-d="A"]', ok: E => dk(E, 'A').loop.on && dk(E, 'A').loop.beats <= 2 },
      { t: '<b>RELOOP</b> ni bosing — halqadan chiqasiz, trek davom etadi.', sel: '[data-dj="reloop"][data-d="A"]', ok: E => !dk(E, 'A').loop.on && dk(E, 'A').playing }] },
  { n: 'Xotira nuqtalari va drop', d: 'HOT CUE padlari bilan qoʻshiq qismlariga sakrash', trk: ['ipak'],
    steps: [...both('ipak', 'A'), { t: 'A dekadagi <b>4-pad</b>ni bosing — qoʻshiqning eng kuchli joyi — «Drop»ga sakraysiz.', sel: '[data-dj="pad"][data-d="A:3"]', ok: E => { const a = dk(E, 'A'); return a.playing && a.hot[3] != null && a.pos() >= a.hot[3] - 0.1 && a.pos() < a.hot[3] + 8; } },
      { t: '<b>1-pad</b> — qoʻshiq boshiga qaytish.', sel: '[data-dj="pad"][data-d="A:0"]', ok: E => { const a = dk(E, 'A'); return a.playing && a.pos() < (a.hot[1] ?? 9); } }] },
  { n: 'Effektlar', d: 'BEAT FX: aks-sado va reverb', trk: ['sintveyv'],
    steps: [...both('sintveyv', 'A'), { t: 'BEAT FX dagi <b>ON</b> tugmasini bosing — aks-sado (ECHO) yoqiladi.', sel: '[data-dj="fxon"]', ok: E => E.fx.on },
      { t: '<b>▶</b> strelkasi bilan effektni <b>REVERB</b> ga almashtiring.', sel: '[data-dj="fxt"][data-d="1"]', ok: E => E.fx.on && E.fx.type === 'reverb' },
      { t: 'Effektni oʻchiring — yana <b>ON</b> ni bosing.', sel: '[data-dj="fxon"]', ok: E => !E.fx.on }] },
  { n: 'Birinchi miks', d: 'Haqiqiy DJ kabi bir trekdan ikkinchisiga oʻtish', trk: ['rok', 'pop'],
    steps: [...both('rok', 'A'), pick('pop'), loadTo('pop', 'B'), ctl('xf', 'Krossfeyderni <b>chapga</b> suring — hozircha faqat A eshitilsin.', v => v < 0.1),
      { t: 'B dekada <b>SYNC</b> ni bosing — tempolar tenglashadi.', sel: '[data-dj="sync"][data-d="B"]', ok: E => dk(E, 'B').synced }, playD('B'),
      ctl('B.lo', 'Ikki bas toʻqnashmasin: B kanaldagi <b>LOW</b>ni chapga buring.', v => v < -0.9),
      ctl('xf', 'Krossfeyderni <b>sekin oʻngga</b> suring — B trek eshitiladi.', v => v > 0.95),
      ctl('B.lo', 'Endi B ning <b>LOW</b>ini oʻrtaga qaytaring — bas qaytadi.', v => Math.abs(v) < 0.1),
      { t: 'A dekani <b>▶ ❚❚</b> bilan toʻxtating. Tabriklaymiz — siz birinchi miksingizni qildingiz!', sel: '[data-dj="play"][data-d="A"]', ok: E => !dk(E, 'A').playing && dk(E, 'B').playing }] }
];

/* ---------- sahifalar ---------- */
const L = { n: 0, i: 0, iv: 0, m: {}, t0: 0, hints: 0 };
if (LESSONS.length !== DJ_N) console.warn(`djmeta.js DJ_N (${DJ_N}) ≠ darslar soni (${LESSONS.length})`);
export function djSchoolStop() { clearInterval(L.iv); L.iv = 0; document.querySelectorAll('.djhint').forEach(e => e.classList.remove('djhint')); }
export function vDjSchool(path = '') {
  djSchoolStop();
  const n = +path;
  if (!path) return vList();
  if (!(n >= 1 && n <= LESSONS.length)) { location.hash = 'djmaktab'; return; }
  return vLesson(n);
}
function vList() {
  djStop();
  const next = LESSONS.findIndex((_, i) => !djStars(i + 1)) + 1;
  const intro = next ? `DJ boʻlishni oʻrganamiz! ${LESSONS.length} ta dars bor — ${next}-darsdan boshlaymiz.` : 'Siz hamma darslarni tugatdingiz — endi haqiqiy DJ siz!';
  X.app.innerHTML = `<div class="wrap chal"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="chal">← Chalishni oʻrganamiz</button><h2>DJ maktabi</h2><span class="chstars">★ ${djTotal()} / ${LESSONS.length * 3}</span></div>
  <div class="ugide"><div class="mini-hero">${X.hero('aziza')}</div><div class="bubble">${X.spk(intro, 'aziza')}${X.esc(intro)}</div></div>
  <p class="mut">Darsda haqiqiy DJ pulti ochiladi. Kerakli tugma <b>sariq</b> rangda miltillaydi — uni bosing yoki tutqichni suring, dars oʻzi keyingi qadamga oʻtadi.</p>
  <div class="chsongs">${LESSONS.map((l, i) => { const st = djStars(i + 1); return `<a class="chsong${i + 1 === next ? ' next' : ''}" href="#djmaktab-${i + 1}"><b>${i + 1}. ${X.esc(l.n)}</b><small class="mut">${X.esc(l.d)} · ${l.trk.map(t => X.esc(STYLES[t].n)).join(' + ')}</small><span class="chstars" aria-label="${st} ta yulduz">${starStr(st)}</span>${i + 1 === next ? '<span class="chnext">Navbatdagi</span>' : ''}</a>`; }).join('')}</div>
  <section><h2>DJ treklari (${TRACK_IDS.length} ta)</h2><p class="mut small">Hammasi ushbu ilova uchun yozilgan va ilovadagi cholgʻu yozuvlaridan pultning oʻzida yasaladi.</p>
  <div class="djtracks">${TRACK_IDS.map(id => `<span class="djtr" style="--c:${STYLES[id].color}"><b>${X.esc(STYLES[id].n)}</b><small>${X.esc(STYLES[id].genre)} · ${STYLES[id].bpm} BPM</small></span>`).join('')}</div></section></div>`;
}
function hint(sel) { document.querySelectorAll('.djhint').forEach(e => e.classList.remove('djhint')); if (sel) document.querySelectorAll(sel).forEach(e => e.classList.add('djhint')); }
function render() {
  const les = LESSONS[L.n - 1], box = document.getElementById('djl'); if (!box) return;
  box.querySelectorAll('.dlstep').forEach((li, k) => { li.classList.toggle('done', k < L.i); li.classList.toggle('cur', k === L.i); });
  const cur = les.steps[L.i];
  const out = document.getElementById('djnow'); if (out) out.innerHTML = cur ? `<b>${L.i + 1}-qadam:</b> ${cur.t}` : '';
  hint(cur?.sel);
  const sel = cur?.sel && document.querySelector(cur.sel); if (sel?.closest('.lib')) sel.scrollIntoView({ block: 'nearest' });
}
async function vLesson(n) {
  const les = LESSONS[n - 1];
  Object.assign(L, { n, i: 0, m: {}, t0: performance.now() });
  const html = `<section class="card djl" id="djl"><div class="djlh"><b>${n}-dars: ${X.esc(les.n)}</b><span class="mut small">${X.esc(les.d)}</span><span class="chstars" id="djst">${starStr(djStars(n))}</span></div>
    <ol class="dlsteps">${les.steps.map(s => `<li class="dlstep">${s.t}</li>`).join('')}</ol><p class="djnow" id="djnow" aria-live="polite"></p><div class="chres" id="djres" hidden></div></section>`;
  await vGear('djpult', { back: 'djmaktab', backName: 'DJ maktabi', title: `DJ maktabi · ${n}-dars`, top: html, onStop: djSchoolStop });
  if (L.n !== n || !document.getElementById('djl')) return;
  render();
  const say = t => { if (X.voice.auto) X.voice.speak(t, 'aziza'); };
  say(les.steps[0].t.replace(/<[^>]+>/g, ''));
  L.iv = setInterval(() => {
    const E = getEngine(); if (!E || L.n !== n) return;
    const st = les.steps[L.i]; if (!st) return;
    let ok = false; try { ok = st.ok(E, L.m); } catch { ok = false; }
    if (!ok) return;
    L.i++; L.m = {};
    // oldindan bajarilgan qadamlar (masalan, trek allaqachon yuklangan) — oʻtkazib yuboriladi
    while (les.steps[L.i]?.skip?.(E)) L.i++;
    render();
    if (L.i >= les.steps.length) return finish(n);
    say(les.steps[L.i].t.replace(/<[^>]+>/g, ''));
  }, 150);
}
function finish(n) {
  clearInterval(L.iv); L.iv = 0; hint(null);
  const sec = (performance.now() - L.t0) / 1000, steps = LESSONS[n - 1].steps.length, s = sec < steps * 25 ? 3 : sec < steps * 50 ? 2 : 1;
  save(n, s);
  const st = document.getElementById('djst'); if (st) st.textContent = starStr(djStars(n));
  const r = document.getElementById('djres'), nx = n < LESSONS.length ? n + 1 : 0;
  const head = s === 3 ? 'Ajoyib! Siz haqiqiy DJ siz!' : s === 2 ? 'Juda yaxshi!' : 'Barakalla, dars tugadi!';
  if (r) { r.innerHTML = `<p class="chbig">${starStr(s)}</p><p><b>${head}</b> Dars ${Math.round(sec)} soniyada tugadi. Endi pultda erkin chalib koʻring!</p><div class="row"><a class="btn" href="#djmaktab">Barcha darslar</a>${nx ? `<a class="btn tq" href="#djmaktab-${nx}">Keyingi dars: ${X.esc(LESSONS[nx - 1].n)} →</a>` : ''}</div>`; r.hidden = false; }
  if (X.voice.auto) X.voice.speak(`${X.praise()} ${head}`, 'aziza');
}
