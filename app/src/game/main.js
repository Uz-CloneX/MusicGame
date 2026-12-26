// Oʻyin sahifasi: xarita, bekatlar, mukofot, ustaxona.
// Oʻyinchi turlari: mehmon (natija shu qurilmada), bola (guruh kodi + rasmli PIN, anonim sessiya),
// katta (pedagog yoki ota-ona oʻz hisobidan bola nomidan oʻynatadi — play_as).
import '../styles/app.css';
import '../styles/full.css';
import '../styles/chal.css';
import '../styles/work.css';
import '../styles/tasks3.css';
import '../styles/kuy.css';
import '../styles/guide.css';
import '../styles/milliy.css';
import '../styles/stage.css';
import { sb, configured, mapResult, getProfile, loadStations, loadSettings, cacheGet, cacheSet, NET, reachable } from '../lib/supabase.js';
import { $, esc, modal, close, toast, errText, isModalOpen } from '../lib/util.js';
import { SND, HER, RTOK, toks, DEF, DEF_MAPS, MAPS, MAP, mapOf, WELCOME, PRAISE, starsOf, taskSpeech, AVATARS, PIN_ICONS, INSTR, learnOf } from '../lib/content.js';
import { initTasks2, prepTask, autoSound, answerOf, vInstQ, vEcho, vNoteQ, T2ACT } from './tasks2.js';
import { vCmp, vBeat, vPlay, vBlitz, taskTop, T3ACT, tasks3Stop } from './tasks3.js';
import { IC, icon, sndIcon, STAR, CHK, CRS, ric, hero, setHeroImages, heroFrames, mosaic, LOGO, IKAT } from '../lib/art.js';
import { ac, stopAll, play, playPattern, bell, osc, pluck, clap, stomp, PLAY } from '../lib/audio.js';
import { playNote, playHit, loadSampleList, loadInstrument, BELL_ID } from '../lib/instsound.js';
import { INST, instArt } from '../lib/instruments.js';
import { SCENE_REGISTON, SCENE_BUXORO, SCENE_XIVA, panorama, SILUET, logoFull, gate, BRAND, TAGLINE } from '../lib/milliy.js';
import { mountStage, STACT } from '../lib/stage/stage.js';
import { stagePlan } from '../lib/stage/stageplan.js';
import { voice } from '../lib/voice.js';
import { heroKey } from '../lib/guidehero.js';
import { initHeroAnim, joy } from '../lib/heroanim.js';
import { vUsk, vInst, vQuiz as vUskQuiz, vFarq, uskStop, UACT, initUsk } from './uskunalar.js';
import { vComposer, vDj, studioStop, SACT, initStudio } from './studio.js';
import { vLearn, vTopic, learnStop, curTopic, LGACT, initLearnGame } from './learn.js';
import { vChal, chalStop, CHACT, initChal } from './chal.js';
import { vKuy, kuyStop, KYACT, initKuy } from './kuyyarat.js';
import { initCompanion, companionRoute, CPACT } from './companion.js';
import { placeInfo, pageForAI, localAnswer } from './places.js';
import { workExtraHtml, mountWorkExtra, workExtraStop, WXACT, initWorkshop } from './workshop.js';
import { aiEnabled, callAI, aiMsg } from '../lib/ai.js';
import { coachSummary, kidMessage, BADGES, BADGE } from '../lib/coach.js';
import { canListen, listen } from '../lib/speech.js';
import { createOutbox, isNetErr } from '../lib/outbox.js';
import { installErrorLog } from '../lib/errlog.js';
installErrorLog('oyin');

// boʻlimlar: manzil, nom, belgi, rang, qisqa taʼrif (menyu va bosh sahifadagi darvozalar)
const NAVS = [['xarita', 'Sayohat', 'qush', '#18a8e0', 'Ertaklar boʻylab topshiriqlar'], ['uskunalar', 'Uskunalar', 'dutor', '#ff8a1f', '50 ta cholgʻu va DJ uskunalari'], ['organish', 'Oʻrganish', 'nota', '#3fb950', 'Mavzular, chalish va kuy darslari'], ['ustaxona', 'Ustaxona', 'doira', '#f0509a', 'Oʻz kuyingni yasa']];
const secOfRoute = h => (h.startsWith('uskuna') ? 'uskunalar' : /^(organish|mavzu|chal|djmaktab|kuyyarat)/.test(h) ? 'organish' : h.startsWith('ustaxona') ? 'ustaxona' : 'sayohat');
document.body.innerHTML = `
<a class="skip" href="#app">Asosiy qismga oʻtish</a>
<header class="top"><div class="wrap">
  <a class="logo" href="#xarita">${LOGO}<span><b>${BRAND}</b><small>${TAGLINE}</small></span></a>
  <nav class="nav" id="nav" aria-label="Asosiy">${NAVS.map(([h, n, i]) => `<a href="#${h}">${icon(i, '')}${n}</a>`).join('')}</nav>
  <button class="chip" data-act="voice" id="voice" hidden aria-pressed="false"></button>
  <button class="chip" data-act="who" id="who">Oʻyinchi: …</button>
</div>${IKAT}</header>
<main id="app" class="band" tabindex="-1"><div class="wrap"><h1>Musiqiy ertaklar olamiga sayohat</h1><p>Yuklanmoqda…</p></div></main>
<footer class="band">${SILUET}<div class="wrap">Magistrlik tadqiqoti doirasida yaratilgan interaktiv musiqiy-didaktik kvest-oʻyin · Maktabgacha taʼlimda xalq va zamonaviy qoʻshiqlar vositasida bolalarning etnomadaniy komponentlarini rivojlantirish.</div></footer>
<button class="chatfab" id="chatfab" data-act="chat" hidden aria-label="Ertak qahramoni bilan suhbat">${hero('guide')}<span>Suhbat</span></button>
<div id="ov"></div>`;
const app = $('#app');

/* ---------- holat ---------- */
const S = {
  stations: [...DEF, ...DEF_MAPS], set: {}, ready: false,
  mode: 'none',          // none | child | adult
  profile: null,         // katta foydalanuvchi profili
  kids: [],              // katta oʻynata oladigan bolalar
  player: null,          // 'guest' | {id, name, avatar}
  results: {},           // bekat id → natija (joriy bola)
  act: [],               // joriy bolaning urinishlar jurnali (murabbiy uchun)
  local: {}              // mehmon natijalari
};
try { S.local = JSON.parse(localStorage.getItem('mq-guest') || '{}'); } catch { /* */ }
const isKid = () => S.player && S.player !== 'guest';
// Har bir sayohat (xarita) oʻz bekatlariga ega; tadqiqot va murabbiy faqat asosiy xaritani hisoblaydi
// administrator qoʻshimcha sayohatlarni yopib qoʻyishi mumkin (masalan, pilot vaqtida)
const mapOn = m => m === 'asosiy' || S.set.extra_maps !== false;
const stations = (m = 'asosiy') => (mapOn(m) ? S.stations.filter(s => s.active !== false && mapOf(s) === m).sort((a, b) => (a.ord || 0) - (b.ord || 0)) : []);
const mapHash = m => (m === 'asosiy' ? 'xarita' : 'xarita-' + m);
const finHash = m => (m === 'asosiy' ? 'mukofot' : 'mukofot-' + m);
const resOf = sid => (isKid() ? S.results[sid] : S.player === 'guest' ? S.local[sid] : null);
const pname = () => (!S.player ? 'tanlanmagan' : S.player === 'guest' ? 'Mehmon' : S.player.name);
// maqtov — yoʻlboshchi qahramon ham quvonadi
const pr = () => { document.dispatchEvent(new CustomEvent('mq:emo', { detail: 'praise' })); return PRAISE[(Math.random() * PRAISE.length) | 0]; };

// Internet uzilganda natijalar shu qurilmada navbatda turadi (src/lib/outbox.js)
const outbox = createOutbox((() => { try { return localStorage; } catch { return { getItem: () => null, setItem() { }, removeItem() { } }; } })());
function savePlayer() {
  try { localStorage.setItem('mq-player', JSON.stringify(S.player)); localStorage.setItem('mq-mode', S.mode); } catch { /* */ }
  const n = outbox.count();
  $('#who').textContent = 'Oʻyinchi: ' + pname() + (n ? ` · ⏳${n}` : '');
  $('#who').title = n ? `${n} ta natija hali yuborilmagan: internet tiklanganda oʻzi yuboriladi` : '';
  $('#chatfab').hidden = !chatAllowed();
}
// Navbatdagi bitta yozuvni yuborish. Bola sessiyasi faqat oʻsha bolaniki boʻlsa yuboriladi;
// katta foydalanuvchi (pedagog, ota-ona) oʻz bolalari nomidan play_as bilan yuboradi.
async function sendItem(item) {
  if (S.mode === 'adult') {
    if (!S.kids.some(k => k.id === item.student)) return 'skip';
    const { data, error, status } = await sb.rpc('play_as', { student: item.student });
    if (error) return isNetErr(error, status) ? 'retry' : 'skip';
    if (!data?.ok) return 'skip';
  } else if (!(S.mode === 'child' && isKid() && S.player.id === item.student)) return 'skip';
  if (item.step !== 'activity') {
    const { data, error, status } = await sb.rpc('submit_result', { station: item.station, score: item.score, task_scores: item.ts || [] });
    if (error) return isNetErr(error, status) ? 'retry' : /no_child_session/.test(error.message || '') ? 'skip' : 'drop';
    if (isKid() && S.player.id === item.student) S.results[item.station] = mapResult(data);
  }
  if (item.items?.length) {
    const { error, status } = await sb.rpc('log_activity', { station: item.station, items: item.items });
    if (error && isNetErr(error, status)) return { step: 'activity' };
  }
  return 'ok';
}
async function flushOutbox() {
  if (!sb) return;
  // internet qaytdimi — avval tezkor tekshiruv (soʻrovlar sessiya yangilanishini kutib osilib qolmasin)
  if (NET.offline || outbox.count()) { NET.offline = !(await reachable()); if (NET.offline) return savePlayer(); }
  if (!outbox.count()) return;
  const cur = isKid() ? S.player.id : null;
  const { sent } = await outbox.flush(sendItem);
  // katta foydalanuvchi boshqa bolalar nomidan yuborgan boʻlsa, sessiyani joriy bolaga qaytaramiz
  if (sent && S.mode === 'adult' && cur) { try { await sb.rpc('play_as', { student: cur }); } catch { /* */ } }
  savePlayer();
  if (sent && !/^#bekat-/.test(location.hash)) rerender();
}
addEventListener('online', () => flushOutbox());
setInterval(() => flushOutbox(), 60000);
const mapAct = a => ({ station: a.station_id, i: a.task_idx, type: a.task_type, score: Number(a.score), ms: a.ms, at: Date.parse(a.at) });
async function loadResults() {
  S.results = {}; S.act = [];
  if (!isKid() || !sb) return;
  const id = S.player.id;
  if (NET.offline) {
    const c = cacheGet('res:' + id) || {};
    (c.results || []).forEach(r => { S.results[r.station_id] = mapResult(r); });
    S.act = (c.act || []).map(mapAct);
    for (const it of outbox.list()) if (it.student === id && it.step !== 'activity') applyLocal(it);
    return;
  }
  let [{ data, error }, act] = await Promise.all([
    sb.from('results').select('*').eq('student_id', id),
    sb.from('activity').select('station_id, task_idx, task_type, score, ms, at').eq('student_id', id).order('at', { ascending: false }).limit(1000)
  ]);
  // internet yoʻq: shu qurilmada oxirgi koʻrilgan natijalar
  if (error || act.error) { const c = cacheGet('res:' + id); data = error ? c?.results || [] : data; act = { data: act.error ? c?.act || [] : act.data }; }
  else cacheSet('res:' + id, { results: data || [], act: (act.data || []).slice(0, 200) });
  (data || []).forEach(r => { S.results[r.station_id] = mapResult(r); });
  S.act = (act.data || []).map(mapAct);
  // hali yuborilmagan natijalar xaritada koʻrinib tursin
  for (const it of outbox.list()) if (it.student === S.player.id && it.step !== 'activity') applyLocal(it);
}
function applyLocal(it) {
  const p = S.results[it.station];
  S.results[it.station] = { student: it.student, station: it.station, score: it.score, best: Math.max(p?.best ?? 0, it.score), tries: (p?.tries || 0) + 1, ts: it.ts || [], hist: p?.hist || [], at: it.at || Date.now(), pending: true };
}
// Murabbiy agenti: joriy bolaning holati (seriya, maqsad, nishonlar, keyingi qadam)
const coach = () => coachSummary({ stations: stations(), results: Object.values(S.results), activity: S.act });

/* ---------- ovoz ---------- */
const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const spk = (text, h) => (voice.ready && text ? `<button class="spk" data-act="say" data-t="${esc(text)}" data-v="${esc(h || '')}" aria-label="Ovoz chiqarib oʻqish">${SPK}</button>` : '');
let lastKey = '';
function voiceChip() {
  const b = $('#voice');
  b.hidden = !voice.ready;
  b.setAttribute('aria-pressed', String(voice.auto));
  b.innerHTML = SPK.replace('<svg ', '<svg width="20" height="20" ') + (voice.auto ? ' Ovoz: yoniq' : ' Ovoz: oʻchiq');
}
voice.onChange(() => { voiceChip(); rerender(); });

/* ---------- xarita ---------- */
function pts(n, mob) { const p = []; for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); p.push(mob ? [i % 2 ? 70 : 30, 7 + t * 80] : [10 + t * 80, i % 2 ? 66 : 34]); } return p; }
function curve(p) {
  if (!p.length) return '';
  let d = `M${p[0][0]} ${p[0][1]}`;
  const mob = innerWidth < 600;
  for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i]; d += mob ? ` C${a} ${(b + y) / 2} ${x} ${(b + y) / 2} ${x} ${y}` : ` C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; }
  return d;
}
function isLocked(i, L) { if (!S.set.lock) return false; const n = L.findIndex(s => !resOf(s.id)); return n >= 0 && i > n; }

// Har bir sayohatning manzarasi (oʻng tomondagi bino yoki tabiat)
const LAND = {
  saroy: SCENE_REGISTON,
  gumbaz: SCENE_BUXORO,
  qishloq: '<rect x="30" y="76" width="70" height="44" fill="#e9c999"/><path d="M24 78h82l-6-10H30z" fill="#b5651d"/><rect x="56" y="94" width="16" height="26" fill="#8a4b20"/><rect x="130" y="68" width="90" height="52" fill="#f1d8ae"/><path d="M124 70h102l-8-12H132z" fill="#a0522d"/><rect x="146" y="84" width="16" height="14" fill="#7fc4e8"/><rect x="186" y="84" width="16" height="14" fill="#7fc4e8"/><rect x="246" y="70" width="8" height="50" fill="#8a4b20"/><circle cx="250" cy="58" r="26" fill="#3a9d4a"/><circle cx="240" cy="54" r="4" fill="#d7263d"/><circle cx="260" cy="64" r="4" fill="#d7263d"/>',
  tog: '<path d="M0 120L70 30l70 90z" fill="#a1764b"/><path d="M52 53l18-23 18 23-9 6-9-6-9 6z" fill="#fff"/><path d="M110 120l80-100 80 100z" fill="#8a5c33"/><path d="M170 45l20-25 20 25-10 6-10-6-10 6z" fill="#fff"/><path d="M200 120l50-58 50 58z" fill="#b8875a"/>',
  bayroq: '<g opacity=".8">' + SCENE_XIVA + '</g>' + '<path d="M30 120V14M270 120V14" stroke="#8a4b20" stroke-width="5"/><path d="M30 20Q150 60 270 20" fill="none" stroke="#5a3410" stroke-width="2"/><path d="M50 27l10 22 10-18zM90 38l10 22 10-19zM130 43l10 22 10-22zM170 43l10 22 10-22zM210 37l10 22 10-21zM244 28l8 20 10-22z" fill="#d7263d"/><path d="M70 31l10 22 10-20zM110 41l10 22 10-21zM150 44l10 22 10-22zM190 41l10 22 10-21zM228 33l8 21 10-21z" fill="#f2b21c"/><circle cx="100" cy="90" r="14" fill="#2f5fb3"/><circle cx="130" cy="80" r="14" fill="#3a9d4a"/><circle cx="160" cy="92" r="14" fill="#e94f8a"/><path d="M100 104v16M130 94v26M160 106v14" stroke="#5a3410"/>',
  kosmos: '<circle cx="70" cy="60" r="34" fill="#7986cb"/><ellipse cx="70" cy="60" rx="56" ry="10" fill="none" stroke="#f2b21c" stroke-width="5" transform="rotate(-14 70 60)"/><circle cx="58" cy="50" r="7" fill="#9fa8da"/><circle cx="240" cy="30" r="12" fill="#ef9a9a"/><path d="M180 112l14-60 14 60z" fill="#eceff1"/><path d="M188 52q6-26 12 0z" fill="#d7263d"/><path d="M180 112l-10 8h20zM208 112l10 8h-20z" fill="#d7263d"/><circle cx="194" cy="82" r="6" fill="#4fc3f7"/><path d="M188 122q6 14 12 0" fill="#f2b21c"/><path d="M120 20l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1zM270 80l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1zM20 20l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#fff59d"/>',
  zal: '<rect x="30" y="50" width="240" height="70" fill="#f1e2c4"/><path d="M20 52h260l-130-38z" fill="#8d3b2f"/><rect x="50" y="60" width="12" height="60" fill="#fff"/><rect x="90" y="60" width="12" height="60" fill="#fff"/><rect x="198" y="60" width="12" height="60" fill="#fff"/><rect x="238" y="60" width="12" height="60" fill="#fff"/><path d="M124 120V86a26 26 0 0 1 52 0v34z" fill="#5d4037"/><text x="150" y="44" font-size="18" text-anchor="middle" fill="#f2b21c">♪ ♫ ♪</text>',
  sahna: '<path d="M10 120h280v-26H10z" fill="#5d4037"/><path d="M10 94V18h22v76zM268 94V18h22v76z" fill="#c2185b"/><path d="M10 18h280v12H10z" fill="#880e4f"/><path d="M60 30l-30 64h60zM150 30l-28 64h56zM240 30l-30 64h60z" fill="#fff59d" opacity=".45"/><rect x="138" y="62" width="4" height="32" fill="#37474f"/><circle cx="140" cy="60" r="6" fill="#37474f"/><path d="M196 94l8-26 22 4-6 22z" fill="#ef6c00"/><circle cx="80" cy="84" r="10" fill="#1e88e5"/><circle cx="80" cy="84" r="4" fill="#eceff1"/>',
  orol: '<path d="M10 120q60-40 140-20t140 0v20z" fill="#f2d58a"/><path d="M200 120q-6-46 14-88" stroke="#8a4b20" stroke-width="8" fill="none"/><path d="M214 32q-34-4-52 18q30-6 52-18zM214 32q34-4 52 18q-30-6-52-18zM214 32q-18-26-44-22q24 6 44 22zM214 32q14-28 42-26q-24 8-42 26z" fill="#3a9d4a"/><circle cx="210" cy="40" r="5" fill="#8a4b20"/><circle cx="220" cy="42" r="5" fill="#8a4b20"/><path d="M30 108q10-8 20 0t20 0t20 0" fill="none" stroke="#fff" stroke-width="3"/>'
};
const curMap = h => { const m = h.replace(/^(xarita|mukofot)-?/, ''); return MAP[m] && stations(m).length ? m : 'asosiy'; };
// Barcha sayohatlar: qaysi birida qancha bekat oʻtilgan
function tripsCard(cur) {
  const list = MAPS.map(m => ({ m, L: stations(m.id) })).filter(x => x.L.length);
  if (list.length < 2) return '';
  return `<section class="card trips" aria-label="Sayohatlar"><h2>Sayohatlar</h2><div class="tripl">${list.map(({ m, L }) => {
    const d = L.filter(s => resOf(s.id)).length, on = m.id === cur;
    return `<a class="trip ${on ? 'on' : ''}" href="#${mapHash(m.id)}" style="--c:${esc(m.color)}" ${on ? 'aria-current="page"' : ''}><span class="mini-hero">${hero(m.hero)}</span><span class="tn"><b>${esc(m.n)}</b><small>${d} / ${L.length} bekat${d === L.length ? ' ✓' : ''}</small><span class="goal" aria-hidden="true"><i style="width:${d / L.length * 100}%"></i></span></span></a>`;
  }).join('')}</div></section>`;
}
function vMap(m = 'asosiy') {
  const M = MAP[m] || MAP.asosiy, main = m === 'asosiy';
  const L = stations(m), mob = innerWidth < 600, P = pts(L.length, mob);
  const nextI = L.findIndex(s => !resOf(s.id)), done = L.filter(s => resOf(s.id)).length, welcome = main ? S.set.welcome || WELCOME : M.w || '';
  const sky = M.sky ? `--sky1:light-dark(${M.sky[0]},#1b3560);--sky2:light-dark(${M.sky[1]},#2c4a7a);--hill:light-dark(${M.hill[0]},#2f6b3e);--hill2:light-dark(${M.hill[1]},#24563a);` : '';
  const meds = L.map((s, i) => {
    const r = resOf(s.id), st = r ? starsOf(r.best ?? r.score) : 0, lk = isLocked(i, L);
    return `<button ${lk ? 'disabled aria-disabled="true"' : ''} class="stn ${r ? 'done' : ''} ${lk ? 'lock' : ''} ${i === nextI ? 'next' : ''}" style="left:${P[i][0]}%;top:${P[i][1]}%;--c:${esc(s.color)}" data-act="go" data-h="bekat-${esc(s.id)}" aria-label="${i + 1}-bekat: ${esc(s.title)}${r ? `, ${st} yulduz` : ''}${lk ? ', yopiq' : ''}"><span class="med"><span class="num">${i + 1}</span>${icon(IC[s.icon] ? s.icon : 'nota', '')}${r ? `<span class="stars">${[1, 2, 3].map(k => STAR(k <= st)).join('')}</span>` : ''}</span><span class="lab">${esc(s.title)}</span></button>`;
  }).join('');
  const fin = finHash(m);
  const go = `<button class="btn ${main ? '' : 'tq'}" data-act="go" data-h="${nextI < 0 ? fin : 'bekat-' + esc(L[nextI]?.id || '')}">${done ? 'Davom etish' : 'Sayohatni boshlash'}</button>`;
  const home = !main ? '' : `<section class="home"><h1>${BRAND}: ${TAGLINE}</h1>${panorama()}<div class="home-t">${logoFull()}<p>${TAGLINE}</p>${go}</div></section>
  <nav class="gates" aria-label="Boʻlimlar">${NAVS.map(([h, n, i, c, d]) => gate({ href: h === 'xarita' ? '#xarita' : '#' + h, c, n, d, pic: icon(i, '') }).replace('class="gate"', h === 'xarita' ? 'class="gate" data-act="toMap"' : 'class="gate"')).join('')}</nav>`;
  app.innerHTML = `<div class="wrap">${home}<div class="hero" id="xaritaH"><div>${main ? '<h2>Ertaklar xaritasi</h2>' : `<h1>${esc(M.n)}</h1>`}<p class="mut">${esc(M.d)}</p></div><div class="row">${!main ? '<button class="btn ghost" data-act="go" data-h="xarita">← Asosiy xarita</button>' : ''}${done === L.length && L.length ? `<button class="btn pom" data-act="go" data-h="${fin}">Mukofotni koʻrish</button>` : ''}${main ? '' : go}</div></div>
  <div class="map scene-${esc(M.scene)}" style="${sky}${mob ? `height:${L.length * 150 + 40}px` : ''}"><span class="sun"></span><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 72Q25 56 50 70T100 64V100H0Z" fill="var(--hill)"/><path d="M0 86Q30 74 60 86T100 80V100H0Z" fill="var(--hill2)"/><path d="${curve(P)}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".85"/><path d="${curve(P)}" fill="none" stroke="#e0a419" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
  <svg class="landsc" viewBox="0 0 300 120" aria-hidden="true"><g opacity=".8">${LAND[M.scene] || LAND.saroy}</g></svg>
  ${meds}<div class="guide">${hero(M.hero)}</div>${welcome ? `<div class="bubble">${spk(welcome, M.hero)}${esc(welcome)}</div>` : ''}</div>
  ${main && isKid() ? coachCard() : ''}
  ${tripsCard(m)}
  <div class="grid2"><div class="card"><h2>Mozaika</h2><div class="mos">${mosaic(L, s => resOf(s.id), 170)}<div><p><b>${done} / ${L.length}</b> ta konvert yigʻildi.</p><p class="mut">Oʻyinchi: <b>${esc(pname())}</b>. ${S.player ? '' : 'Oʻyinni boshlashdan oldin kirib oling.'}</p><button class="btn ghost sm" data-act="who">${S.player ? 'Oʻyinchini almashtirish' : 'Kirish'}</button></div></div></div>
  <div class="card meth"><h3>Pedagog uchun qisqacha</h3><ul><li><b>Yosh:</b> 5–7 yosh (katta va tayyorlov guruhlari).</li><li><b>Maqsad:</b> xalq va zamonaviy qoʻshiqlar orqali etnomadaniy tasavvurni boyitish.</li><li><b>Rivojlanadi:</b> eshitish idroki, ritm hissi, milliy cholgʻularni tanish, musiqiy atamalar.</li><li><b>Kirish:</b> bola guruh kodini terib, oʻz rasmini va rasmli parolini tanlaydi. Natijalar pedagog va ota-onaga koʻrinadi.</li></ul></div></div></div>`;
}

// Murabbiy kartochkasi: ragʻbat, seriya, kunlik maqsad, nishonlar va keyingi qadam
function coachCard() {
  const c = coach(), msg = kidMessage(c), got = new Set(c.badges), g = Math.min(c.today, c.goal);
  return `<section class="card coach" aria-label="Murabbiy"><div class="coach-top"><div class="mini-hero">${hero('guide')}</div><div class="bubble">${spk(msg, 'guide')}${esc(msg)}</div></div>
  <div class="cstats"><div class="cs"><b>${c.streak}</b><span>kun ketma-ket</span></div>
  <div class="cs grow"><span>Bugungi maqsad: <b>${g} / ${c.goal}</b> topshiriq</span><span class="goal" role="progressbar" aria-valuemin="0" aria-valuemax="${c.goal}" aria-valuenow="${g}"><i style="width:${g / c.goal * 100}%"></i></span></div>
  ${c.next ? `<button class="btn tq sm" data-act="go" data-h="bekat-${esc(c.next.station)}">${c.next.why === 'new' ? 'Keyingi bekat' : 'Takrorlash'}: ${esc(c.next.title)} →</button>` : ''}</div>
  <div class="badges" aria-label="Nishonlar">${BADGES.map(b => `<span class="bdg ${got.has(b.id) ? 'on' : ''}" title="${esc(b.n + ': ' + b.d)}">${icon(b.icon, '')}<small>${esc(b.n)}</small></span>`).join('')}</div></section>`;
}

/* ---------- bekat ---------- */
let R = null;
// Haqiqiy ovoz yozuvlarini oldindan yuklash (yuklanmagan boʻlsa playNote / playHit sintezga oʻtadi)
// navbat bilan: roʻyxatdagi birinchi cholgʻular tezroq tayyor boʻladi (hammasi bir vaqtda yuklansa, sekin tarmoqda hammasi kechikadi)
const warm = ids => loadSampleList(import.meta.env.BASE_URL).then(() => ids.reduce((p, id) => p.then(() => loadInstrument(id)).catch(() => {}), Promise.resolve())).catch(() => {});
// Cholgʻu jumlasi: t — boshlanish, L — uzunroq variant (ustaxona sahnasi). Xotira va ketma-ketlik oʻyinlarida qisqasi (≤1,1 s).
const strum = (id, ms, t, gap = 0.035) => ms.forEach((m, i) => playNote(id, m, 0.5, t + i * gap));
const PH = {
  dutor: (t, L) => { strum('dutor', [50, 57, 62], t); if (L) { strum('dutor', [50, 57], t + 0.3); strum('dutor', [50, 57, 62], t + 0.45); } },
  rubob: (t, L) => { for (let i = 0; i < (L ? 8 : 5); i++) pluck(69, t + i * 0.08, 0.9, 0.35); },
  tanbur: t => [[55, 0], [57, 0.3], [62, 0.6]].forEach(([m, d]) => playNote('tanbur', m, 0.5, t + d)),
  gijjak: (t, L) => { playNote('gijjak', 62, L ? 0.7 : 0.9, t); if (L) playNote('gijjak', 65, 0.9, t + 0.75); },
  chang: t => strum('chang', [60, 64, 67, 72], t, 0.13),
  nay: (t, L) => { if (L) { playNote('nay', 74, 0.6, t); playNote('nay', 79, 1, t + 0.65); } else playNote('nay', 74, 0.8, t); },
  surnay: t => [[67, 0, 0.32], [69, 0.38, 0.32], [71, 0.76, 0.8]].forEach(([m, d, l]) => playNote('surnay', m, l, t + d)),
  karnay: (t, L) => { const [lo, mid] = INST.karnay.keys; if (L) { playNote('karnay', lo, 0.9, t); playNote('karnay', mid, 1.6, t + 0.75); } else playNote('karnay', lo, 1, t); },
  doira: (t, L) => { playHit('doira', 'bum', t); playHit('doira', 'tak', t + 0.25); playHit('doira', 'tak', t + 0.4); if (L) playHit('doira', 'shiq', t + 0.6); },
  nogora: t => { playHit('nogora', 'dum', t); playHit('nogora', 'tak', t + 0.2); playHit('nogora', 'tak', t + 0.35); playHit('nogora', 'dum', t + 0.5); },
  qongiroq: t => bell(84, t),
  tarvuz: t => PLAY.raqs(t)
};
const SHORT_IDS = ['dutor', 'doira', 'nay', 'karnay']; // stansiya oʻyinlaridagi yozib olingan cholgʻular
// qoʻngʻiroqcha (toʻgʻri javob, mukofot) — birinchi bosishda yuklanadi (AudioContext foydalanuvchi harakatidan keyin)
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => warm([BELL_ID]), { once: true, capture: true }));
const short = (k, t = ac().currentTime + 0.02) => { if (k !== 'tarvuz') PH[k]?.(t, false); };
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
const markTime = () => { if (R && R.ms[R.step] == null) R.ms[R.step] = Date.now() - R.t0; };
function startStation(id) {
  const st0 = S.stations.find(s => s.id === id && s.active !== false);
  const L = stations(mapOf(st0)), i = L.findIndex(s => s.id === id), st = L[i];
  if (!st) { location.hash = 'xarita'; return; }
  if (isLocked(i, L)) { location.hash = mapHash(mapOf(st)); setTimeout(() => toast('Bu bekat hali yopiq. Avval oldingi bekatlarni oʻting.'), 50); return; }
  R = { st, step: -1, sc: [], ms: [], sel: new Set(), seq: [], ans: null, revealed: false };
  if ((st.tasks || []).some(t => t.type === 'match' || t.type === 'seq')) warm(SHORT_IDS);
  // «Avval oʻrganing» darsidan qaytildi: oʻsha topshiriqdan davom etiladi
  const bk = readBack();
  if (bk && bk.st === id && bk.step >= 0 && bk.step < (st.tasks || []).length && S.player) {
    clearBack(); R.step = bk.step - 1; R.sc = bk.sc || []; R.ms = bk.ms || []; ACT.next(); return;
  }
  vStation();
}
/* ---------- topshiriq ↔ dars bogʻlanishi ---------- */
const BACK_KEY = 'mq.back';
function readBack() { try { const b = JSON.parse(sessionStorage.getItem(BACK_KEY)); return b && Date.now() - b.at < 3 * 3600e3 ? b : null; } catch { return null; } }
function clearBack() { try { sessionStorage.removeItem(BACK_KEY); } catch { /* */ } }
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[data-learn]');
  if (a && R && R.step >= 0) try { sessionStorage.setItem(BACK_KEY, JSON.stringify({ st: R.st.id, title: R.st.title, step: R.step, sc: R.sc, ms: R.ms, at: Date.now() })); } catch { /* */ }
}, true);
/** shu sahifaga (dars, cholgʻu) bogʻlangan bekatlar */
function linkedStations(h) {
  const want = '#' + h, out = [];
  for (const m of MAPS) for (const s of stations(m.id)) if ((s.tasks || []).some(t => learnOf(t) === want)) out.push({ s, m });
  return out;
}
const LEARN_PAGE = /^(chal-|djmaktab-|uskuna-|uskunalar-|ustaxona$)/;
function taskBar(h) {
  let el = document.getElementById('taskbar');
  const bk = readBack(), back = bk && LEARN_PAGE.test(h) ? bk : null, links = LEARN_PAGE.test(h) ? linkedStations(h).filter(x => x.s.id !== back?.st).slice(0, 2) : [];
  if (h.startsWith('bekat-') && bk && h !== 'bekat-' + bk.st) clearBack();
  if (!back && !links.length) { el?.remove(); return; }
  if (!el) { el = document.createElement('nav'); el.id = 'taskbar'; el.className = 'taskbar'; el.setAttribute('aria-label', 'Bogʻliq topshiriqlar'); document.body.append(el); }
  el.innerHTML = (back ? `<a class="btn tq sm" href="#bekat-${esc(back.st)}">↩ Topshiriqqa qaytish: ${esc(back.title)}</a>` : '')
    + links.map(({ s, m }) => `<a class="btn ghost sm" href="#bekat-${esc(s.id)}">🎯 Topshiriqqa oʻtish: ${esc(s.title)} <small>(${esc(m.n)})</small></a>`).join('')
    + '<button class="tbx" data-act="tbClose" aria-label="Yopish">✕</button>';
}
function scene(st, mini, lines, sp) {
  return `<div class="scene ${mini ? 'mini' : ''}" style="--c:${esc(st.color)}">${mini ? '' : `<svg class="sc-land" viewBox="0 0 300 120" aria-hidden="true">${LAND[MAP[mapOf(st)]?.scene] || LAND.saroy}</svg>`}${hero(st.hero)}<div class="talk">${lines.map(l => `<div class="bubble">${spk(sp || l, st.hero)}${esc(l)}</div>`).join('')}</div></div>`;
}
const tipAllowed = () => aiEnabled && isKid();
function fbHtml() {
  const st = R.st, h = HER[st.hero]?.n || 'Ertakchi';
  let tip = '';
  if (tipAllowed()) {
    tip = R.tip != null
      ? `<div class="ai"><div class="bubble">${R.tipBusy ? '' : spk(R.tip, st.hero)}<span id="tip">${esc(R.tip || 'Oʻylayapti…')}</span></div></div>`
      : `<div class="ai"><div><button class="btn ai-b sm" data-act="heroTip">✨ ${esc(h)} nima deydi?</button></div></div>`;
  }
  return `<span class="row" style="gap:8px">${spk(R.fb, st.hero)}<span>${esc(R.fb)}</span></span>${tip}`;
}
function vStation() {
  const st = R.st, T = st.tasks || [];
  stopAll();
  const dots = T.map((_, i) => `<i class="${i < R.step ? 'ok' : i === R.step ? 'on' : ''}"></i>`).join('');
  let h = `<div class="wrap"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="${mapHash(mapOf(st))}">← Xarita</button><h2>${esc(st.title)}</h2><div class="dots" role="img" aria-label="${Math.max(0, R.step) + 1} / ${T.length}">${dots}</div></div>`;
  if (R.step < 0) h += scene(st, 0, (st.speech || []).filter(Boolean)) + `<div class="row" style="margin-top:18px"><button class="btn tq" data-act="next">${T.length ? 'Topshiriqqa oʻtish →' : 'Davom etish →'}</button><span class="mut small">${esc(HER[st.hero]?.n || '')} sizni kutyapti</span></div>`;
  else if (R.step >= T.length) h += vReward();
  else { const t = T[R.step]; h += scene(st, 1, [t.q || ''], taskSpeech(t)) + `<div class="task card">${taskTop(t)}${({ sort: vSort, rhythm: vRhythm, match: vMatch, seq: vSeq, tf: vTf, inst: vInstQ, echo: vEcho, note: vNoteQ, cmp: vCmp, beat: vBeat, play: vPlay, blitz: vBlitz }[t.type] || vQuiz)(t)}</div>`; }
  app.innerHTML = h + '</div>';
  const t = T[R.step], step = R.step, done = R.ans != null || R.revealed;
  // ovozli topshiriq: savol oʻqilgach (yoki darhol) ovoz bir marta yangraydi
  const auto = t && step >= 0 && step < T.length ? ((t.type === 'quiz' || t.type === 'tf') && t.s && R.ans == null ? () => { const b = $('.play'); if (b) play(t.s, b); } : autoSound(R, t)) : null, qz = !!auto;
  const key = st.id + ':' + step + ':' + (step < 0 ? 's' : step >= T.length ? 'r' : done ? 'f' : 'q');
  if (voice.auto && key !== lastKey) {
    lastKey = key;
    const txt = step < 0 ? (st.speech || []).filter(Boolean).join(' ') : step >= T.length ? R.rewardText : done ? R.fb : taskSpeech(t);
    const p = voice.speak(txt, st.hero);
    if (qz) { const r0 = R; p.then(() => { if (R === r0 && R.step === step && R.ans == null) auto(); }); return; }
  }
  if (qz && key !== R.autoKey) { R.autoKey = key; const r0 = R; setTimeout(() => { if (R === r0 && R.step === step && R.ans == null) auto(); }, 400); }
}
function vSort(t) {
  const it = t.items || [];
  return `<p class="mut">Rasmni bosing — ovozini eshitasiz va belgilaysiz. Soʻng «Tayyor»ni bosing.</p><div class="tiles">${it.map((x, i) => {
    const sel = R.sel.has(i); let cls = sel ? 'sel' : '', mk = '';
    if (R.revealed) { if (sel) mk = x.ok ? CHK : CRS; else if (x.ok) cls = 'miss'; }
    return `<button class="tile ${cls}" data-act="pick" data-i="${i}" aria-pressed="${sel}">${icon(sndIcon(x.s))}<span>${esc(x.l)}</span>${mk ? `<span class="mark">${mk}</span>` : ''}</button>`;
  }).join('')}</div>
  <div class="fb" aria-live="polite">${R.revealed ? fbHtml() : ''}</div><div class="row" style="margin-top:12px">${R.revealed ? '<button class="btn tq" data-act="next">Keyingi →</button>' : '<button class="btn" data-act="sortDone">Tayyor</button>'}</div>`;
}
function vQuiz(t) {
  return `${t.s ? `<div class="listen"><button class="play" data-act="play" data-s="${esc(t.s)}" aria-label="Tinglash"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="#fff"/></svg></button><span class="mut">Kuyni yana tinglash uchun tugmani bosing</span></div>` : ''}
  <div class="opts">${(t.opts || []).map((o, i) => { let c = ''; if (R.ans != null) { if (i === +t.a) c = 'ok'; else if (i === R.ans) c = 'no'; } return `<button class="opt ${c}" data-act="opt" data-i="${i}" ${R.ans != null ? 'disabled' : ''}>${t.icons && t.icons[i] ? icon(t.icons[i], '') : ''}<span>${esc(o)}</span></button>`; }).join('')}</div>
  <div class="fb" aria-live="polite">${R.ans != null ? fbHtml() : ''}</div>${R.ans != null ? '<div class="row" style="margin-top:12px"><button class="btn tq" data-act="next">Keyingi →</button></div>' : ''}`;
}
function vRhythm(t) {
  const P = toks(t.p), done = R.revealed;
  return `<div class="legend">${Object.keys(RTOK).map(k => `<button class="rbtn ${RTOK[k][1] ? 'big' : ''}" data-act="rhy" data-k="${k}" ${done ? 'disabled' : ''}>${ric(k)}<span>${RTOK[k][2]}</span></button>`).join('')}</div>
  <p><b>Naqsh:</b></p><div class="pat">${P.map(k => `<span class="${RTOK[k][1] ? 'L' : ''}" title="${RTOK[k][2]}">${ric(k)}</span>`).join('')}</div>
  <div class="row"><button class="play" data-act="rhyPlay" aria-label="Naqshni tinglash"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="#fff"/></svg></button><span class="mut">Tinglang, soʻng yuqoridagi tugmalar bilan takrorlang</span></div>
  <p><b>Siz:</b></p><div class="pat">${R.seq.length ? R.seq.map((k, i) => `<span class="${RTOK[k][1] ? 'L' : ''} ${done ? (P[i] === k ? 'ok' : 'no') : ''}">${ric(k)}</span>`).join('') : '<em>hali hech narsa bosilmadi</em>'}</div>
  <div class="fb" aria-live="polite">${done ? fbHtml() : ''}</div><div class="row">${done ? (R.okR ? '<button class="btn tq" data-act="next">Keyingi →</button>' : '<button class="btn" data-act="rhyReset">Yana urinib koʻrish</button><button class="btn ghost" data-act="next">Keyingi →</button>') : `<button class="btn ghost sm" data-act="rhyUndo" ${R.seq.length ? '' : 'disabled'}>Oxirgisini oʻchirish</button>`}</div>`;
}
const nextRow = () => '<div class="row" style="margin-top:12px"><button class="btn tq" data-act="next">Keyingi →</button></div>';
// Xotira oʻyini: kartochkalarni ochib, ovozi bir xil juftlarni topish
function vMatch() {
  const done = R.revealed;
  return `<p class="mut">Kartochkani bosing — ovozini eshitasiz. Ovozi bir xil ikkita kartochkani toping!</p>
  <div class="cards">${R.cards.map((k, i) => { const got = R.got.has(k), open = got || R.open.includes(i); return `<button class="mcard ${open ? 'open' : ''} ${got ? 'got' : ''}" data-act="mFlip" data-i="${i}" ${got || done ? 'disabled' : ''} aria-label="${open ? esc(SND[k]) : `${i + 1}-kartochka`}">${open ? icon(k, '') : '<span class="q">?</span>'}</button>`; }).join('')}</div>
  <p class="mut small">Urinishlar: <b>${R.moves}</b> · topilgan juftlar: <b>${R.got.size} / ${new Set(R.cards).size}</b></p>
  <div class="fb" aria-live="polite">${done ? fbHtml() : ''}</div>${done ? nextRow() : ''}`;
}
// Ketma-ketlik: cholgʻular chalgan tartibni eslab, xuddi shunday bosish
function vSeq(t) {
  const it = t.items || [], done = R.revealed, pool = INSTR.filter(k => it.includes(k));
  return `<div class="row"><button class="play" data-act="sqPlay" aria-label="Tinglash"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="#fff"/></svg></button><span class="mut">${R.heard ? 'Yana tinglash mumkin.' : 'Avval tinglang:'} ${it.length} ta cholgʻu ketma-ket chaladi</span></div>
  <div class="tiles" style="margin-top:12px">${pool.map(k => `<button class="tile" data-act="sqTap" data-k="${k}" ${done || !R.heard ? 'disabled' : ''}>${icon(k)}<span>${esc(SND[k])}</span></button>`).join('')}</div>
  <p><b>Siz:</b></p><div class="pat">${R.seq.length ? R.seq.map((k, i) => `<span class="${done ? (it[i] === k ? 'ok' : 'no') : ''}">${icon(k, '')}</span>`).join('') : '<em>hali hech narsa bosilmadi</em>'}</div>
  <div class="fb" aria-live="polite">${done ? fbHtml() : ''}</div><div class="row">${done ? (R.okR ? '<button class="btn tq" data-act="next">Keyingi →</button>' : '<button class="btn" data-act="sqReset">Yana urinib koʻrish</button><button class="btn ghost" data-act="next">Keyingi →</button>') : `<button class="btn ghost sm" data-act="sqUndo" ${R.seq.length ? '' : 'disabled'}>Oxirgisini oʻchirish</button>`}</div>`;
}
// Toʻgʻri yoki notoʻgʻri
function vTf(t) {
  const c = v => (R.ans == null ? '' : v === t.a ? 'ok' : v === R.ans ? 'no' : '');
  return `${t.s ? `<div class="listen"><button class="play" data-act="play" data-s="${esc(t.s)}" aria-label="Tinglash"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="#fff"/></svg></button><span class="mut">Tovushni yana tinglash uchun tugmani bosing</span></div>` : ''}
  <div class="opts tf"><button class="opt ${c(true)}" data-act="tfAns" data-v="1" ${R.ans != null ? 'disabled' : ''}>${CHK}<span>Toʻgʻri</span></button><button class="opt ${c(false)}" data-act="tfAns" data-v="0" ${R.ans != null ? 'disabled' : ''}>${CRS}<span>Notoʻgʻri</span></button></div>
  <div class="fb" aria-live="polite">${R.ans != null ? fbHtml() : ''}</div>${R.ans != null ? nextRow() : ''}`;
}
function vReward() {
  const st = R.st, m = mapOf(st), pct = R.pct ?? 0, s = starsOf(pct), L = stations(m), i = L.findIndex(x => x.id === st.id), nxt = L[i + 1];
  const head = `${pct >= 60 ? pr() : 'Yaxshi harakat!'} «${st.title}» bekati oʻtildi`;
  R.rewardText = head + '. Konvertni bosing!';
  const nb = (R.newBadges || []).map(id => BADGE[id]).filter(Boolean);
  if (nb.length) R.rewardText += ' Yangi nishon: ' + nb.map(b => b.n).join(', ') + '!';
  return `<div class="reward"><div class="rwhero">${hero(st.hero)}</div><h2>${spk(R.rewardText, st.hero)} ${esc(head)}</h2><div class="bigstars" aria-label="${s} yulduz">${[1, 2, 3].map(k => STAR(k <= s)).join('')}</div><p class="mut">Natija: ${pct}%. ${pct < 60 ? 'Xafa boʻlmang, keyinroq yana urinib koʻrish mumkin!' : ''}</p>${R.saveErr ? `<p class="note">${esc(R.saveErr)}</p>` : ''}${R.saveNote ? `<p class="mut small">⏳ ${esc(R.saveNote)}</p>` : ''}
  ${nb.length ? `<div class="newb" role="status"><b>Yangi nishon!</b>${nb.map(b => `<span class="bdg on">${icon(b.icon, '')}<small>${esc(b.n)}</small></span>`).join('')}</div>` : ''}
  <button class="env" data-act="env" aria-label="Konvertni ochish"><svg viewBox="0 -64 200 214"><g class="letter"><rect x="40" y="30" width="120" height="90" rx="6" fill="#fff" stroke="#ecdcc4"/><g transform="translate(70 34) scale(.3)">${mosaic(L, x => x.id === st.id, 200).replace(/<\/?svg[^>]*>/g, '')}</g></g><rect x="20" y="50" width="160" height="96" rx="8" fill="#f3d9a4"/><path d="M20 146l80-56 80 56z" fill="#ecc985"/><path class="flap" d="M20 50h160l-80 56z" fill="#e0b56a"/><path d="M28 54h144M28 142h144" stroke="#d7263d" stroke-width="3" stroke-dasharray="10 8"/></svg></button><p class="mut small">Konvertni bosing!</p>
  <div class="row">${nxt ? `<button class="btn tq" data-act="go" data-h="bekat-${esc(nxt.id)}">Keyingi bekat: ${esc(nxt.title)} →</button>` : `<button class="btn pom" data-act="go" data-h="${finHash(m)}">Mukofotni olish →</button>`}<button class="btn ghost" data-act="go" data-h="${mapHash(m)}">Xaritaga qaytish</button></div></div>`;
}
async function finish() {
  const T = R.st.tasks || [], pct = T.length ? Math.round(R.sc.reduce((a, b) => a + (b || 0), 0) / T.length * 100) : 100, sid = R.st.id;
  R.pct = pct; R.saveErr = ''; R.saveNote = '';
  if (pct >= 60) joy(R.st.hero, 2200);
  [72, 76, 79, 84].forEach((m, i) => bell(m, ac().currentTime + 0.1 + i * 0.15, 0.2));
  if (!isKid()) {
    const p = S.local[sid];
    S.local[sid] = { score: pct, best: Math.max(p?.best || 0, pct), tries: (p?.tries || 0) + 1, at: Date.now() };
    try { localStorage.setItem('mq-guest', JSON.stringify(S.local)); } catch { /* */ }
    return;
  }
  const ts = Array.from({ length: T.length }, (_, i) => Math.round((R.sc[i] || 0) * 100) / 100);
  const before = new Set(coach().badges);
  // Murabbiy uchun: har bir topshiriq natijasi va unga ketgan vaqt
  const items = T.map((t, i) => ({ i, type: t.type, score: ts[i], ms: Math.round(R.ms[i] || 0) }));
  const addAct = () => { const now = new Date().toISOString(); S.act = [...items.map(x => mapAct({ station_id: sid, task_idx: x.i, task_type: x.type, score: x.score, ms: x.ms, at: now })), ...S.act]; };
  const rec = { student: S.player.id, station: sid, score: pct, ts, items };
  try {
    if (NET.offline) throw Object.assign(new Error('offline'), { status: 0 });
    if (S.mode === 'adult') {
      const { data, error, status } = await sb.rpc('play_as', { student: S.player.id });
      if (error) throw Object.assign(error, { status });
      if (!data?.ok) throw new Error('forbidden');
    }
    const { data, error, status } = await sb.rpc('submit_result', { station: sid, score: pct, task_scores: ts });
    if (error) throw Object.assign(error, { status });
    S.results[sid] = mapResult(data);
    const { error: aErr, status: aSt } = await sb.rpc('log_activity', { station: sid, items });
    if (!aErr) addAct();
    else if (isNetErr(aErr, aSt)) { outbox.add({ ...rec, step: 'activity' }); addAct(); savePlayer(); }
    R.newBadges = coach().badges.filter(b => !before.has(b));
    flushOutbox();
  } catch (e) {
    if (isNetErr(e, e?.status)) {
      // internet yoʻq: natija qurilmada qoladi, bola uchun hammasi odatdagidek davom etadi
      NET.offline = true;
      outbox.add({ ...rec, step: 'result' });
      applyLocal({ ...rec, at: Date.now() }); addAct();
      R.newBadges = coach().badges.filter(b => !before.has(b));
      R.saveNote = 'Internet yoʻq: natija shu qurilmada saqlandi va internet tiklanganda oʻzi yuboriladi.';
      savePlayer();
      return;
    }
    R.saveErr = /no_child_session/.test(e?.message || '') ? 'Sessiya muddati tugagan: natija saqlanmadi. Qaytadan kiring.' : 'Natijani saqlab boʻlmadi: ' + errText(e);
    if (/no_child_session/.test(e?.message || '')) { S.player = null; savePlayer(); }
  }
}

/* ---------- mukofot ---------- */
// Har bir sayohatning unvoni (sertifikatda)
const TITLES = { asosiy: 'Yosh musiqachi', maqom: 'Maqom bilimdoni', qoshiq: 'Qoʻshiqchi bolakay', cholgu: 'Cholgʻu bilimdoni', bayram: 'Bayram qoʻshiqchisi', raqs: 'Ritm ustasi', kosmos: 'Kosmik musiqachi', orkestr: 'Orkestr bilimdoni', sahna: 'Sahna yulduzi' };
function vFinal(m = 'asosiy') {
  const M = MAP[m] || MAP.asosiy, L = stations(m), rs = L.map(s => resOf(s.id)), done = rs.filter(Boolean).length;
  const avg = done ? Math.round(rs.reduce((a, r) => a + (r ? (r.best ?? r.score) : 0), 0) / L.length) : 0;
  const what = m === 'asosiy' ? 'barcha musiqiy bekatlarni oʻtdingiz' : `«${esc(M.n)}» sayohatini yakunladingiz`;
  app.innerHTML = `<div class="wrap"><div class="cert"><h1>${done === L.length ? 'Tabriklaymiz!' : 'Mozaika hali toʻliq emas'}</h1><p style="font-size:20px">${done === L.length ? `<b>${esc(pname())}</b>, siz ${what} va <b>«${esc(TITLES[m] || TITLES.asosiy)}»</b> unvoniga sazovor boʻldingiz!` : `Yana ${L.length - done} ta bekat qoldi. Mozaikani toʻldiring!`}</p>${mosaic(L, s => resOf(s.id), 240)}<p class="mut">Umumiy natija: ${avg}%</p>
  <table class="stack"><thead><tr><th>Bekat</th><th>Yulduzlar</th><th>Natija</th></tr></thead><tbody>${L.map((s, i) => { const r = rs[i]; return `<tr><td>${esc(s.title)}</td><td><span class="bigstars" style="display:inline-flex">${[1, 2, 3].map(k => STAR(r && k <= starsOf(r.best ?? r.score))).join('').replace(/<svg /g, '<svg width="22" height="22" ')}</span></td><td class="n">${r ? (r.best ?? r.score) + '%' : '—'}</td></tr>`; }).join('')}</tbody></table>
  <div class="row" style="justify-content:center;margin-top:16px"><button class="btn tq" data-act="go" data-h="${mapHash(m)}">Xaritaga</button><button class="btn ghost" data-act="go" data-h="ustaxona">Musiqa ustaxonasi</button><button class="btn ghost" data-act="print">Chop etish</button></div></div></div>`;
  if (done === L.length) [72, 76, 79, 84, 88].forEach((m, i) => bell(m, ac().currentTime + 0.1 + i * 0.18, 0.2));
}

/* ---------- ustaxona ---------- */
const WR = [{ m: 71, c: '#e94f8a', n: 'Si' }, { m: 69, c: '#f2b21c', n: 'Lya' }, { m: 66, c: '#3a9d4a', n: 'Fa#' }, { m: 64, c: '#0f8b8d', n: 'Mi' }, { m: 62, c: '#2f5fb3', n: 'Re' }, { d: 'tak', c: '#8a4b20', n: 'Tak' }, { d: 'bum', c: '#d7263d', n: 'Bum' }];
const W = { grid: WR.map(() => Array(12).fill(0)), on: false, step: 0, timer: null, bpm: 110, inst: 'dutor' };
// Kuy yasash cholgʻulari; sh — oktava siljishi (yozib olingan notalar diapazoniga tushishi uchun)
const WINST = [['dutor', 'Dutor', -12], ['rubob', 'Rubob', 0], ['tanbur', 'Tanbur', -12], ['gijjak', 'Gʻijjak', 0], ['chang', 'Chang', 0], ['nay', 'Nay', 12], ['surnay', 'Surnay', 0],
  ['fortepiano', 'Fortepiano', 0], ['marimba', 'Marimba', 0], ['ksilofon', 'Ksilofon', 12], ['gitara', 'Gitara', -12], ['skripka', 'Skripka', 0], ['fleyta', 'Fleyta', 12], ['saksofon', 'Saksofon', -12]];
const WSH = Object.fromEntries(WINST.map(([k, , s]) => [k, s]));
function wNote(i, t) {
  const r = WR[i];
  if (r.d) return playHit('doira', r.d, t);
  if (W.inst === 'rubob') return pluck(r.m, t, 0.9, 0.5); // rubob yozuvi hali yoʻq — sintez
  playNote(W.inst, r.m + (WSH[W.inst] || 0), Math.min(0.9, 60 / W.bpm / 2 * 0.95), t, true);
}
function wTick() {
  const t = ac().currentTime + 0.02;
  W.grid.forEach((r, i) => { if (r[W.step]) wNote(i, t); });
  document.querySelectorAll('.sg .now').forEach(b => b.classList.remove('now'));
  document.querySelectorAll(`.sg [data-c="${W.step}"]`).forEach(b => b.classList.add('now'));
  W.step = (W.step + 1) % 12;
}
function wStop() { W.on = false; clearInterval(W.timer); W.timer = null; }
function wStart() { wStop(); ac(); W.on = true; W.timer = setInterval(wTick, 60000 / W.bpm / 2); }
const PADS = [['dutor', 'Dutor', '#c97b3a'], ['rubob', 'Rubob', '#a0522d'], ['tanbur', 'Tanbur', '#8a4b20'], ['gijjak', 'Gʻijjak', '#6d4c41'], ['chang', 'Chang', '#a8561a'],
  ['nay', 'Nay', '#3a9d4a'], ['surnay', 'Surnay', '#7a4a1f'], ['karnay', 'Karnay', '#e0a419'], ['doira', 'Doira', '#d7263d'], ['nogora', 'Nogʻora', '#6f5148'],
  ['qongiroq', 'Qoʻngʻiroqcha', '#2f5fb3'], ['tarvuz', 'Raqs kuyi', '#0f8b8d']];
const PAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'q', 'w'];
// oldindan yuklash: sahna cholgʻulari (kuy yasash cholgʻusi tanlanganda yuklanadi)
const WORK_IDS = [...new Set(PADS.map(x => x[0]))].filter(k => INST[k] || k === BELL_ID);
function pad(k) { stopAll(); PH[k]?.(ac().currentTime + 0.02, true); if (INST[k]) loadInstrument(k); } // hali yuklanmagan boʻlsa — navbatsiz
function vWork() {
  app.innerHTML = `<div class="wrap ws"><div><h1>Musiqa ustaxonasi</h1><p class="mut">Erkin ijod burchagi: kataklarni bosib oʻz kuyingizni yarating, cholgʻularni chalib koʻring, ovozingizdan pianino yasang, orkestrni boshqaring va sehrli zar bilan yangi kuylar toping!</p></div>
  <section class="card"><div class="row" style="justify-content:space-between"><h2>Kuy yasash</h2><div class="row"><select id="winst" aria-label="Cholgʻu">${WINST.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
  <label class="ck">Surʼat <input type="range" style="width:140px" id="wbpm" min="70" max="160" value="${W.bpm}"></label></div></div>
  <div class="row" style="margin:12px 0"><button class="btn tq" data-act="wPlay">${W.on ? 'Toʻxtatish' : 'Chalish'}</button><button class="btn ghost sm" data-act="wPre" data-p="usul">Doira usuli</button><button class="btn ghost sm" data-act="wPre" data-p="kuy">Namuna kuy</button><button class="btn ghost sm" data-act="wPre" data-p="clr">Tozalash</button></div>
  <div class="sg">${W.grid.map((r, i) => r.map((v, j) => `<button class="${v ? 'on' : ''}" style="--rc:${WR[i].c}" data-act="cell" data-r="${i}" data-c="${j}" aria-label="${WR[i].n} ${j + 1}" aria-pressed="${!!v}"></button>`).join('')).join('')}</div>
  <p class="mut small">Yuqoridagi 5 qator — kuy pardalari (Re, Mi, Fa#, Lya, Si), pastki 2 qator — doiraning «tak» va «bum» zarbalari.</p></section>
  <section><h2>Cholgʻular sahnasi</h2><p class="mut">Bosing yoki klaviaturadagi 1–9, 0, Q, W tugmalarini bosing.</p><div class="pads">${PADS.map(([k, n, c], i) => `<button class="pad" style="--c:${c}" data-act="pad" data-k="${k}"><span class="part">${INST[k] ? instArt(k) : icon(k, '')}</span><span>${n}</span><kbd>${PAD_KEYS[i].toUpperCase()}</kbd></button>`).join('')}</div></section>
  ${workExtraHtml()}</div>`;
  $('#winst').value = W.inst;
  mountWorkExtra();
  warm([...new Set([W.inst, 'doira', ...WORK_IDS])]);
}

/* ---------- kim oʻynayapti ---------- */
const W2 = { code: '', roster: null, pick: null, pin: '', err: '', busy: false, left: null };
try { W2.code = localStorage.getItem('mq-group') || ''; } catch { /* */ }

function whoModal() {
  if (!configured) {
    return modal(`<h2>Kim oʻynayapti?</h2><p class="note">Server hali sozlanmagan: oʻyin faqat mehmon rejimida ishlaydi.</p><div class="row"><button class="btn tq" data-act="setGuest">Mehmon sifatida oʻynash</button><button class="btn ghost" data-act="close">Yopish</button></div>`);
  }
  if (S.mode === 'adult') {
    const groups = [...new Set(S.kids.map(k => k.group || ''))];
    const list = S.kids.length
      ? groups.map(g => `${g ? `<h3>${esc(g)}</h3>` : ''}<div class="plist">${S.kids.filter(k => (k.group || '') === g).map(k => `<button data-act="playAs" data-id="${esc(k.id)}">${icon(k.avatar, 'av')}<span>${esc(k.name)}</span></button>`).join('')}</div>`).join('')
      : `<p class="mut">${S.profile.role === 'parent' ? 'Hali farzand ulanmagan. Ota-onalar kabinetida pedagog bergan kod bilan ulang.' : 'Guruhlaringizda hali bola yoʻq. Pedagog panelida qoʻshing.'}</p>`;
    return modal(`<h2>Kim oʻynayapti?</h2><p class="mut small">Siz <b>${esc(S.profile.full_name)}</b> hisobidan kirgansiz. Natija tanlangan bola nomiga yoziladi.</p>${list}<div class="row"><button class="btn ghost" data-act="setGuest">Mehmon sifatida</button><button class="btn ghost" data-act="close">Yopish</button></div>`);
  }
  if (W2.roster) return rosterModal();
  modal(`<h2>Kim oʻynayapti?</h2>${isKid() ? `<p>Hozir: <b>${esc(S.player.name)}</b></p>` : ''}
  <form id="codeF" class="aform"><label class="f">Guruh kodi (pedagogdan oling)<input type="text" name="code" required maxlength="6" minlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(W2.code)}" class="codein" placeholder="ABC234"></label>
  ${W2.err ? `<p class="note" role="alert">${esc(W2.err)}</p>` : ''}<button class="btn tq" ${W2.busy ? 'disabled' : ''}>${W2.busy ? 'Qidirilmoqda…' : 'Davom etish →'}</button></form>
  <div class="row">${isKid() ? '<button class="btn ghost" data-act="childOut">Chiqish</button>' : ''}<button class="btn ghost" data-act="setGuest">Mehmon sifatida oʻynash</button><button class="btn ghost" data-act="close">Yopish</button></div>
  <p class="mut small">Mehmon natijalari faqat shu qurilmada saqlanadi va jurnalga tushmaydi.</p>`);
}
function rosterModal() {
  const r = W2.roster;
  if (W2.pick) {
    const k = W2.pick;
    return modal(`<h2>${icon(k.avatar, 'av')} ${esc(k.name)}</h2><p>Oʻz rasmli parolingni bos: 4 ta rasm.</p>
    <div class="pindots" aria-label="${W2.pin.length} / 4">${[0, 1, 2, 3].map(i => `<i class="${i < W2.pin.length ? 'on' : ''}"></i>`).join('')}</div>
    <div class="pinpad">${PIN_ICONS.map((ic, i) => `<button data-act="pin" data-d="${i}" aria-label="${esc(SND[ic] || ic)}" ${W2.busy ? 'disabled' : ''}>${icon(ic, '')}</button>`).join('')}</div>
    ${W2.err ? `<p class="note" role="alert">${esc(W2.err)}</p>` : ''}
    <div class="row"><button class="btn ghost sm" data-act="pinBack" ${W2.pin ? '' : 'disabled'}>← Oʻchirish</button><button class="btn ghost sm" data-act="rosterBack">Boshqa bola</button></div>`);
  }
  modal(`<h2>${esc(r.group || 'Guruh')}: oʻz rasmingni top</h2>
  ${r.kids.length ? `<div class="plist">${r.kids.map(k => `<button data-act="pickKid" data-id="${esc(k.id)}" ${W2.busy ? 'disabled' : ''}>${icon(k.avatar, 'av')}<span>${esc(k.name)}</span></button>`).join('')}</div>` : '<p class="mut">Bu guruhda hali bola yoʻq.</p>'}
  ${W2.err ? `<p class="note" role="alert">${esc(W2.err)}</p>` : ''}
  <div class="row"><button class="btn ghost" data-act="codeBack">← Boshqa kod</button><button class="btn ghost" data-act="close">Yopish</button></div>`);
}
async function ensureAnon() {
  const { data: { session } } = await sb.auth.getSession();
  if (session?.user?.is_anonymous) return;
  const { error } = await sb.auth.signInAnonymously();
  if (error) throw error;
}
async function lookupCode(code) {
  W2.busy = true; W2.err = ''; whoModal();
  try {
    await ensureAnon();
    const { data, error } = await sb.rpc('group_roster', { code });
    if (error) throw error;
    if (!data.length) { W2.err = 'Bunday guruh topilmadi. Kodni tekshiring.'; }
    else {
      W2.code = code; try { localStorage.setItem('mq-group', code); } catch { /* */ }
      W2.roster = { group: data[0].group_name, kids: data.map(k => ({ id: k.id, name: k.name, avatar: k.avatar, pin: k.has_pin })) };
    }
  } catch (e) { W2.err = errText(e); }
  W2.busy = false; whoModal();
}
async function childLogin(kid, pin) {
  W2.busy = true; W2.err = ''; whoModal();
  try {
    const { data, error } = await sb.rpc('child_login', { code: W2.code, student: kid.id, pin: pin || null });
    if (error) throw error;
    if (!data.ok) {
      W2.pin = '';
      W2.err = data.error === 'wrong_pin' ? `Parol notoʻgʻri. Yana ${data.left} ta urinish qoldi.` : data.error === 'locked' ? 'Juda koʻp xato. 15 daqiqadan soʻng qayta urinib koʻr yoki pedagogga ayt.' : 'Kirib boʻlmadi. Pedagogga murojaat qiling.';
      W2.busy = false; return whoModal();
    }
    S.mode = 'child'; S.player = data.student; savePlayer();
    W2.roster = null; W2.pick = null; W2.pin = ''; W2.busy = false;
    await loadResults(); close(); afterPick(); flushOutbox();
  } catch (e) { W2.busy = false; W2.pin = ''; W2.err = errText(e); whoModal(); }
}
function afterPick() { if (R && R.step < 0) ACT.next(); else route(true); }

/* ---------- gapiradigan agent: ertak qahramoni bilan suhbat ---------- */
// Bola mikrofon orqali gapiradi yoki tayyor tugmalarni bosadi; qahramon ovoz chiqarib javob beradi.
const C = { msgs: [], chips: [], busy: false, err: '', mic: null, at: null, loc: {} };
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
// Suhbat hamma boʻlimda ochiq. Guruh kodi bilan kirgan bola — AI bilan; mehmon — tayyor javoblar bilan gaplashadi.
function chatAllowed() { return true; }
const chatAI = () => aiEnabled && isKid() && !NET.offline;
const curHash = () => location.hash.slice(1) || 'xarita';
function pageInfo(h = curHash()) {
  if (h.startsWith('bekat-')) { const st = S.stations.find(s => s.id === h.slice(6)); return { title: st?.title, types: (st?.tasks || []).map(t => t.type) }; }
  if (h.startsWith('mavzu-')) return { title: curTopic()?.title };
  return {};
}
const curPlace = () => placeInfo(curHash(), heroKey('guide'), pageInfo());
function chatCtx() {
  if (R && (location.hash || '').startsWith('#bekat-')) {
    const n = (R.st.tasks || []).length;
    return { station: R.st.id, step: R.step >= 0 && R.step < n ? R.step : null, hero: R.st.hero, title: R.st.title };
  }
  const t = curTopic();
  if (t) return { station: null, step: null, topic: t.id, hero: HER[t.hero] && t.hero !== 'aziza' ? t.hero : heroKey('guide'), title: t.title };
  return { station: null, step: null, hero: heroKey('guide'), title: '' };
}
function defaultChips(ctx) {
  if (!chatAI()) return curPlace().chips; // tayyor javobi bor savollar
  if (ctx.topic) return ['Bu mavzu nima haqida?', 'Menga qiziq maʼlumot ayt', 'Menga savol ber'];
  if (ctx.step != null) return ['Yordam ber', 'Bu qanday cholgʻu?', 'Menga topishmoq ayt'];
  if (ctx.station) return ['Bu bekat nima haqida?', 'Menga topishmoq ayt', 'Qoʻshiq aytib ber'];
  return curPlace().chips;
}
function chatModal() {
  // boshqa boʻlimga oʻtilsa — suhbat yangidan, shu boʻlim haqidagi gap bilan boshlanadi
  if (C.at !== curHash()) Object.assign(C, { at: curHash(), msgs: [], chips: [], err: '', loc: {} });
  const ctx = chatCtx(), h = HER[ctx.hero]?.n || 'Aziza', chips = C.chips.length ? C.chips : defaultChips(ctx), ai = chatAI();
  const greet = ctx.station ? `Men ${h}man. «${ctx.title}» bekatidamiz. Topshiriq qiyin boʻlsa, soʻra — yoʻl koʻrsataman!` : curPlace().greet;
  modal(`<div class="chat"><div class="chat-h"><div class="mini-hero">${hero(ctx.hero)}</div><div><h2>${esc(h)} bilan suhbat</h2><p class="mut small">${canListen ? 'Mikrofonni bosib gapiring yoki tugmani tanlang.' : 'Tugmani tanlang yoki savolingizni yozing.'}</p></div></div>
  <div class="chat-log" id="chatLog" aria-live="polite">${[{ role: 'hero', text: greet, hero: ctx.hero }, ...C.msgs].map(m => m.role === 'kid' ? `<div class="cm kid"><span>${esc(m.text)}</span></div>` : `<div class="cm hero"><span class="bubble">${spk(m.text, m.hero)}${esc(m.text)}</span></div>`).join('')}${C.busy ? '<div class="cm hero"><span class="bubble typing" aria-label="Oʻylayapti"><i></i><i></i><i></i></span></div>' : ''}</div>
  ${C.err ? `<p class="note" role="alert">${esc(C.err)}</p>` : ''}
  <div class="chips">${chips.map(c => `<button class="btn ghost sm" data-act="chatChip" data-t="${esc(c)}" ${C.busy ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>
  <form id="chatF" class="chat-in">${canListen ? `<button type="button" class="mic ${C.mic ? 'on' : ''}" data-act="chatMic" aria-label="${C.mic ? 'Tinglashni toʻxtatish' : 'Gapirish'}" ${C.busy ? 'disabled' : ''}>${MIC}</button>` : ''}<input name="m" maxlength="300" autocomplete="off" placeholder="${C.mic ? 'Tinglayapman…' : 'Savolingiz…'}" aria-label="Xabar"><button class="btn tq sm" ${C.busy ? 'disabled' : ''}>Yuborish</button></form>
  <div class="row" style="justify-content:space-between"><span class="mut small">${ai ? 'Suhbat tarbiyachingiz va ota-onangizga ham koʻrinadi.' : 'Hozir qahramon tayyor javoblardan gapiradi. AI bilan erkin suhbat uchun guruh kodi bilan kiring.'}</span><button class="btn ghost sm" data-act="chatClose">Yopish</button></div></div>`);
  const log = $('#chatLog'); if (log) log.scrollTop = log.scrollHeight;
}
const chatOpen = () => isModalOpen() && !!$('.chat');
async function chatSend(text) {
  text = String(text || '').trim().slice(0, 300);
  if (!text || C.busy) return;
  if (C.mic) { C.mic.stop(); C.mic = null; }
  voice.stop(); stopAll();
  if (C.at !== curHash()) Object.assign(C, { at: curHash(), msgs: [], chips: [], err: '', loc: {} });
  const place = curPlace(), at = C.at, ctx = chatCtx(), history = C.msgs.slice(-8).map(m => ({ role: m.role, text: m.text }));
  C.msgs.push({ role: 'kid', text }); C.err = ''; C.chips = [];
  const local = () => { const a = localAnswer(text, place, C.loc); if (!a) return false; C.msgs.push({ role: 'hero', text: a.text, hero: ctx.hero }); C.chips = a.chips; C.busy = false; if (chatOpen()) chatModal(); voice.speak(a.text, ctx.hero); return true; };
  if (!chatAI()) {
    if (!local()) { C.err = 'Bu savolga tayyor javobim yoʻq. Guruh kodi bilan kirsangiz, AI bilan erkin gaplashamiz.'; C.chips = place.chips; if (chatOpen()) chatModal(); }
    return;
  }
  C.busy = true;
  chatModal();
  try {
    const r = await callAI('chat', { message: text, station: ctx.station, step: ctx.step, hero: ctx.hero, history, ...(ctx.topic ? { topic: ctx.topic } : {}), ...(!ctx.station && !ctx.topic ? { page: pageForAI(place) } : {}) });
    if (C.at !== at) { C.busy = false; return; } // javob kelguncha bola boshqa boʻlimga oʻtib ketdi
    C.msgs.push({ role: 'hero', text: r.text, hero: r.hero || ctx.hero }); C.chips = r.chips || [];
    if (C.msgs.length > 30) C.msgs = C.msgs.slice(-30);
    C.busy = false;
    if (chatOpen()) chatModal();
    voice.speak(r.text, r.hero || ctx.hero, { live: true });
  } catch (e) {
    C.busy = false;
    if (C.at !== at) return;
    if (local()) return; // AI band — tayyor javob bor boʻlsa, bola javobsiz qolmaydi
    C.err = aiMsg(e); C.chips = place.chips;
    if (chatOpen()) chatModal();
  }
}

/* ---------- hodisalar ---------- */
const ACT = {
  go: b => { location.hash = b.dataset.h; },
  toMap: (b, e) => { e.preventDefault(); document.getElementById('xaritaH')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  chat: () => { C.err = ''; chatModal(); },
  chatClose: () => { if (C.mic) { C.mic.stop(); C.mic = null; } voice.stop(); close(); },
  chatChip: b => chatSend(b.dataset.t),
  chatMic: b => {
    if (C.mic) { C.mic.stop(); return; }
    voice.stop(); stopAll(); C.err = '';
    const inp = $('#chatF input');
    C.mic = listen({
      onText: (t, final) => { if (inp && inp.isConnected) inp.value = t; if (final) chatSend(t); },
      onEnd: err => { const was = C.mic; C.mic = null; if (err) C.err = err; if (chatOpen() && (err || was)) chatModal(); }
    });
    if (C.mic) { b.classList.add('on'); b.setAttribute('aria-label', 'Tinglashni toʻxtatish'); if (inp) inp.placeholder = 'Tinglayapman…'; }
    else if (chatOpen()) chatModal();
  },
  who: () => { W2.err = ''; whoModal(); },
  print: () => print(),
  setGuest: () => { S.player = 'guest'; savePlayer(); close(); afterPick(); },
  playAs: async b => {
    const k = S.kids.find(x => x.id === b.dataset.id); if (!k) return;
    const { data, error, status } = NET.offline ? { error: { message: 'offline' }, status: 0 } : await sb.rpc('play_as', { student: k.id });
    // internet yoʻq: baribir oʻynaymiz, natija navbatga tushadi va keyin shu bola nomidan yuboriladi
    if (!(error && isNetErr(error, status)) && (error || !data?.ok)) return toast('Bu bola nomidan oʻynab boʻlmadi.');
    S.player = { id: k.id, name: k.name, avatar: k.avatar }; savePlayer(); await loadResults(); close(); afterPick();
  },
  childOut: async () => { await sb.rpc('child_logout'); S.player = null; S.results = {}; savePlayer(); close(); route(true); },
  codeBack: () => { W2.roster = null; W2.err = ''; whoModal(); },
  rosterBack: () => { W2.pick = null; W2.pin = ''; W2.err = ''; whoModal(); },
  pickKid: b => { const k = W2.roster.kids.find(x => x.id === b.dataset.id); if (!k) return; W2.err = ''; if (k.pin) { W2.pick = k; W2.pin = ''; whoModal(); } else childLogin(k); },
  pin: b => { if (W2.pin.length >= 4) return; W2.pin += b.dataset.d; bell(72 + +b.dataset.d * 2, ac().currentTime + 0.01, 0.15); if (W2.pin.length === 4) childLogin(W2.pick, W2.pin); else whoModal(); },
  pinBack: () => { W2.pin = W2.pin.slice(0, -1); whoModal(); },
  tbClose: () => { clearBack(); document.getElementById('taskbar')?.remove(); },
  next: () => {
    if (!S.player && R.step < 0) { whoModal(); return; }
    R.step++; R.sel = new Set(); R.seq = []; R.ans = null; R.revealed = false; R.okR = false; R.tip = null; R.tipBusy = false; R.t0 = Date.now();
    const nt = (R.st.tasks || [])[R.step];
    if (nt?.type === 'match') { R.cards = shuffle([...nt.items, ...nt.items]); R.open = []; R.got = new Set(); R.moves = 0; }
    if (nt?.type === 'seq') R.heard = false;
    prepTask(R, nt);
    if (R.step === (R.st.tasks || []).length) { finish().then(() => { if (R && R.step >= (R.st.tasks || []).length) vStation(); }); }
    vStation();
  },
  play: b => play(b.dataset.s, b),
  mFlip: b => {
    const i = +b.dataset.i, k = R.cards[i];
    if (R.revealed || R.open.length >= 2 || R.open.includes(i) || R.got.has(k)) return;
    short(k); R.open.push(i);
    if (R.open.length === 2) {
      R.moves++;
      const [a, c] = R.open.map(x => R.cards[x]);
      if (a === c) {
        R.got.add(a); R.open = [];
        const pairs = new Set(R.cards).size;
        if (R.got.size === pairs) {
          markTime(); const f = Math.round(pairs / R.moves * 100) / 100; R.sc[R.step] = f; R.revealed = true;
          R.fb = f === 1 ? pr() + ' Hamma juftni birinchi urinishda topdingiz!' : `${pr()} Barcha juftlar topildi: ${R.moves} ta urinish.`;
          setTimeout(() => [79, 84, 88].forEach((m, j) => bell(m, ac().currentTime + 0.05 + j * 0.12, 0.2)), 500);
        }
      } else {
        const r0 = R, st = R.step;
        setTimeout(() => { if (R === r0 && R.step === st) { R.open = []; vStation(); } }, 1100);
      }
    }
    vStation();
  },
  sqPlay: b => {
    const it = R.st.tasks[R.step].items || [], t0 = ac().currentTime + 0.1;
    stopAll(); it.forEach((k, i) => short(k, t0 + i * 1.2));
    b.classList.add('on'); setTimeout(() => b.classList.remove('on'), it.length * 1200);
    if (!R.heard) { R.heard = true; setTimeout(() => { if (R && !R.revealed) vStation(); }, it.length * 1200); }
  },
  sqTap: b => {
    const it = R.st.tasks[R.step].items || [], k = b.dataset.k;
    if (R.revealed || R.seq.length >= it.length) return;
    short(k); R.seq.push(k);
    if (R.seq.length === it.length) {
      markTime();
      const ok = it.filter((x, i) => R.seq[i] === x).length, f = ok / it.length;
      if (R.sc[R.step] == null) R.sc[R.step] = Math.round(f * 100) / 100;
      R.okR = f === 1; R.revealed = true;
      R.fb = f === 1 ? pr() + ' Tartib toʻppa-toʻgʻri!' : `${it.length} tadan ${ok} tasi oʻz joyida. Yana tinglab, qaytadan urinib koʻring!`;
    }
    vStation();
  },
  sqUndo: () => { R.seq.pop(); vStation(); },
  sqReset: () => { R.seq = []; R.revealed = false; R.tip = null; vStation(); },
  tfAns: b => {
    const t = R.st.tasks[R.step], v = b.dataset.v === '1'; R.ans = v; markTime();
    const ok = v === t.a; R.sc[R.step] = ok ? 1 : 0;
    R.fb = ok ? pr() + ' Toʻgʻri topdingiz!' : `Bu gap ${t.a ? 'toʻgʻri' : 'notoʻgʻri'} edi. Endi bilib oldingiz!`;
    stopAll(); ok ? bell(84, ac().currentTime + 0.02, 0.25) : osc(ac().currentTime + 0.02, 'triangle', 220, 0.01, 0.3, 0.3, 150); vStation();
  },
  pick: b => { if (R.revealed) return; const i = +b.dataset.i, x = R.st.tasks[R.step].items[i]; play(x.s); R.sel.has(i) ? R.sel.delete(i) : R.sel.add(i); b.classList.toggle('sel'); b.setAttribute('aria-pressed', R.sel.has(i)); },
  sortDone: () => {
    const it = R.st.tasks[R.step].items || []; let ok = 0;
    it.forEach((x, i) => { if (!!x.ok === R.sel.has(i)) ok++; });
    markTime(); const f = it.length ? ok / it.length : 1; R.sc[R.step] = f; R.revealed = true;
    R.fb = f === 1 ? pr() + ' Hammasi toʻgʻri!' : f >= 0.6 ? `Yaxshi! ${it.length} tadan ${ok} tasi toʻgʻri. Yashil chiziqli rasmlarni ham eslab qoling.` : `Xafa boʻlmang! ${it.length} tadan ${ok} tasi toʻgʻri. Keyingisida albatta uddalaysiz.`;
    stopAll(); vStation();
  },
  opt: b => {
    const t = R.st.tasks[R.step], i = +b.dataset.i; R.ans = i; markTime(); const ok = i === +t.a; R.sc[R.step] = ok ? 1 : 0;
    R.fb = ok ? pr() + ' Toʻgʻri javob!' : 'Toʻgʻri javob yashil rangda koʻrsatildi.';
    stopAll(); ok ? bell(84, ac().currentTime + 0.02, 0.25) : osc(ac().currentTime + 0.02, 'triangle', 220, 0.01, 0.3, 0.3, 150); vStation();
  },
  rhy: b => {
    const k = b.dataset.k, P = toks(R.st.tasks[R.step].p), t = ac().currentTime + 0.01;
    (RTOK[k][0] === 'clap' ? clap : stomp)(t, RTOK[k][1]); R.seq.push(k);
    if (R.seq.length >= P.length) { markTime(); const ok = R.seq.join() === P.join(); if (R.sc[R.step] == null) R.sc[R.step] = ok ? 1 : 0; R.okR = ok; R.revealed = true; R.fb = ok ? pr() + ' Ritm toʻppa-toʻgʻri!' : 'Biroz farq bor. Yana tinglab, qaytadan urinib koʻring!'; }
    vStation();
  },
  rhyPlay: b => { const d = playPattern(R.st.tasks[R.step].p); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), d * 1000); },
  rhyUndo: () => { R.seq.pop(); vStation(); },
  rhyReset: () => { R.seq = []; R.revealed = false; R.tip = null; vStation(); },
  env: b => { b.classList.add('open'); [79, 84, 88].forEach((m, i) => bell(m, ac().currentTime + 0.05 + i * 0.12, 0.2)); },
  cell: b => { const r = +b.dataset.r, c = +b.dataset.c; W.grid[r][c] ^= 1; b.classList.toggle('on'); b.setAttribute('aria-pressed', !!W.grid[r][c]); if (W.grid[r][c]) wNote(r, ac().currentTime + 0.01); },
  wPlay: b => { W.on ? wStop() : wStart(); b.textContent = W.on ? 'Toʻxtatish' : 'Chalish'; },
  wPre: b => {
    const p = b.dataset.p; W.grid = WR.map(() => Array(12).fill(0));
    if (p === 'usul') { [0, 6, 9].forEach(c => { W.grid[6][c] = 1; }); [3, 4, 10].forEach(c => { W.grid[5][c] = 1; }); }
    if (p === 'kuy') { [[4, 0], [3, 1], [2, 2], [1, 3], [2, 5], [1, 6], [0, 7], [1, 9], [2, 10], [4, 11]].forEach(([r, c]) => { W.grid[r][c] = 1; }); [0, 6].forEach(c => { W.grid[6][c] = 1; }); [3, 9].forEach(c => { W.grid[5][c] = 1; }); }
    vWork();
  },
  pad: b => { pad(b.dataset.k); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 150); },
  say: b => {
    if (b.classList.contains('on')) { voice.stop(); b.classList.remove('on'); return; }
    document.querySelectorAll('.spk.on').forEach(x => x.classList.remove('on')); stopAll(); b.classList.add('on');
    voice.speak(b.dataset.t, b.dataset.v).finally(() => b.classList.remove('on'));
  },
  voice: () => {
    voice.setAuto(!voice.auto);
    if (!voice.auto) { voice.stop(); return; }
    lastKey = '';
    if (R && (location.hash || '').startsWith('#bekat-')) vStation();
    else voice.speak('Ovozli yordamchi yoqildi. Endi topshiriqlarni ovoz chiqarib oʻqib beraman.', 'guide');
  },
  heroTip: async () => {
    if (!tipAllowed() || !R || R.tipBusy) return;
    const r0 = R, st = R.st, step = R.step, t = st.tasks[step], live = () => R === r0 && R.step === step;
    const answer = answerOf(R, t) || (t.type === 'quiz' || t.type === 'tf' ? { ans: R.ans } : t.type === 'sort' ? { sel: [...R.sel] } : t.type === 'match' ? { moves: R.moves } : { seq: R.seq.slice() });
    R.tip = ''; R.tipBusy = true; vStation();
    try {
      const { text } = await callAI('tip', { station: st.id, step, answer });
      if (live()) { R.tip = text; R.tipBusy = false; vStation(); if (voice.auto) voice.speak(text, st.hero); }
    } catch (e) { if (live()) { R.tip = null; R.tipBusy = false; vStation(); } toast(aiMsg(e)); }
  }
};
Object.assign(ACT, UACT, SACT, LGACT, T2ACT, T3ACT, CHACT, WXACT, KYACT, CPACT, STACT);
initCompanion({ hero, esc, voice, info: pageInfo });
initWorkshop({ esc, toast, voice });
initChal({ app, esc, hero, voice, spk, praise: pr });
initKuy({ app, esc, hero, voice, spk, praise: pr });
// DJ boʻlimi (pult, treklar, DJ maktabi) — ogʻir, shuning uchun faqat kerak boʻlganda yuklanadi
let DJM = null, djP = null;
function loadDj() {
  return djP ||= Promise.all([import('./dj.js'), import('./djschool.js')]).then(([d, s]) => {
    d.initDj({ app, esc, hero, voice, spk });
    s.initDjSchool({ app, esc, hero, voice, spk, praise: pr });
    return (DJM = { ...d, ...s });
  }).catch(e => { djP = null; throw e; });
}
const djStop = () => DJM?.djStop();
// sahifa yuklanguncha foydalanuvchi boshqa sahifaga oʻtib ketgan boʻlsa — chizilmaydi
function djRoute(h, f) {
  app.innerHTML = '<div class="wrap"><p class="mut" role="status">Yuklanmoqda…</p></div>';
  loadDj().then(M => { if ((location.hash.slice(1) || 'xarita') === h) f(M); })
    .catch(() => { if ((location.hash.slice(1) || 'xarita') === h) app.innerHTML = '<div class="wrap"><p class="note">DJ boʻlimini yuklab boʻlmadi. Internetni tekshirib, sahifani yangilang.</p></div>'; });
}
initTasks2({ R: () => R, render: () => { if (R) vStation(); }, markTime, pr, fbHtml, nextRow, esc });
initUsk({ app, esc, hero, voice, spk, praise: pr });
initStudio({ app, esc, hero, voice, spk, praise: pr });
initLearnGame({ app, esc, hero, voice, spk, chatAllowed, heroName: h => HER[heroKey(h)]?.n || 'Aziza' });
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = ACT[b.dataset.act]; if (f) f(b, e); });
document.addEventListener('submit', e => {
  if (e.target.id === 'chatF') { e.preventDefault(); chatSend(new FormData(e.target).get('m')); return; }
  if (e.target.id !== 'codeF') return;
  e.preventDefault();
  const code = String(new FormData(e.target).get('code') || '').trim().toUpperCase();
  if (code.length === 6 && !W2.busy) lookupCode(code);
});
document.addEventListener('input', e => { if (e.target.id === 'wbpm') { W.bpm = +e.target.value; if (W.on) wStart(); } if (e.target.classList.contains('codein')) e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
document.addEventListener('change', e => { if (e.target.id === 'winst') { W.inst = e.target.value; warm([W.inst]); } });
document.addEventListener('keydown', e => {
  if (location.hash !== '#ustaxona' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  // e.code — klaviatura tili (lotin / kirill) qanday boʻlmasin bir xil ishlaydi
  const i = PAD_KEYS.findIndex(k => e.code === (/\d/.test(k) ? 'Digit' : 'Key') + k.toUpperCase());
  if (i >= 0) {
    pad(PADS[i][0]);
    document.querySelectorAll('.pad')[i]?.classList.add('hit');
    setTimeout(() => document.querySelectorAll('.pad.hit').forEach(x => x.classList.remove('hit')), 150);
  }
});

/* ---------- yoʻnalish ---------- */
let lastRoute = '';
function route(force) {
  const h = location.hash.slice(1) || 'xarita';
  document.documentElement.dataset.sec = secOfRoute(h);
  if (h !== lastRoute) voice.stop();
  if (!h.startsWith('ustaxona')) wStop();
  if (h !== lastRoute) workExtraStop();
  if (!h.startsWith('uskuna')) uskStop();
  if (h !== lastRoute) { studioStop(); learnStop(); djStop(); chalStop(); kuyStop(); if (R && !h.startsWith('bekat-')) tasks3Stop(R); }
  document.querySelectorAll('#nav a').forEach(a => { const k = a.getAttribute('href').slice(1); (h === k || (k === 'xarita' && (h.startsWith('bekat-') || h.startsWith('mukofot') || h.startsWith('xarita-'))) || (k === 'uskunalar' && h.startsWith('uskuna')) || (k === 'organish' && (h.startsWith('mavzu-') || h.startsWith('organish-') || h === 'chal' || h.startsWith('chal-') || h.startsWith('djmaktab') || h.startsWith('kuyyarat')))) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (h === 'chal' || h.startsWith('chal-')) {
    R = null;
    if (lastRoute !== h || !document.querySelector('.chal')) { stopAll(); vChal(h.slice(5)); }
  }
  else if (h === 'kuyyarat' || h.startsWith('kuyyarat-')) {
    R = null;
    if (lastRoute !== h || !document.querySelector('.kx')) { stopAll(); vKuy(h.slice(9)); }
  }
  else if (h === 'djmaktab' || h.startsWith('djmaktab-')) {
    R = null;
    if (lastRoute !== h || !document.querySelector('.chal, .djpage')) { stopAll(); djRoute(h, M => M.vDjSchool(h.slice(9))); }
  }
  else if (h === 'organish' || h.startsWith('organish-') || h.startsWith('mavzu-')) {
    R = null;
    // qahramon rasmlari yuklanib qayta chizilganda sahifa qayta yuklanmasin
    if (lastRoute !== h || !document.querySelector('.learn')) { stopAll(); if (h.startsWith('mavzu-')) vTopic(h.slice(6)); else vLearn(h.slice(9)); }
  }
  else if (h.startsWith('bekat-')) {
    const id = h.slice(6);
    // sozlamalar keyin yuklansa (masalan, sayohat yopilgan), bekat hali ochiqmi — qayta tekshiriladi
    const avail = R && stations(mapOf(R.st)).some(s => s.id === id);
    if (!R || R.st.id !== id || lastRoute !== h || !avail) startStation(id); else vStation();
  }
  else if (h.startsWith('uskuna')) {
    R = null;
    // xuddi shu sahifa qayta chizilsa (masalan, qahramon rasmlari yuklanganda), boshlangan oʻyin uzilmasin
    if (lastRoute !== h || !document.querySelector('.usk')) {
      stopAll();
      if (h === 'uskunalar-oyin') vUskQuiz(true, 'milliy'); else if (h === 'uskunalar-oyin-z') vUskQuiz(true, 'zamonaviy'); else if (h === 'uskunalar-farq') vFarq(true);
      else if (h === 'uskunalar-bastakor') vComposer(); else if (h === 'uskunalar-loop') vDj(); else if (h === 'uskunalar-dj') djRoute(h, M => M.vDjSection()); else if (h.startsWith('uskunalar-dj-')) djRoute(h, M => M.vGear(h.slice(13))); else if (h.startsWith('uskuna-')) vInst(h.slice(7)); else vUsk(h.slice(10));
    }
  }
  else { R = null; stopAll(); if (h === 'ustaxona') vWork(); else if (h.startsWith('mukofot')) vFinal(curMap(h)); else vMap(curMap(h)); }
  if (lastRoute !== h && !force) scrollTo(0, 0);
  if (lastRoute !== h) taskBar(h);
  lastRoute = h;
  companionRoute(h);
}
// Jonli sahna: sahifa har safar qayta chizilganda (topshiriq qadamlari) oʻz joyiga qaytariladi
function stageSync() {
  const h = location.hash.slice(1) || 'xarita', task = R && h.startsWith('bekat-') && R.step >= 0 ? (R.st.tasks || [])[R.step] : null;
  mountStage(app, stagePlan(h, { task }), import.meta.env.BASE_URL);
}
new MutationObserver(stageSync).observe(app, { childList: true });
const isMapPage = h => /^(xarita|mukofot)(-|$)/.test(h);
function rerender() { const h = location.hash.slice(1) || 'xarita'; if (h.startsWith('bekat-')) { if (R) vStation(); } else if (isMapPage(h)) route(true); }
addEventListener('hashchange', () => route());
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const h = location.hash.slice(1) || 'xarita'; if (/^xarita(-|$)/.test(h)) vMap(curMap(h)); }, 200); });

// Realistik qahramon rasmlari (public/heroes/heroes.json). Yoʻq boʻlsa — SVG qahramonlar qoladi.
async function loadHeroImages() {
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'heroes/heroes.json', { cache: 'no-cache' });
    if (!r.ok) return;
    const got = setHeroImages(await r.json(), import.meta.env.BASE_URL);
    if (!got.length) return;
    // kadrlar oldindan yuklanadi, gapirganda rasm almashinuvi miltillamasin
    await Promise.all(got.flatMap(heroFrames).map(src => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = src; })));
    const fab = document.querySelector('#chatfab .hero-svg');
    if (fab) fab.outerHTML = hero('guide');
    route();
  } catch { /* SVG qahramonlar bilan davom etamiz */ }
}

/* ---------- ishga tushirish ---------- */
async function boot() {
  let saved = null, savedMode = 'none';
  try { saved = JSON.parse(localStorage.getItem('mq-player') || 'null'); savedMode = localStorage.getItem('mq-mode') || 'none'; } catch { /* */ }
  if (saved === 'guest') S.player = 'guest';
  savePlayer(); route();
  initHeroAnim(voice);
  loadHeroImages();
  voice.init();
  if (!sb) return;
  const kidSaved = saved && saved !== 'guest' && saved.id;
  // Internet yoʻq: oxirgi oʻyinchi bilan davom etamiz (natijalar navbatga tushadi, keyin yuboriladi)
  const resumeOffline = () => {
    if (!kidSaved || (savedMode !== 'child' && savedMode !== 'adult')) return false;
    S.mode = savedMode; S.player = saved;
    if (savedMode === 'adult') { S.profile = cacheGet('profile') || { full_name: '', role: 'teacher' }; S.kids = cacheGet('kids') || []; }
    return true;
  };
  // Internet yoʻq boʻlsa serverni kutmaymiz: darhol keshdan ishlaymiz
  if (!(await reachable(3000))) {
    NET.offline = true;
    S.stations = cacheGet('stations') || S.stations; S.set = cacheGet('settings') || {};
    if (!resumeOffline() && S.player !== 'guest') S.player = null;
    await loadResults().catch(() => { });
    savePlayer(); route(true);
    return;
  }
  let offline = false;
  try {
    const [st, set, sess] = await Promise.all([loadStations(), loadSettings(), sb.auth.getSession()]);
    if (st.length) S.stations = st;
    S.set = set;
    if (sess.error && isNetErr(sess.error)) offline = true;
    const u = sess.data?.session?.user;
    if (u?.is_anonymous) {
      S.mode = 'child';
      const { data: sid, error, status } = await sb.rpc('session_student');
      if (error && isNetErr(error, status)) offline = true;
      if (kidSaved && (saved.id === sid || offline)) S.player = saved; else if (S.player !== 'guest') S.player = null;
    } else if (u) {
      let prof = null;
      try { prof = await getProfile(u.id); if (prof) cacheSet('profile', prof); } catch (e) { if (isNetErr(e)) { offline = true; prof = cacheGet('profile'); } }
      if (prof && prof.status === 'active') {
        S.mode = 'adult'; S.profile = prof;
        const { data: kids, error } = await sb.from('students').select('id, name, avatar, group_id, groups(name)').order('name');
        if (error) S.kids = cacheGet('kids') || [];
        else { S.kids = (kids || []).map(k => ({ id: k.id, name: k.name, avatar: k.avatar, group: k.groups?.name || '' })); cacheSet('kids', S.kids); }
        if (kidSaved && S.kids.some(k => k.id === saved.id)) S.player = saved; else if (S.player !== 'guest') S.player = null;
      }
    } else if (!(offline && resumeOffline()) && S.player !== 'guest') S.player = null;
    await loadResults();
  } catch (e) {
    console.error(e);
    if (resumeOffline()) await loadResults().catch(() => { });
  }
  savePlayer();
  route(true);
  flushOutbox();
}
boot();
// Bir marta internet bilan ochilgach, oʻyin internetsiz ham ochiladi (src/sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(e => console.warn('sw', e)));
}
