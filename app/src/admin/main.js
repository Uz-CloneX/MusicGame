// Pedagog va administrator paneli. admin.html: pedagoglar (administrator ham kira oladi);
// administrator.html: faqat administrator, login bilan kiriladi (body data-mode="admin").
// Pedagog: oʻz guruhlari, bolalari, natijalar, baholash. Administrator: barcha guruhlar,
// foydalanuvchilarni tasdiqlash, bekatlar (kontent) va sozlamalar. Ruxsatlarni RLS taʼminlaydi.
import '../styles/app.css';
import '../styles/milliy.css';
import { sb, configured, mapResult, getProfile, loadStations, loadSettings } from '../lib/supabase.js';
import { $, esc, modal, close, ask, toast, page, errText, fdt, fdShort, p2, downloadCsv } from '../lib/util.js';
import { SND, HER, CRIT, CRIT_DESC, CRIT_HOW, LV, DEF, DEF_MAPS, MAPS, MAP, mapOf, INST_NAME, ECHO_INST, NOTE_NAME, WELCOME, starsOf, AVATARS, AV_NAME, PIN_ICONS, toks, RTOK, cleanTask, TYPES, INSTR, taskCrit, CMP_K, PLAY_INST, BEAT_INST, INST_ALL, taskGoal, learnOf } from '../lib/content.js';
import { SONGS, SONG } from '../lib/songs.js';
import { IC, icon, STAR, LOGO } from '../lib/art.js';
import { aiEnabled, callAI, aiMsg } from '../lib/ai.js';
import { mountAuth, statusScreen } from '../lib/auth.js';
import { coachSummary, alertsFor, autoLevel, BADGE } from '../lib/coach.js';
import { PHASES, PHASE_NAME, COHORTS, COHORT_NAME, meanOf, levelFromMean, summarize, summaryRows, researchRows, chiText, r2, reportText, wText, uText, BETWEEN, engagement, rhoText } from '../lib/research.js';
import { effName, pText, rhoName } from '../lib/stats.js';
import { chartPanels, chartLegend, chartSvg, downloadPng } from '../lib/rxchart.js';
import { downloadXlsx } from '../lib/xlsx.js';
import { parseNames, freeAvatars } from '../lib/roster.js';
import { selectAll } from '../lib/paged.js';
import { normPilot, validatePilot, pilotStatus, fidelity, suggestPilot, normContact, PILOT_PHASES } from '../lib/pilot.js';
import { initLearn, aLearn, LACT, learnLeave } from './learn.js';
import { aGuide, guidePrintHtml } from './guide.js';
import { installErrorLog } from '../lib/errlog.js';
installErrorLog('panel');

const root = document.getElementById('root');
const MODE = document.body.dataset.mode === 'admin' ? 'admin' : 'teacher';
const HOME_TAB = MODE === 'admin' ? 'foydalanuvchilar' : 'stat';
const S = {
  user: null, prof: null, stations: [], groups: [], students: [], results: [], parents: [], users: [], set: {}, act: [], chats: [], asm: [], rxNames: false, rxQuick: null, rxEdit: {}, pilot: normPilot(null), contact: normContact(null), pilotEdit: false,
  tab: 'stat', gf: '', ai: { g: '', gKey: null, gBusy: false }, loadedAt: 0
};
let E = null, GEN = [];
const isAdmin = () => S.prof?.role === 'admin';

/* ---------- maʼlumotlar ---------- */
async function load() {
  const q = [
    loadStations({ all: isAdmin() }),
    sb.from('groups').select('id, name, join_code, teacher_id, cohort, created_at, profiles(full_name)').order('name'),
    sb.from('students').select('id, group_id, name, avatar, has_pin, assess, note, assessed_at, created_at').order('name'),
    selectAll(o => sb.from('results').select('*', o).order('student_id').order('station_id')),
    sb.from('student_parents').select('student_id, parent_id, profiles(full_name)')
  ];
  // murabbiy maʼlumotlari (agentlar migratsiyasi qoʻllanmagan boʻlsa — boʻsh)
  const extra = Promise.all([
    selectAll(o => sb.from('activity').select('student_id, station_id, task_idx, task_type, score, ms, at', o).order('id')),
    sb.from('chat_log').select('student_id, hero, kid_text, hero_text, at').order('at', { ascending: false }).limit(300),
    selectAll(o => sb.from('assessments').select('student_id, phase, scores, note, at', o).order('student_id').order('phase')),
    sb.from('settings').select('pilot').eq('id', 1).maybeSingle(),
    sb.from('research_contact').select('researcher, phone').eq('id', 1).maybeSingle()
  ]);
  if (isAdmin()) q.push(loadSettings(), sb.rpc('admin_list_users'));
  const [[st, g, s, r, sp, set, users], [act, chats, asm, pil, rc]] = await Promise.all([Promise.all(q), extra]);
  for (const x of [g, s, r, sp, users]) if (x?.error) throw x.error;
  S.stations = st; S.groups = g.data || []; S.students = s.data || []; S.results = (r.data || []).map(mapResult);
  S.parents = sp.data || [];
  S.act = (act.data || []).reverse().map(a => ({ student: a.student_id, station: a.station_id, i: a.task_idx, type: a.task_type, score: Number(a.score), ms: a.ms, at: Date.parse(a.at) }));
  S.chats = chats.data || [];
  S.asm = asm.data || [];
  if (!pil?.error) S.pilot = normPilot(pil?.data?.pilot);
  if (!rc?.error) S.contact = normContact(rc?.data);
  if (isAdmin()) { S.set = set || {}; S.users = users.data || []; }
  S.loadedAt = Date.now();
}
async function reload() { try { await load(); } catch (e) { toast(errText(e)); } render(); }

// Statistika, murabbiy va tadqiqot faqat asosiy xarita bekatlarini hisoblaydi (qoʻshimcha sayohatlar alohida)
const active = () => S.stations.filter(s => s.active !== false && mapOf(s) === 'asosiy').sort((a, b) => (a.ord || 0) - (b.ord || 0));
const allSt = () => S.stations.slice().sort((a, b) => (a.ord || 0) - (b.ord || 0));
const nextOrd = m => S.stations.filter(s => mapOf(s) === m).reduce((a, s) => Math.max(a, s.ord || 0), 0) + 1;
const gname = id => S.groups.find(g => g.id === id)?.name || '—';
const gfil = () => (S.groups.some(g => g.id === S.gf) ? S.gf : '');
const kids = () => { const f = gfil(); return S.students.filter(s => !f || s.group_id === f); };
const resOf = (sid, st) => S.results.find(r => r.student === sid && r.station === st);
const resFor = list => { const ids = new Set(list.map(s => s.id)), L = new Set(active().map(s => s.id)); return S.results.filter(r => ids.has(r.student) && L.has(r.station)); };
const best = r => r.best ?? r.score;
function avgOf(sid) { const L = active(); return L.length ? Math.round(L.reduce((a, s) => { const r = resOf(sid, s.id); return a + (r ? best(r) : 0); }, 0) / L.length) : 0; }
function levelOf(a) { const v = Object.values(a || {}).map(Number).filter(Boolean); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : 0; }

/* ---------- qobiq ---------- */
const TABS = () => {
  const work = [['stat', 'Statistika'], ['nazorat', 'Nazorat'], ['murabbiy', 'Murabbiy'], ['guruhlar', 'Guruhlar va bolalar'], ['baho', 'Baholash'], ['tadqiqot', 'Tadqiqot'], ['organish', 'Oʻrganish']];
  const adm = isAdmin() ? [['foydalanuvchilar', 'Foydalanuvchilar'], ['bekatlar', 'Bekatlar'], ['sozlamalar', 'Sozlamalar']] : [];
  // administrator sahifasida boshqaruv boʻlimlari birinchi turadi
  return [...(MODE === 'admin' ? [...adm, ...work] : [...work, ...adm]), ['qollanma', 'Qoʻllanma'], ['profil', 'Profil']];
};
function render() {
  const T = TABS(), tabs = Object.fromEntries(T);
  if (!tabs[S.tab]) S.tab = HOME_TAB;
  const pend = S.users.filter(u => u.status === 'pending').length;
  const body = E ? vEditor() : { stat: aStat, nazorat: aMonitor, murabbiy: aCoach, guruhlar: aGroups, baho: aJournal, tadqiqot: aResearch, organish: aLearn, qollanma: () => aGuide(isAdmin()), foydalanuvchilar: aUsers, bekatlar: aStations, sozlamalar: aSettings, profil: aProfile }[S.tab]();
  root.innerHTML = `<div class="adm-shell"><aside class="side"><div class="slogo">${LOGO.replace('<svg ', '<svg width="40" height="40" ')}<span>${isAdmin() ? 'Administrator' : 'Pedagog paneli'}<small>${esc(S.prof.full_name)}</small></span></div>
  <nav aria-label="Panel boʻlimlari">${T.map(([k, n]) => `<a href="#${k}" ${k === S.tab ? 'aria-current="page"' : ''}>${n}${k === 'foydalanuvchilar' && pend ? ` <span class="badge">${pend}</span>` : ''}</a>`).join('')}</nav>
  <a class="back" href="${page('')}">← Oʻyinga oʻtish</a></aside>
  <main class="amain" id="main"><div class="row" style="justify-content:space-between;margin-bottom:18px"><h1>${E ? (E._new ? 'Yangi bekat' : 'Bekatni tahrirlash') : tabs[S.tab]}</h1>${E ? '' : '<button class="btn ghost sm" data-act="reload" aria-label="Maʼlumotlarni yangilash">↻ Yangilash</button>'}</div>${body}</main></div>`;
  // telefonda menyu yonga suriladi: joriy boʻlim koʻrinib tursin (sahifa oʻzi surilmaydi)
  const nav = root.querySelector('.side nav'), cur = nav?.querySelector('a[aria-current]');
  if (nav && cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2;
}

/* ---------- diagrammalar ---------- */
function hbars(rows, max = 100, unit = '%') {
  return rows.length ? `<div class="hb">${rows.map(r => `<div class="hbr" title="${esc(r.l)}: ${r.v}${unit}${r.sub ? ' · ' + esc(r.sub) : ''}"><span class="hbl">${esc(r.l)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><span class="hbt"><i style="width:${max ? Math.min(100, r.v / max * 100) : 0}%"></i></span><b class="hbv">${r.v}${unit}</b></div>`).join('')}</div>` : '<p class="mut">Hali maʼlumot yoʻq.</p>';
}
const gsel = () => `<label class="f" style="max-width:320px;margin-bottom:16px">Guruh<select id="gf"><option value="">Barcha guruhlar</option>${S.groups.map(g => `<option value="${esc(g.id)}" ${g.id === gfil() ? 'selected' : ''}>${esc(g.name)}${isAdmin() && g.profiles ? ` — ${esc(g.profiles.full_name)}` : ''}</option>`).join('')}</select></label>`;

/* ---------- statistika ---------- */
// Qoʻshimcha sayohatlar: tadqiqot koʻrsatkichlariga kirmaydi, alohida koʻrsatiladi
function tripsStat(K) {
  const ids = new Set(K.map(s => s.id));
  const rows = MAPS.filter(m => m.id !== 'asosiy').map(m => {
    const L = S.stations.filter(s => s.active !== false && mapOf(s) === m.id); if (!L.length) return null;
    const sid = new Set(L.map(s => s.id)), RS = S.results.filter(r => ids.has(r.student) && sid.has(r.station));
    const pl = new Set(RS.map(r => r.student)), full = [...pl].filter(k => L.every(s => RS.some(r => r.student === k && r.station === s.id))).length;
    return { l: m.n, v: RS.length ? Math.round(RS.reduce((a, r) => a + best(r), 0) / RS.length) : 0, sub: `${pl.size} bola oʻynagan · ${full} tugatgan · ${L.length} bekat` };
  }).filter(Boolean);
  return rows.length ? `<div class="card" style="margin-top:16px"><h3>Qoʻshimcha sayohatlar</h3><p class="mut small">Har sayohatdagi eng yaxshi natijalarning oʻrtachasi. Bu natijalar tadqiqot koʻrsatkichlariga (asosiy xarita) kirmaydi.</p>${hbars(rows)}</div>` : '';
}
function aStat() {
  const L = active(), K = kids(), RS = resFor(K), played = K.filter(s => RS.some(r => r.student === s.id)), full = K.filter(s => L.every(x => resOf(s.id, x.id))).length;
  const tries = RS.reduce((a, r) => a + (r.tries || 1), 0), avg = played.length ? Math.round(played.reduce((a, s) => a + avgOf(s.id), 0) / played.length) : 0;
  const perSt = L.map(s => { const rr = RS.filter(r => r.station === s.id); return { l: s.title, v: rr.length ? Math.round(rr.reduce((a, r) => a + best(r), 0) / rr.length) : 0, sub: `${rr.length} bola oʻtgan` }; });
  const tk = [];
  L.forEach(s => (s.tasks || []).forEach((t, i) => { const v = RS.filter(r => r.station === s.id && r.ts.length > i).map(r => +r.ts[i] || 0); if (v.length) tk.push({ l: t.q || 'Topshiriq ' + (i + 1), sub: `${s.title} · ${v.length} javob`, v: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) }); }));
  tk.sort((a, b) => a.v - b.v);
  const st = [3, 2, 1].map(k => ({ l: k + ' yulduz', v: RS.filter(r => starsOf(best(r)) === k).length }));
  const days = [], now = new Date(); now.setHours(0, 0, 0, 0);
  for (let i = 13; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); days.push({ d, n: 0 }); }
  RS.forEach(r => (r.hist.length ? r.hist : [{ at: r.at }]).forEach(h => { const d = new Date(h.at); d.setHours(0, 0, 0, 0); const x = days.find(y => y.d.getTime() === d.getTime()); if (x) x.n++; }));
  const dm = Math.max(1, ...days.map(x => x.n));
  const G = S.groups.map(g => { const k = S.students.filter(s => s.group_id === g.id), pl = k.filter(s => L.some(x => resOf(s.id, x.id))); return { g: g.name, n: k.length, pl: pl.length, avg: pl.length ? Math.round(pl.reduce((a, s) => a + avgOf(s.id), 0) / pl.length) : 0, full: k.filter(s => L.every(x => resOf(s.id, x.id))).length }; });
  const asd = K.filter(s => levelOf(s.assess));
  const A = S.ai, key = gfil();
  const aiCard = aiEnabled ? `<div class="card" style="margin-bottom:16px;display:grid;gap:10px"><div class="row" style="justify-content:space-between"><h3>AI xulosasi</h3><button class="btn ai-b sm" data-act="aiGroup" ${A.gBusy ? 'disabled' : ''}>✨ ${key ? 'Guruh' : 'Barcha guruhlar'} boʻyicha xulosa</button></div><div class="aibox" id="aiG" ${A.g && A.gKey === key ? '' : 'hidden'}>${esc(A.g)}</div><p class="mut small" style="margin:0">AI ga faqat umumlashtirilgan raqamlar yuboriladi, bolalarning ismlari emas.</p></div>` : '';
  return gsel() + aiCard + `<div class="kpis"><div class="kpi"><b>${K.length}</b>bola roʻyxatda</div><div class="kpi"><b>${played.length}</b>oʻynagan</div><div class="kpi"><b>${full}</b>barcha bekatni tugatgan</div><div class="kpi"><b>${tries}</b>jami urinish</div><div class="kpi"><b>${avg}%</b>oʻrtacha natija</div><div class="kpi"><b>${asd.length}</b>pedagog baholagan</div></div>
  <div class="panels"><div class="card"><h3>Bekatlar boʻyicha oʻrtacha natija</h3><p class="mut small">Har bekatdagi eng yaxshi natijalarning oʻrtachasi</p>${hbars(perSt)}</div>
  <div class="card"><h3>Eng qiyin topshiriqlar</h3><p class="mut small">Toʻgʻri bajarilish ulushi eng past boʻlgan 6 ta topshiriq</p>${hbars(tk.slice(0, 6))}</div>
  <div class="card"><h3>Faollik: soʻnggi 14 kun</h3><p class="mut small">Kunlik bekat oʻtishlar soni</p><div class="cols">${days.map(x => `<div title="${p2(x.d.getDate())}.${p2(x.d.getMonth() + 1)}: ${x.n} ta"><em>${x.n || ''}</em><i style="height:${x.n / dm * 100}%"></i></div>`).join('')}</div><div class="cl">${days.map((x, i) => `<span>${i % 2 ? '' : p2(x.d.getDate())}</span>`).join('')}</div></div>
  <div class="card"><h3>Yulduzlar taqsimoti</h3><p class="mut small">90%+ — 3, 60%+ — 2, qolgani — 1 yulduz</p>${hbars(st, Math.max(1, ...st.map(x => x.v)), ' ta')}</div></div>
  <div class="card" style="margin-top:16px"><h3>Guruhlar kesimida</h3><div class="scroll"><table class="stack"><thead><tr><th>Guruh</th><th>Bolalar</th><th>Oʻynagan</th><th>Tugatgan</th><th>Oʻrtacha natija</th></tr></thead><tbody>${G.map(x => `<tr><td><b>${esc(x.g)}</b></td><td class="n">${x.n}</td><td class="n">${x.pl}</td><td class="n">${x.full}</td><td class="n">${x.avg}%</td></tr>`).join('') || '<tr><td colspan="5" class="mut">Guruhlar yoʻq</td></tr>'}</tbody></table></div></div>
  ${tripsStat(K)}
  <div class="card" style="margin-top:16px"><h3>Etnomadaniy rivojlanish mezonlari (pedagog bahosi)</h3><div class="scroll"><table class="stack"><thead><tr><th>Mezon</th><th>Boshlangʻich</th><th>Oʻrta</th><th>Yuqori</th><th>Yuqori ulushi</th></tr></thead><tbody>${CRIT.map(([k, n]) => { const c = [1, 2, 3].map(v => asd.filter(s => +s.assess?.[k] === v).length), t = c[0] + c[1] + c[2]; return `<tr><td>${n}</td><td class="n">${c[0]}</td><td class="n">${c[1]}</td><td class="n">${c[2]}</td><td class="n">${t ? Math.round(c[2] / t * 100) + '%' : '—'}</td></tr>`; }).join('')}</tbody></table></div><p class="mut small">Baholash «Baholash» boʻlimida qoʻyiladi. Bu jadval tadqiqotning aniqlovchi va nazorat bosqichlari natijalarini solishtirish uchun qulay.</p></div>`;
}

function aMonitor() {
  const L = active(), K = kids(), RS = resFor(K), nm = id => S.students.find(s => s.id === id)?.name || '—', tt = id => L.find(s => s.id === id)?.title || '—';
  const feed = [];
  RS.forEach(r => (r.hist.length ? r.hist : [{ at: r.at, score: r.score }]).forEach(h => feed.push({ at: h.at, score: h.score, s: r.student, st: r.station })));
  feed.sort((a, b) => b.at - a.at);
  const last = id => Math.max(0, ...RS.filter(r => r.student === id).map(r => r.at || 0));
  const rows = K.map(s => ({ s, n: L.filter(x => resOf(s.id, x.id)).length, t: last(s.id) })).sort((a, b) => b.t - a.t);
  return gsel() + `<div class="panels"><div class="card"><h3>Soʻnggi faollik</h3><div class="feed">${feed.slice(0, 30).map(f => `<div class="fi"><span class="mut small">${fdShort(f.at)}</span><span><b>${esc(nm(f.s))}</b> — «${esc(tt(f.st))}»</span><span class="fs">${[1, 2, 3].map(k => STAR(k <= starsOf(f.score))).join('')}<b>${f.score}%</b></span></div>`).join('') || '<p class="mut">Hali hech kim oʻynamagan.</p>'}</div></div>
  <div class="card"><h3>Bolalar jarayoni</h3><p class="mut small">Nechta bekat oʻtilgani va oxirgi faollik</p><div class="hb">${rows.map(x => `<div class="hbr"><span class="hbl">${esc(x.s.name)}<small>${x.t ? fdShort(x.t) : 'hali boshlamagan'}</small></span><span class="hbt"><i style="width:${L.length ? x.n / L.length * 100 : 0}%"></i></span><b class="hbv">${x.n}/${L.length}</b></div>`).join('') || '<p class="mut">Bolalar roʻyxati boʻsh.</p>'}</div></div></div>`;
}

/* ---------- murabbiy agenti: oʻqish jarayoni nazorati ---------- */
const coachOf = sid => coachSummary({ stations: active(), results: S.results.filter(r => r.student === sid), activity: S.act.filter(a => a.student === sid) });
const LVL_CLS = { warn: 'l1', info: 'l2', good: 'l3' };
const skillCell = v => (v == null ? '<span class="mut small">—</span>' : `<span class="lvl l${autoLevel(v)}">${v}%</span>`);
function weekly(list) {
  // Mezonlar boʻyicha haftalik oʻrtacha (oxirgi 8 hafta) — tadqiqot dinamikasi uchun
  const ids = new Set(list.map(s => s.id)), byId = Object.fromEntries(S.stations.map(s => [s.id, s]));
  const W = 7 * 86400000, now = Date.now(), weeks = Array.from({ length: 8 }, (_, i) => now - (8 - i) * W);
  const cell = {};
  S.act.forEach(a => {
    if (!ids.has(a.student)) return;
    const w = Math.floor((a.at - (now - 8 * W)) / W); if (w < 0 || w > 7) return;
    const c = taskCrit(byId[a.station]?.tasks?.[a.i] || { type: a.type });
    (cell[c + w] ??= []).push(a.score);
  });
  const v = (c, w) => { const x = cell[c + w]; return x ? Math.round(x.reduce((p, q) => p + q, 0) / x.length * 100) : null; };
  return `<div class="scroll"><table class="stack"><thead><tr><th>Mezon</th>${weeks.map(t => { const d = new Date(t); return `<th>${p2(d.getDate())}.${p2(d.getMonth() + 1)}</th>`; }).join('')}</tr></thead><tbody>${CRIT.map(([k, n]) => `<tr><td>${esc(n)}</td>${weeks.map((_, w) => `<td class="n">${v(k, w) ?? '—'}${v(k, w) != null ? '%' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function aCoach() {
  const K = kids(), rows = K.map(s => ({ s, c: coachOf(s.id) })).map(x => ({ ...x, al: alertsFor(x.c) }));
  rows.sort((a, b) => b.al.filter(x => x.level === 'warn').length - a.al.filter(x => x.level === 'warn').length || (b.c.lastAt || 0) - (a.c.lastAt || 0));
  const warn = rows.filter(x => x.al.some(a => a.level === 'warn'));
  const ids = new Set(K.map(s => s.id)), nm = id => S.students.find(s => s.id === id)?.name || '—';
  const chats = S.chats.filter(c => ids.has(c.student_id)).slice(0, 40);
  const mins = Math.round(rows.reduce((a, x) => a + x.c.timeMs, 0) / 60000);
  return gsel() + `<p class="mut">Murabbiy agenti har bir bolaning faolligini, koʻnikmalarini va motivatsiyasini kuzatadi. Ogohlantirishlar avtomatik hisoblanadi; AI hisobot ixtiyoriy.</p>
  <div class="kpis"><div class="kpi"><b>${warn.length}</b>eʼtibor talab qiladi</div><div class="kpi"><b>${rows.filter(x => x.c.streak >= 2).length}</b>muntazam oʻynayapti</div><div class="kpi"><b>${rows.filter(x => x.c.today > 0).length}</b>bugun faol</div><div class="kpi"><b>${mins}</b>daqiqa jami oʻyin vaqti</div></div>
  <div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between"><h3>Bolalar jarayoni</h3><button class="btn ghost sm" data-act="actCsv">Urinishlar jurnali (CSV)</button></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Bola</th><th>Holat</th><th>Seriya</th><th>Bekat</th>${CRIT.map(([k], i) => `<th title="${esc(CRIT[i][1])}">M${i + 1}</th>`).join('')}<th>Nishonlar</th><th></th></tr></thead><tbody>
  ${rows.map(({ s, c, al }) => `<tr><td><b>${esc(s.name)}</b><div class="mut small">${c.lastAt ? 'oxirgi: ' + fdShort(c.lastAt) : 'hali oʻynamagan'}</div></td>
  <td>${al.map(a => `<span class="lvl ${LVL_CLS[a.level]}" style="margin:2px">${esc(a.text)}</span>`).join('') || '<span class="mut small">meʼyorda</span>'}</td>
  <td class="n">${c.streak} kun</td><td class="n">${c.done}/${c.total}</td>${CRIT.map(([k]) => `<td class="n">${skillCell(c.skills[k].v)}</td>`).join('')}
  <td class="n" title="${esc(c.badges.map(b => BADGE[b]?.n).join(', '))}">${c.badges.length}</td>
  <td>${aiEnabled ? `<button class="btn ai-b sm" data-act="aiReport" data-id="${esc(s.id)}">✨ Hisobot</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="${CRIT.length + 6}" class="mut">Bolalar roʻyxati boʻsh.</td></tr>`}
  </tbody></table></div><p class="mut small">M1–M5 — etnomadaniy mezonlar (${CRIT.map(([, n], i) => `M${i + 1}: ${n.toLowerCase()}`).join('; ')}). Foiz — oʻyindagi topshiriqlar natijasi; rang — tavsiya etilgan daraja.</p></div>
  <div class="card" style="margin-top:16px"><h3>Mezonlar dinamikasi: oxirgi 8 hafta</h3><p class="mut small">Har hafta bajarilgan topshiriqlarning oʻrtacha toʻgʻriligi. Tadqiqotning aniqlovchi va nazorat bosqichlarini solishtirish uchun.</p>${weekly(K)}</div>
  <div class="card" style="margin-top:16px"><h3>Ertak qahramoni bilan suhbatlar</h3><p class="mut small">Gapiradigan agent bilan soʻnggi suhbatlar (60 kun saqlanadi).</p><div class="feed">${chats.map(c => `<div class="fi chatrow"><span class="mut small">${fdShort(c.at)}</span><span><b>${esc(nm(c.student_id))}:</b> ${esc(c.kid_text)}<br><span class="mut">${esc(HER[c.hero]?.n || c.hero)}:</span> ${esc(c.hero_text)}</span></div>`).join('') || '<p class="mut">Hali suhbat yoʻq.</p>'}</div></div>`;
}

/* ---------- guruhlar va bolalar ---------- */
function aGroups() {
  const L = active();
  const groupCard = g => {
    const list = S.students.filter(s => s.group_id === g.id);
    return `<section class="card gcard"><div class="row" style="justify-content:space-between"><div><h2>${esc(g.name)}</h2>${isAdmin() && g.profiles ? `<p class="mut small">Pedagog: ${esc(g.profiles.full_name)}</p>` : ''}</div>
    <div class="jcode"><span class="mut small">Guruh kodi</span><b>${esc(g.join_code)}</b><button class="btn ghost sm" data-act="copy" data-t="${esc(g.join_code)}">Nusxa</button><button class="btn ghost sm" data-act="regen" data-id="${esc(g.id)}">Yangi kod</button></div></div>
    <div class="sl" style="margin-top:12px">${list.map(s => {
      const n = L.filter(x => resOf(s.id, x.id)).length, par = S.parents.filter(p => p.student_id === s.id).length;
      return `<div class="si"><span class="dot" style="--c:var(--empty)">${icon(s.avatar, '')}</span><div class="grow"><b>${esc(s.name)}</b><div class="mut small">${n} / ${L.length} bekat · ${s.has_pin ? 'rasmli parol bor' : 'parolsiz'} · ota-ona: ${par}</div></div>
      <button class="btn ghost sm" data-act="pinSet" data-id="${esc(s.id)}">Parol</button><button class="btn ghost sm" data-act="parentCode" data-id="${esc(s.id)}">Ota-ona kodi</button><button class="btn ghost sm" data-act="playAs" data-id="${esc(s.id)}">Oʻyinga kiritish</button><button class="btn ghost sm" data-act="stuEdit" data-id="${esc(s.id)}">Tahrirlash</button><button class="btn pom sm" data-act="stuDel" data-id="${esc(s.id)}" aria-label="${esc(s.name)} ni oʻchirish">Oʻchirish</button></div>`;
    }).join('') || '<p class="mut">Hali bola qoʻshilmagan.</p>'}</div>
    <form class="row addkid" data-g="${esc(g.id)}" style="margin-top:12px"><input type="text" name="n" required maxlength="80" placeholder="Bolaning ismi" aria-label="Bolaning ismi" style="max-width:320px"><button class="btn tq sm">+ Bola qoʻshish</button><button class="btn ghost sm" type="button" data-act="kidsBulk" data-id="${esc(g.id)}">Roʻyxat bilan qoʻshish</button>${list.length ? `<button class="btn ghost sm" type="button" data-act="sheet" data-id="${esc(g.id)}">Chop etish varagʻi</button>` : ''}
    <span style="margin-left:auto" class="row"><button class="btn ghost sm" type="button" data-act="gRename" data-id="${esc(g.id)}">Nomini oʻzgartirish</button><button class="btn pom sm" type="button" data-act="gDel" data-id="${esc(g.id)}">Guruhni oʻchirish</button></span></form></section>`;
  };
  return `<form class="card row" id="gNew" style="margin-bottom:16px"><label class="f" style="flex:1 1 260px">Yangi guruh nomi<input type="text" name="n" required maxlength="80" placeholder="masalan: Tayyorlov guruhi «Lola»"></label><button class="btn tq" style="align-self:end">Guruh ochish</button></form>
  <p class="mut small">Bolalar oʻyinga <b>guruh kodi</b> bilan kiradi: kodni terib, oʻz rasmini tanlaydi. Xohlasangiz, har bir bolaga 4 ta rasmdan iborat parol qoʻying. <b>Ota-ona kodi</b> esa ota-onaga farzandining natijalarini koʻrish uchun beriladi.</p>
  <p class="mut small">Butun guruhni bir yoʻla kiritish uchun <b>«Roʻyxat bilan qoʻshish»</b>ni bosing (har qatorga bitta ism, Excel yoki Word’dan nusxalash mumkin). <b>«Chop etish varagʻi»</b> har bir bola uchun rasmi, guruh kodi va ota-ona kodi yozilgan kartochkalarni chiqaradi.</p>
  <div style="display:grid;gap:16px;margin-top:12px">${S.groups.map(groupCard).join('') || '<p class="mut">Hali guruh yoʻq. Yuqorida birinchi guruhni oching.</p>'}</div>`;
}
function pinModal(s, pin = '') {
  modal(`<h2>${esc(s.name)}: rasmli parol</h2><p class="mut">4 ta rasmni ketma-ket bosing. Bola kirishda xuddi shu tartibda bosadi.</p>
  <div class="pindots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
  <div class="pinpad">${PIN_ICONS.map((ic, i) => `<button data-act="pinTap" data-id="${esc(s.id)}" data-p="${esc(pin)}" data-d="${i}" aria-label="${esc(SND[ic] || ic)}" ${pin.length >= 4 ? 'disabled' : ''}>${icon(ic, '')}</button>`).join('')}</div>
  ${pin.length ? `<p class="mut small">Tanlangan: ${pin.split('').map(d => esc(SND[PIN_ICONS[d]] || PIN_ICONS[d])).join(' → ')}</p>` : ''}
  <div class="row"><button class="btn tq" data-act="pinSave" data-id="${esc(s.id)}" data-p="${esc(pin)}" ${pin.length === 4 ? '' : 'disabled'}>Saqlash</button>${pin ? `<button class="btn ghost" data-act="pinTap" data-id="${esc(s.id)}" data-p="" data-d="">Qaytadan</button>` : ''}${s.has_pin ? `<button class="btn pom" data-act="pinClear" data-id="${esc(s.id)}">Parolni olib tashlash</button>` : ''}<button class="btn ghost" data-act="close">Yopish</button></div>
  <p class="mut small">Parolni yozib qoʻying: u bazada shifrlangan holda saqlanadi va keyin koʻrsatilmaydi. Unutilsa, yangisini qoʻyasiz.</p>`);
}
function stuEditModal(s) {
  modal(`<h2>Bolani tahrirlash</h2><form id="stuF" data-id="${esc(s.id)}" class="aform"><label class="f">Ismi<input type="text" name="n" required maxlength="80" value="${esc(s.name)}"></label>
  <label class="f">Guruh<select name="g">${S.groups.map(g => `<option value="${esc(g.id)}" ${g.id === s.group_id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
  <fieldset class="avpick"><legend>Rasm (bola oʻzini shu rasm orqali topadi; xira rasmlar guruhda band)</legend>${AVATARS.map(a => { const busy = a !== s.avatar && S.students.some(x => x.group_id === s.group_id && x.avatar === a); return `<label title="${esc(AV_NAME[a])}" class="${busy ? 'busy' : ''}"><input type="radio" name="a" value="${a}" aria-label="${esc(AV_NAME[a] + (busy ? ' (band)' : ''))}" ${a === s.avatar ? 'checked' : ''}>${icon(a, '')}</label>`; }).join('')}</fieldset>
  <div class="row"><button class="btn tq">Saqlash</button><button class="btn ghost" type="button" data-act="close">Bekor qilish</button></div></form>`);
}

// Guruhdagi eng kam ishlatilgan rasmlar: 26 tagacha bolada rasm takrorlanmaydi
const groupAvatars = (gid, n) => freeAvatars(S.students.filter(s => s.group_id === gid).map(s => s.avatar), n);

// Chop etiladigan sahifa: panel yashiriladi, faqat #sheet koʻrinadi
function openSheet(hint, html) {
  let el = document.getElementById('sheet');
  if (!el) { el = document.createElement('div'); el.id = 'sheet'; document.body.append(el); }
  el.innerHTML = `<div class="sheet-bar"><button class="btn tq" data-act="sheetPrint">Chop etish</button><button class="btn ghost" data-act="sheetClose">← Panelga qaytish</button><span class="mut small">${hint}</span></div>${html}`;
  document.body.classList.add('sheet-on');
  scrollTo(0, 0);
}

// Diagnostika bayonnomasi: boʻsh blank (kuzatishda qoʻlda toʻldiriladi) yoki saqlangan baholar bilan
const LV_DESC = { 3: 'topshiriqni mustaqil va toʻgʻri bajaradi', 2: 'qisman toʻgʻri yoki kattalar yordamida bajaradi', 1: 'bajara olmaydi yoki javobi tasodifiy' };
const rubTitle = (k, n) => [n, ...[3, 2, 1].map(v => `${v} — ${CRIT_DESC[k]?.[v] || LV_DESC[v]}`)].join('\n');
function showProtocol(phase, fill) {
  const K = kids(), gs = S.groups.filter(g => K.some(s => s.group_id === g.id));
  const sec = (g, i) => {
    const list = K.filter(s => s.group_id === g.id);
    const rows = list.map((s, n) => {
      const sc = fill ? asmOf(s.id, phase)?.scores || {} : {}, note = fill ? asmOf(s.id, phase)?.note || '' : '', m = meanOf(sc), lv = levelFromMean(m);
      return `<tr><td class="n">${n + 1}</td><td>${esc(s.name)}</td>${CRIT.map(([k]) => `<td class="c">${sc[k] || ''}</td>`).join('')}<td class="c">${m == null ? '' : num(m)}</td><td>${lv ? LV[lv] : ''}</td><td class="pn">${esc(note)}</td></tr>`;
    }).join('');
    return `<section class="pr-sec"${i ? ' style="break-before:page"' : ''}><h1>Diagnostika bayonnomasi: ${esc(PHASE_NAME[phase].toLowerCase())}</h1>
    <p>Guruh: <b>${esc(g.name)}</b>${g.cohort ? ` (${esc(COHORT_NAME[g.cohort].toLowerCase())})` : ''} · Bolalar: ${list.length} · Sana: ____________ · Pedagog: ______________________</p>
    <table class="pr"><thead><tr><th>№</th><th>Bolaning ismi</th>${CRIT.map((_, j) => `<th>M${j + 1}</th>`).join('')}<th>Oʻrtacha</th><th>Daraja</th><th>Izoh</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="pr-legend"><p><b>Ball:</b> ${[3, 2, 1].map(v => `${v} — ${LV[v].toLowerCase()} (${LV_DESC[v]})`).join('; ')}.</p>
    <p><b>Umumiy daraja</b> (mezonlar oʻrtachasi): 1,00–1,66 — boshlangʻich; 1,67–2,33 — oʻrta; 2,34–3,00 — yuqori.</p></div></section>`;
  };
  const rubric = `<section class="pr-sec" style="break-before:page"><h1>Baholash mezonlari va shkalasi</h1>
  <p class="small">Har bir mezon kuzatish yoki qisqa oʻyin-topshiriq orqali baholanadi. Bola charchagan yoki xohlamasa, baholash boshqa kunga qoldiriladi.</p>
  <table class="pr pr-rub"><thead><tr><th>Mezon</th><th>Qanday tekshiriladi</th>${[3, 2, 1].map(v => `<th>${v} — ${esc(LV[v].toLowerCase())}</th>`).join('')}</tr></thead>
  <tbody>${CRIT.map(([k, n], j) => `<tr><td><b>M${j + 1}.</b> ${esc(n)}</td><td>${esc(CRIT_HOW[k] || '')}</td>${[3, 2, 1].map(v => `<td>${esc(CRIT_DESC[k]?.[v] || LV_DESC[v])}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
  openSheet(fill ? 'Saqlangan baholar bilan bayonnoma (dissertatsiya ilovasi uchun).' : 'Boʻsh blank: kuzatish paytida qoʻlda toʻldiring, keyin «Tez baholash» jadvaliga kiriting.', (gs.map(sec).join('') || '<p>Bolalar yoʻq.</p>') + rubric);
}

// Guruh uchun chop etiladigan kartochkalar: bola rasmi, guruh kodi, ota-ona kodi
function showSheet(g, kids) {
  const game = location.origin + page(''), par = location.origin + page('ota-ona.html');
  openSheet('Chop etib, kesing va har bir ota-onaga oʻz farzandining kartochkasini bering. Ota-ona kodi maxfiy: boshqalarga koʻrsatilmasin.', `<section class="sh-head"><h1>${esc(g.name)}</h1><p>Oʻyin manzili: <b>${esc(game)}</b> · Guruh kodi: <b class="sh-code">${esc(g.join_code)}</b> · Bolalar: ${kids.length}</p>
  <p class="small">Bola oʻyinda <b>«Oʻyinchi»</b> tugmasini bosadi, guruh kodini teradi va roʻyxatdan oʻz rasmini tanlaydi (rasmli parol qoʻyilgan boʻlsa, uni ham bosadi).</p></section>
  <div class="sh-grid">${kids.map(s => `<article class="sh-card"><div class="sh-av">${icon(s.avatar, '')}<span>${esc(AV_NAME[s.avatar] || '')}</span></div><div class="grow"><h2>${esc(s.name)}</h2><p class="mut small">${esc(g.name)}</p>
  <p class="small"><b>Uyda oʻynash:</b> ${esc(game)} → «Oʻyinchi» → guruh kodi <b>${esc(g.join_code)}</b> → «${esc(AV_NAME[s.avatar] || '')}» rasmi.</p>
  <p class="small"><b>Natijalarni koʻrish:</b> ${esc(par)} sahifasida roʻyxatdan oʻting va «Farzandni ulash» maydoniga kodni kiriting:</p><p class="sh-pc">${esc(s.code)}</p></div></article>`).join('')}</div>`);
}

/* ---------- baholash jurnali ---------- */
function aJournal() {
  const L = active(), list = kids();
  const played = list.filter(s => L.some(x => resOf(s.id, x.id))), avg = played.length ? Math.round(played.reduce((a, s) => a + avgOf(s.id), 0) / played.length) : 0, full = list.filter(s => L.every(x => resOf(s.id, x.id))).length;
  return `<div class="row" style="justify-content:space-between;align-items:end">${gsel()}<button class="btn ghost sm" data-act="csv" style="margin-bottom:16px">Jadvalni yuklab olish (CSV)</button></div>
  <div class="kpis"><div class="kpi"><b>${list.length}</b>bola</div><div class="kpi"><b>${played.length}</b>oʻynagan</div><div class="kpi"><b>${full}</b>barcha bekatni tugatgan</div><div class="kpi"><b>${avg}%</b>oʻrtacha natija</div></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Bola</th>${L.map(s => `<th>${esc(s.title)}</th>`).join('')}<th>Oʻrtacha</th><th>Pedagog bahosi</th><th></th></tr></thead><tbody>
  ${list.map(s => { const lv = levelOf(s.assess); return `<tr><td><b>${esc(s.name)}</b><div class="mut small">${esc(gname(s.group_id))}</div></td>${L.map(x => { const r = resOf(s.id, x.id); return `<td class="n">${r ? `${best(r)}% <span class="mut small">(${r.tries || 1}×)</span>` : '—'}</td>`; }).join('')}<td class="n"><b>${avgOf(s.id)}%</b></td><td>${lv ? `<span class="lvl l${lv}">${LV[lv]}</span>` : '<span class="mut small">baholanmagan</span>'}</td><td><button class="btn sm" data-act="assess" data-id="${esc(s.id)}">Baholash</button></td></tr>`; }).join('') || `<tr><td colspan="${L.length + 4}" class="mut">Bolalar roʻyxati boʻsh. «Guruhlar va bolalar» boʻlimida qoʻshing.</td></tr>`}
  </tbody></table></div><p class="mut small">Foiz — bolaning har bir bekatdagi eng yaxshi natijasi, qavs ichida — urinishlar soni. Pedagog bahosi etnomadaniy rivojlanishning 5 mezoni boʻyicha qoʻyiladi va ota-onaga ham koʻrinadi.</p>`;
}
function assessModal(id) {
  const s = S.students.find(x => x.id === id); if (!s) return;
  const a = s.assess || {}, av = avgOf(id), sug = av >= 80 ? 3 : av >= 50 ? 2 : av > 0 ? 1 : 0;
  modal(`<h2>${esc(s.name)}</h2><p class="mut">Oʻyin natijasi: <b>${av}%</b>${sug ? ` — tavsiya etilgan daraja: <b>${LV[sug]}</b>` : ''}</p>
  ${CRIT.map(([k, n]) => { const sk = coachOf(id).skills[k]; return `<label class="f">${n}${sk.v != null ? ` <span class="mut small">(oʻyinda ${sk.v}% — tavsiya: ${LV[autoLevel(sk.v)]})</span>` : ''}<select data-c="${k}"><option value="">— tanlang —</option>${[1, 2, 3].map(v => `<option value="${v}" ${+a[k] === v ? 'selected' : ''} title="${esc(CRIT_DESC[k]?.[v] || '')}">${LV[v]}</option>`).join('')}</select></label>`; }).join('')}
  ${aiEnabled ? `<div class="ai"><div class="row"><button class="btn ai-b sm" data-act="aiKid" data-id="${esc(id)}">✨ AI tahlili</button><span class="mut small">AI ga natijalar va baholar yuboriladi, bolaning ismi emas.</span></div><div class="aibox" id="aiOut" hidden></div><div><button class="btn ghost sm" id="aiUse" data-act="aiUse" hidden>Izohga qoʻshish</button></div></div>` : ''}
  <label class="f">Izoh (ota-onaga ham koʻrinadi)<textarea id="anote" maxlength="4000">${esc(s.note || '')}</textarea></label>${s.assessed_at ? `<p class="mut small">Oxirgi baholash: ${fdt(s.assessed_at)}</p>` : ''}<div class="row"><button class="btn tq" data-act="assessSave" data-id="${esc(id)}">Saqlash</button><button class="btn ghost" data-act="close">Yopish</button></div>`);
}
const readAssess = () => { const a = {}; document.querySelectorAll('.modal select[data-c]').forEach(x => { if (x.value) a[x.dataset.c] = +x.value; }); return a; };

/* ---------- tadqiqot: tajriba/nazorat guruhlari, bosqichli diagnostika ---------- */
const num = x => (x == null ? '—' : String(r2(x)).replace('.', ','));
const pct = (c, p) => `${c} <span class="mut small">(${String(p).replace('.', ',')}%)</span>`;
const stk = d => `<div class="stk" title="Boshlangʻich ${d.p[0]}%, oʻrta ${d.p[1]}%, yuqori ${d.p[2]}%">${d.p.map((p, i) => `<i class="l${i + 1}" style="width:${p}%"></i>`).join('')}</div>`;
const asmOf = (sid, p) => S.asm.find(a => a.student_id === sid && a.phase === p);
// Bolaning oʻyindagi maʼlumotlari (tadqiqot jadvali va bogʻliqlik tahlili uchun)
function gameExtra(s) {
  const L = active(), c = coachOf(s.id), mine = S.act.filter(a => a.student === s.id);
  return {
    skills: Object.fromEntries(CRIT.map(([k]) => [k, c.skills[k].v ?? null])),
    done: L.filter(x => resOf(s.id, x.id)).length, total: L.length, avg: avgOf(s.id),
    minutes: Math.round(c.timeMs / 60000), days: new Set(mine.map(a => new Date(a.at).toDateString())).size
  };
}
function rxData() {
  const K = kids(), ids = new Set(K.map(s => s.id)), asm = S.asm.filter(a => ids.has(a.student_id));
  return { K, asm, sum: summarize({ students: K, groups: S.groups, assessments: asm }), eng: engagement({ students: K, groups: S.groups, assessments: asm, extra: gameExtra }) };
}
/* ---------- pilot rejasi: taqvim va tajriba sifati ---------- */
const dmy = s => (s ? s.split('-').reverse().join('.') : '—');
function pilotForm() {
  const fresh = !pilotStatus(S.pilot).set;
  const p = fresh ? { ...S.pilot, ...suggestPilot(), } : S.pilot, c = { ...S.contact, researcher: S.contact.researcher || (isAdmin() && S.prof?.full_name) || '' };
  const inp = (k, l) => `<label class="f">${l}<input type="date" name="${k}" value="${esc(p[k])}"></label>`;
  return `${fresh ? '<p class="note small">Sanalar taklif sifatida toʻldirildi: 8 hafta, birinchi dushanbagacha rozilik xatlarini yigʻishga kamida bir hafta. Kerak boʻlsa oʻzgartiring va «Saqlash»ni bosing.</p>' : ''}<form id="pilotF" class="aform pgrid">${inp('start', 'Pilot boshlanishi')}${inp('end', 'Pilot tugashi')}${PHASES.map(([k, n]) => inp(k, `${n}: diagnostika kuni`)).join('')}
  <label class="f">Tajriba guruhidagi bola haftasiga kamida necha kun oʻynashi kerak<input type="number" name="minWeekly" min="1" max="7" required value="${p.minWeekly}"></label>
  <label class="f">Tadqiqotchi (rozilik xatida)<input name="researcher" maxlength="80" autocomplete="name" value="${esc(c.researcher)}"></label>
  <label class="f">Tadqiqotchi telefoni<input name="phone" type="tel" maxlength="30" autocomplete="tel" placeholder="+998 __ ___ __ __" value="${esc(c.phone)}"></label>
  <div class="row" style="align-self:end"><button class="btn tq">Saqlash</button>${pilotStatus(p).set ? '<button class="btn ghost" type="button" data-act="pilotEdit">Bekor qilish</button>' : ''}</div></form>`;
}
const kidList = rows => rows.map(r => `${esc(r.name)} <span class="mut small">(${esc(gname(r.group))})</span>`).join(', ');
function pilotCard() {
  const p = S.pilot, st = pilotStatus(p);
  if (!st.set || S.pilotEdit) {
    return `<div class="card" style="margin-bottom:16px"><h3>Pilot rejasi</h3>${isAdmin()
      ? `<p class="mut small">Pilot sanalarini kiriting. Shunda panel joriy haftani, keyingi diagnostika kunini va tajriba qanday borayotganini koʻrsatadi. Sanalar barcha pedagoglarga koʻrinadi.</p>${pilotForm()}`
      : '<p class="mut">Pilot sanalarini administrator (tadqiqotchi) belgilaydi.</p>'}</div>`;
  }
  const K = kids();
  const head = st.state === 'before' ? `Pilot ${st.daysToStart} kundan soʻng boshlanadi (${dmy(p.start)})` : st.state === 'done' ? `Pilot yakunlangan (${dmy(p.start)} – ${dmy(p.end)})` : `${st.week}-hafta, jami ${st.weeks} hafta · tugashiga ${st.daysLeft} kun qoldi`;
  const ms = st.phases.map(x => {
    const n = K.filter(s => asmOf(s.id, x.phase)).length, all = K.length, full = all > 0 && n >= all;
    const [cls, txt] = full ? ['l3', 'oʻtkazildi'] : x.days > 0 ? ['', `${x.days} kundan soʻng`] : x.days === 0 ? ['l2', 'bugun'] : ['l1', `muddati ${-x.days} kun oldin oʻtgan`];
    return `<li><b>${PHASE_NAME[x.phase]}</b> — ${dmy(x.date)} · <span class="lvl ${cls}">${txt}</span> <span class="mut small">${n}/${all} bola baholangan</span></li>`;
  }).join('');
  let fid = '';
  const f = st.state === 'before' ? null : fidelity({ students: K, groups: S.groups, activity: S.act, pilot: p });
  if (f) {
    const C = f.ctrl.contaminated;
    fid = `<h4 style="margin-top:14px">Tajriba qanday borayapti</h4>
    ${f.exp.n ? `<div class="kpis"><div class="kpi"><b>${f.exp.onTrack}/${f.exp.n}</b>tajriba guruhida rejaga muvofiq (haftasiga ≥ ${f.minWeekly} kun)</div><div class="kpi"><b>${String(f.exp.avgPerWeek).replace('.', ',')}</b>kun/hafta — oʻrtacha oʻyin</div>${f.running ? `<div class="kpi"><b>${f.exp.idle.length}</b>soʻnggi 7 kunda oʻynamagan</div>` : ''}<div class="kpi"><b>${C.length}</b>nazorat guruhidan oʻyinga kirgan</div></div>` : '<p class="mut small">Tajriba guruhi belgilanmagan: pastdagi 1-jadvalda guruhlarni tajriba va nazorat guruhiga ajrating.</p>'}
    ${C.length ? `<p class="note">Nazorat guruhidagi ${C.length} ta bola oʻyinda topshiriq bajargan: ${kidList(C)}. Nazorat guruhi oʻyinsiz qolishi kerak — aks holda solishtirish buziladi. Pedagog bilan gaplashing; tahlilda bu bolalarni alohida koʻrsating.</p>` : ''}
    ${f.exp.low.length ? `<details style="margin-top:8px"><summary><b>Rejadan orqada qolganlar: ${f.exp.low.length} ta bola</b></summary><div class="scroll"><table class="stack"><thead><tr><th>Bola</th><th>Guruh</th><th>Oʻynagan kunlar</th><th>Kun/hafta</th><th>Oxirgi oʻyin</th></tr></thead><tbody>${f.exp.low.map(r => `<tr><td><b>${esc(r.name)}</b></td><td>${esc(gname(r.group))}</td><td class="n">${r.days}</td><td class="n">${String(r.perWeek).replace('.', ',')}</td><td>${r.lastAt ? fdShort(r.lastAt) : 'hali oʻynamagan'}</td></tr>`).join('')}</tbody></table></div><p class="mut small">Kun — bola oʻyinda kamida bitta topshiriq bajargan kun. Mashgʻulotda ularga navbat bering yoki ota-onaga uyda oʻynashni eslating.</p></details>` : ''}
    ${f.unassigned ? `<p class="mut small">${f.unassigned} ta bola tajriba yoki nazorat guruhiga biriktirilmagan (hisobga olinmaydi).</p>` : ''}`;
  }
  return `<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between"><h3>Pilot rejasi</h3>${isAdmin() ? '<button class="btn ghost sm" data-act="pilotEdit">Sanalarni oʻzgartirish</button>' : ''}</div>
  <p style="margin:6px 0"><b>${head}</b></p><div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(st.progress * 100)}" aria-label="Pilot jarayoni"><i style="width:${st.progress * 100}%"></i></div>
  ${ms ? `<ul class="plist">${ms}</ul>` : '<p class="mut small">Diagnostika sanalari belgilanmagan.</p>'}${S.contact.researcher || S.contact.phone ? `<p class="mut small">Tadqiqotchi: ${esc(S.contact.researcher || '—')}${S.contact.phone ? `, tel. ${esc(S.contact.phone)}` : ''}</p>` : ''}${fid}</div>`;
}

// Ota-ona (qonuniy vakil) roziligi xati: har bir bola uchun alohida sahifa
function showConsent(g) {
  const list = S.students.filter(s => s.group_id === g.id);
  if (!list.length) return toast('Avval guruhga bola qoʻshing.');
  const own = g.teacher_id === S.user.id, ped = own ? S.prof.full_name : g.profiles?.full_name || '';
  const org = own && S.prof.organization ? esc(S.prof.organization) : '______________________________';
  const st = pilotStatus(S.pilot), when = st.set ? `${dmy(S.pilot.start)} – ${dmy(S.pilot.end)}` : '____________ – ____________';
  const exp = g.cohort !== 'ctrl';
  const what = exp
    ? 'Guruh tadqiqotda <b>tajriba guruhi</b> sifatida qatnashadi: bolalar mashgʻulotlarda (xohishga koʻra uyda ham) «Musiqiy ertaklar olamiga sayohat» planshet oʻyini orqali oʻzbek milliy cholgʻulari, kuy va qoʻshiqlari bilan tanishadi.'
    : 'Guruh tadqiqotda <b>nazorat guruhi</b> sifatida qatnashadi: mashgʻulotlar odatdagidek oʻtadi, qoʻshimcha oʻyin oʻynalmaydi.';
  const page1 = s => `<section class="cns"><h1>Ota-ona (qonuniy vakil) roziligi</h1>
  <p>Hurmatli ota-ona! ${org} «${esc(g.name)}» guruhida maktabgacha yoshdagi bolalarni milliy musiqa madaniyati asosida tarbiyalash boʻyicha ilmiy tadqiqot (magistrlik dissertatsiyasi) oʻtkaziladi. Tadqiqot muddati: <b>${when}</b>.</p>
  <p>${what} Tadqiqot boshida va oxirida (zarur boʻlsa, oʻrtasida ham) pedagog bolani oʻyin va suhbat jarayonida kuzatib, musiqiy rivojlanishini 5 mezon boʻyicha baholaydi. Bu odatiy mashgʻulot shaklida oʻtadi, bola uchun hech qanday sinov yoki imtihon emas.</p>
  <ul>
    <li><b>Qanday maʼlumot saqlanadi:</b> bolaning ismi, ${exp ? 'oʻyindagi natijalari (bajarilgan topshiriqlar, ballar, vaqt) va ' : ''}pedagog baholari. Rasm va video olinmaydi.${exp ? ' Bola oʻyinda ertak qahramoni bilan gaplashsa, ovoz yozib olinmaydi: suhbat matni 60 kun saqlanadi, qahramon javobi uchun matn (bola ismisiz) sunʼiy intellekt xizmatiga yuboriladi.' : ''}</li>
    <li><b>Kim koʻradi:</b> guruh pedagogi va tadqiqotchi. Siz farzandingiz natijalarini ota-onalar kabinetida koʻrishingiz mumkin.</li>
    <li><b>Qanday ishlatiladi:</b> faqat ilmiy maqsadda. Dissertatsiya va maqolalarda natijalar umumlashtirilgan holda, bolaning ismi koʻrsatilmasdan beriladi.</li>
    <li><b>Ishtirok ixtiyoriy.</b> Rozilikni istalgan vaqtda qaytarib olishingiz mumkin — bu farzandingizning bogʻchadagi tarbiyasiga hech qanday taʼsir qilmaydi. Soʻrovingiz bilan uning maʼlumotlari oʻchiriladi.</li>
  </ul>
  <p>Savollar boʻlsa: pedagog <b>${ped ? esc(ped) : '______________________'}</b>; tadqiqotchi ${S.contact.researcher ? `<b>${esc(S.contact.researcher)}</b>` : '______________________'}, tel. ${S.contact.phone ? `<b>${esc(S.contact.phone)}</b>` : '____________________'}.</p>
  <div class="cns-sign"><p>Men, ________________________________________ (ota-ona yoki qonuniy vakilning F.I.Sh.),</p>
  <p>farzandim <b>${esc(s.name)}</b>ning ushbu tadqiqotda ishtirok etishiga:</p>
  <p class="cns-box"><span>☐ roziman</span><span>☐ rozi emasman</span></p>
  <p>Imzo: ____________________ &nbsp;&nbsp; Sana: «____» ______________ 20____ y.</p></div></section>`;
  openSheet(`${list.length} ta bola uchun rozilik xati (har biri alohida sahifada). Imzolangan xatlarni tadqiqot tugaguncha saqlang.`, list.map(page1).join(''));
}

function aResearch() {
  const { K, sum, eng } = rxData(), keys = Object.keys(sum.cohorts);
  const gs = S.groups.filter(g => !gfil() || g.id === gfil());
  const done = p => K.filter(s => asmOf(s.id, p)).length;
  const cell = (s, p) => {
    const a = asmOf(s.id, p), m = a ? meanOf(a.scores) : null, lv = levelFromMean(m);
    return `<td><button class="btn ghost sm dcell" data-act="diag" data-id="${esc(s.id)}" data-p="${p}" aria-label="${esc(s.name)}: ${PHASE_NAME[p]}">${a ? (lv ? `<span class="lvl l${lv}">${LV[lv]} · ${num(m)}</span>` : 'qisman') : '+ baholash'}</button></td>`;
  };
  const t1 = keys.flatMap(k => PHASES.filter(([p]) => sum.cohorts[k].ph[p].n).map(([p, pn]) => {
    const o = sum.cohorts[k].ph[p].overall;
    return `<tr><td><b>${esc(COHORT_NAME[k])}</b></td><td>${pn}</td><td class="n">${o.n}</td><td class="n">${pct(o.dist.c[0], o.dist.p[0])}</td><td class="n">${pct(o.dist.c[1], o.dist.p[1])}</td><td class="n">${pct(o.dist.c[2], o.dist.p[2])}</td><td>${stk(o.dist)}</td><td class="n"><b>${num(o.mean)}</b></td></tr>`;
  })).join('');
  const growth = (k, c) => {
    const ph = sum.cohorts[k].ph, a = c ? ph.pre.crit[c].mean : ph.pre.overall.mean, b = c ? ph.post.crit[c].mean : ph.post.overall.mean;
    const g = a != null && b != null ? b - a : null;
    return `<td class="n">${num(a)}</td><td class="n">${num(b)}</td><td class="n">${g == null ? '—' : `<b>${g > 0 ? '+' : ''}${num(g)}</b>`}</td>`;
  };
  const E = sum.cohorts.exp, C = sum.cohorts.ctrl;
  const same = p => E && C && !sum.chi2[p] && E.ph[p].n && C.ph[p].n ? `<li><b>${PHASE_NAME[p]}:</b> ikki guruhning darajalar taqsimoti bir xil — farq yoʻq (χ² hisoblanmaydi).</li>` : '';
  const chi = same('pre') + Object.entries(sum.chi2).filter(([, t]) => t).map(([p, t]) => `<li><b>${PHASE_NAME[p]}:</b> χ² = ${num(t.chi2)} (kritik qiymat ${num(t.crit)}, erkinlik darajasi ${t.df}, p = ${String(t.p).replace('.', ',')}) — ${esc(chiText(t))}.</li>`).join('');
  return gsel() + `<p class="mut">Pilot sinov uchun: guruhlarni <b>tajriba</b> va <b>nazorat</b> guruhlariga ajrating, har bir bolani sinov boshida (<b>aniqlovchi</b>) va oxirida (<b>nazorat</b>) 5 mezon boʻyicha baholang. Natijalar va statistik tahlil avtomatik hisoblanadi, Excel faylga dissertatsiya jadvallari koʻrinishida yuklanadi.</p>
  ${pilotCard()}
  <div class="kpis"><div class="kpi"><b>${K.length}</b>bola</div>${PHASES.map(([p, n]) => `<div class="kpi"><b>${done(p)}</b>${n.toLowerCase()} baholangan</div>`).join('')}</div>
  <div class="card"><h3>1. Guruhlarning tadqiqotdagi oʻrni</h3><p class="mut small">Tajriba guruhi musiqiy kvest-oʻyin bilan shugʻullanadi, nazorat guruhi odatdagi mashgʻulotlarda qoladi. Ikkalasida ham diagnostika bir xil oʻtkaziladi.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Guruh</th><th>Bolalar</th><th>Tadqiqotdagi oʻrni</th><th></th></tr></thead><tbody>${gs.map(g => `<tr><td><b>${esc(g.name)}</b></td><td class="n">${S.students.filter(s => s.group_id === g.id).length}</td><td><select data-cohort="${esc(g.id)}" aria-label="${esc(g.name)}: tadqiqotdagi oʻrni"><option value="">— belgilanmagan —</option>${COHORTS.map(([k, n]) => `<option value="${k}" ${g.cohort === k ? 'selected' : ''}>${n}</option>`).join('')}</select></td><td><button class="btn ghost sm" data-act="consent" data-id="${esc(g.id)}">Rozilik xatlari</button></td></tr>`).join('') || '<tr><td colspan="4" class="mut">Guruhlar yoʻq.</td></tr>'}</tbody></table></div>
  <p class="mut small">«Rozilik xatlari» — har bir bola uchun ota-ona roziligi varagʻi (tajriba va nazorat guruhi uchun matn farq qiladi). Pilotdan oldin tarqatib, imzolatib oling.</p></div>
  <div class="card" style="margin-top:16px"><h3>2. Diagnostika</h3>
  <div class="row" style="margin-bottom:8px"><b>Tez baholash (butun guruh bitta jadvalda):</b>${PHASES.map(([p, n]) => `<button class="btn ${S.rxQuick === p ? 'tq' : 'ghost'} sm" data-act="rxQuick" data-p="${p}">${n}</button>`).join('')}${S.rxQuick ? '<button class="btn ghost sm" data-act="rxQuickOff">Oddiy koʻrinish</button>' : ''}</div>
  ${S.rxQuick ? quickGrid(K, S.rxQuick) : `<p class="mut small">Katakchani bosing va bolani 5 mezon boʻyicha baholang: 1 — boshlangʻich, 2 — oʻrta, 3 — yuqori. Oʻyindagi natija tavsiya sifatida koʻrsatiladi. Bu baholar faqat pedagog va administratorga koʻrinadi.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Bola</th><th>Guruh</th>${PHASES.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${K.map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="mut small">${esc(gname(s.group_id))}</td>${PHASES.map(([p]) => cell(s, p)).join('')}</tr>`).join('') || '<tr><td colspan="5" class="mut">Bolalar roʻyxati boʻsh.</td></tr>'}</tbody></table></div>`}</div>
  <div class="card" style="margin-top:16px"><h3>3. Natijalar</h3>
  <h4>Darajalar taqsimoti (umumiy)</h4><div class="scroll"><table class="stack"><thead><tr><th>Guruh</th><th>Bosqich</th><th>Bolalar</th><th>Boshlangʻich</th><th>Oʻrta</th><th>Yuqori</th><th></th><th>Oʻrtacha ball</th></tr></thead><tbody>${t1 || '<tr><td colspan="8" class="mut">Hali diagnostika oʻtkazilmagan.</td></tr>'}</tbody></table></div>
  <h4 style="margin-top:16px">Mezonlar boʻyicha oʻrtacha ball (1–3) va oʻsish</h4><div class="scroll"><table class="stack"><thead><tr><th>Mezon</th>${keys.map(k => `<th colspan="3">${esc(COHORT_NAME[k])}: aniqlovchi → nazorat, oʻsish</th>`).join('')}</tr></thead><tbody>${[...CRIT.map(([c, n], i) => [c, `M${i + 1}. ${n}`]), [null, '<b>Umumiy</b>']].map(([c, n]) => `<tr><td>${c ? esc(n) : n}</td>${keys.map(k => growth(k, c)).join('')}</tr>`).join('')}</tbody></table></div>
  ${rxChart(sum)}
  ${chi || sum.eff ? `<h4 style="margin-top:16px">Statistik tahlil</h4><ul>${chi}${sum.eff ? `<li><b>Samaradorlik koeffitsienti</b> (nazorat bosqichida tajriba guruhi oʻrtachasi / nazorat guruhi oʻrtachasi): <b>${num(sum.eff)}</b>${sum.eff > 1 ? ' — tajriba guruhi natijasi yuqori' : ''}.</li>` : ''}</ul>` : `<p class="mut small">Statistik solishtirish (Pirson χ², samaradorlik koeffitsienti) tajriba va nazorat guruhlari belgilanib, ikkalasida ham diagnostika oʻtkazilgach chiqadi.</p>`}
  ${rxTests(sum, eng)}
  </div>
  <div class="card row" style="margin-top:16px;justify-content:space-between"><label class="ck" style="white-space:normal"><input type="checkbox" id="rxNames" ${S.rxNames ? 'checked' : ''}> Faylda bolalarning ismlarini koʻrsatish (aks holda — anonim kod)</label><button class="btn tq" data-act="rxXlsx">Excel faylga yuklab olish (.xlsx)</button></div>`;
}
// Diagramma: mezonlar boʻyicha oʻrtacha ball, aniqlovchi va nazorat bosqichlari (har guruh alohida panelda)
function rxChart(sum) {
  const panels = chartPanels(sum);
  if (!panels) return '';
  return `<h4 style="margin-top:16px">Diagramma: aniqlovchi va nazorat bosqichlari</h4>${chartLegend()}<div class="rxpanels">${panels}</div>
  <div class="row"><button class="btn ghost sm" data-act="rxPng">Diagrammani rasm qilib yuklab olish (PNG)</button><span class="mut small">Oq fonli rasm — dissertatsiya yoki taqdimotga qoʻyish uchun. Ustun ustiga kursorni olib borsangiz, qiymati chiqadi.</span></div>`;
}
// Noparametrik mezonlar (Vilkokson, Mann–Uitni) va dissertatsiya uchun natijalar matni
const fx = x => (x == null ? '—' : String(r2(x)).replace('.', ','));
function rxTests(sum, eng) {
  const W = Object.entries(sum.within).filter(([, w]) => w.overall), B = BETWEEN.filter(([p]) => sum.between[p]);
  if (!W.length && !B.length) return '<p class="mut small">Vilkokson va Mann–Uitni mezonlari bolalar aniqlovchi va nazorat bosqichlarida baholangach chiqadi.</p>';
  const eff = t => `${fx(t.r)} <span class="mut small">(${effName(t.r)})</span>`;
  const wRow = (label, t) => `<tr><td>${label}</td><td class="n" data-l="n">${t.n}</td><td class="n" data-l="Oldin → keyin">${fx(t.meanA)} → ${fx(t.meanB)}</td><td class="n" data-l="Mezon">T = ${fx(t.T)}; Z = ${fx(t.z)}</td><td class="n" data-l="p">${pText(t.p)}</td><td class="n" data-l="Samara">${eff(t)}</td><td data-l="Xulosa">${t.p < 0.05 ? '<b>' + wText(t) + '</b>' : wText(t)}</td></tr>`;
  const uRow = (label, t) => `<tr><td>${label}</td><td class="n" data-l="n">${t.n1} / ${t.n2}</td><td class="n" data-l="Tajriba / nazorat">${fx(t.mean1)} / ${fx(t.mean2)}</td><td class="n" data-l="Mezon">U = ${fx(t.U)}; Z = ${fx(t.z)}</td><td class="n" data-l="p">${pText(t.p)}</td><td class="n" data-l="Samara">${eff(t)}</td><td data-l="Xulosa">${t.p < 0.05 ? '<b>' + uText(t) + '</b>' : uText(t)}</td></tr>`;
  const head = a => `<thead><tr><th>Tahlil</th><th>n</th><th>${a}</th><th>Mezon qiymati</th><th>p</th><th>Samara (r)</th><th>Xulosa</th></tr></thead>`;
  const crit = W.map(([k, w]) => CRIT.map(([c, n], i) => (w.crit[c] ? wRow(`${esc(COHORT_NAME[k])}: M${i + 1}. ${esc(n)}`, w.crit[c]) : '')).join('')).join('');
  const txt = reportText(sum, eng);
  const rRow = x => `<tr><td>${esc(x.label)}</td><td class="n" data-l="n">${x.t.n}</td><td class="n" data-l="ρ"><b>${fx(x.t.rho)}</b></td><td class="n" data-l="p">${x.t.p == null ? '—' : pText(x.t.p)}</td><td data-l="Bogʻliqlik">${rhoName(x.t.rho) || '—'}</td><td data-l="Xulosa">${x.t.p != null && x.t.p < 0.05 ? '<b>' + rhoText(x.t) + '</b>' : rhoText(x.t)}</td></tr>`;
  const rPart = (title, items) => { const L = items.filter(x => x.t.rho != null); return L.length ? `<tr><td colspan="6"><b>${title}</b></td></tr>${L.map(rRow).join('')}` : ''; };
  const rHead = '<thead><tr><th>Koʻrsatkichlar</th><th>n</th><th>ρ</th><th>p</th><th>Bogʻliqlik</th><th>Xulosa</th></tr></thead>';
  const hasR = [...eng.gain, ...eng.valid].some(x => x.t.rho != null), who = eng.scope === 'exp' ? 'tajriba guruhida' : 'barcha bolalarda';
  const corr = hasR ? `<h4 style="margin-top:16px">Oʻyin va natija oʻrtasidagi bogʻliqlik (Spirmen ρ, ${who})</h4>
  <p class="mut small">ρ −1 dan 1 gacha: musbat — biri oshsa, ikkinchisi ham oshadi. |ρ| &lt; 0,3 — kuchsiz, 0,3–0,7 — oʻrtacha, &gt; 0,7 — kuchli. Korrelyatsiya sabab-oqibatni isbotlamaydi, lekin oʻyin taʼsirini qoʻllab-quvvatlovchi dalil boʻladi.</p>
  <div class="scroll"><table class="stack">${rHead}<tbody>${rPart('Oʻyindagi faollik ↔ oʻsish (nazorat − aniqlovchi)', eng.gain)}${rPart('Oʻyin natijasi (%) ↔ pedagogning nazorat bosqichidagi bahosi', eng.valid)}</tbody></table></div>
  ${[...eng.gain, ...eng.valid].some(x => x.t.rho == null) ? '<p class="mut small">Maʼlumot yetarli boʻlmagan koʻrsatkichlar koʻrsatilmadi (kamida 3 ta bola kerak va qiymatlar har xil boʻlishi kerak).</p>' : ''}` : '';
  return `<h4 style="margin-top:16px">Noparametrik mezonlar</h4>
  <p class="mut small">Ballar tartibli shkalada (1–3) boʻlgani uchun: bir guruhning ikki bosqichi — <b>Vilkokson T-mezoni</b>, tajriba va nazorat guruhlari — <b>Mann–Uitni U-mezoni</b>. p &lt; 0,05 — farq statistik ahamiyatli. Samara kattaligi r: 0,1 — kichik, 0,3 — oʻrtacha, 0,5 — katta.</p>
  ${W.length ? `<div class="scroll"><table class="stack">${head('Oʻrtacha: oldin → keyin')}<tbody>${W.map(([k, w]) => wRow(`<b>${esc(COHORT_NAME[k])}</b>: aniqlovchi → nazorat bosqichi`, w.overall)).join('')}</tbody></table></div>` : ''}
  ${B.length ? `<div class="scroll" style="margin-top:8px"><table class="stack">${head('Oʻrtacha: tajriba / nazorat')}<tbody>${B.map(([p, l]) => uRow(`<b>Guruhlar farqi</b>: ${esc(l.toLowerCase())}`, sum.between[p])).join('')}</tbody></table></div>` : ''}
  ${crit ? `<details style="margin-top:8px"><summary><b>Mezonlar boʻyicha oʻzgarish (Vilkokson)</b></summary><div class="scroll"><table class="stack">${head('Oʻrtacha: oldin → keyin')}<tbody>${crit}</tbody></table></div></details>` : ''}
  ${corr}
  ${txt.length ? `<h4 style="margin-top:16px">Natijalar matni (dissertatsiya uchun qoralama)</h4><div class="aibox rxtext">${txt.map(t => `<p>${esc(t)}</p>`).join('')}</div>
  <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="rxCopyText">Matnni nusxalash</button><span class="mut small">Matn faqat hisoblangan raqamlardan tuzilgan. Uni tahrirlab, oʻz xulosalaringiz bilan toʻldiring. Bu matn Excel faylning «Xulosa» varagʻida ham bor.</span></div>` : ''}`;
}
// Tez baholash: guruhdagi hamma bola bitta jadvalda, har mezon uchun 1·2·3 tugmalari.
// Kiritilgan baholar S.rxEdit da saqlanadi (sahifa yangilansa ham yoʻqolmaydi), «Saqlash» bilan bazaga yoziladi.
const qKey = (sid, p) => sid + '|' + p;
const qScores = (sid, p) => ({ ...(asmOf(sid, p)?.scores || {}), ...(S.rxEdit[qKey(sid, p)] || {}) });
const qPending = p => Object.keys(S.rxEdit).filter(k => k.endsWith('|' + p)).length;
function qLevel(sid, p) {
  const sc = qScores(sid, p), n = CRIT.filter(([k]) => sc[k]).length, m = meanOf(sc), lv = levelFromMean(m);
  return n ? `<span class="lvl l${lv}">${LV[lv]} · ${num(m)}</span>${n < CRIT.length ? ` <span class="mut small">${n}/${CRIT.length}</span>` : ''}` : '<span class="mut">—</span>';
}
const qSaveBtn = p => { const n = qPending(p); return `<button class="btn tq qsave" data-act="rxQuickSave" ${n ? '' : 'disabled'}>${n ? `Saqlash (${n} ta bola)` : 'Oʻzgarish yoʻq'}</button>`; };
function quickGrid(K, p) {
  if (!K.length) return '<p class="mut">Bolalar roʻyxati boʻsh.</p>';
  const rows = K.map(s => {
    const sc = qScores(s.id, p), c = coachOf(s.id), chg = !!S.rxEdit[qKey(s.id, p)];
    return `<tr class="${chg ? 'chg' : ''}"><td data-l="Bola"><b>${esc(s.name)}</b><div class="mut small">${esc(gname(s.group_id))}</div></td>${CRIT.map(([k, n], i) => {
      const sk = c.skills[k], hint = sk.v != null ? `Oʻyinda ${sk.v}% — tavsiya: ${LV[autoLevel(sk.v)]}` : '';
      return `<td data-l="M${i + 1}"><div class="seg" role="radiogroup" aria-label="${esc(s.name)}: M${i + 1}. ${esc(n)}"${hint ? ` title="${esc(hint)}"` : ''}>${[1, 2, 3].map(v => `<label class="v${v}"><input type="radio" name="q-${esc(s.id)}-${k}" value="${v}" data-qs="${esc(s.id)}" data-qc="${k}" ${+sc[k] === v ? 'checked' : ''} aria-label="${v} — ${LV[v]}"><span>${v}</span></label>`).join('')}</div>${sk.v != null ? `<div class="mut small qhint">oʻyin: ${autoLevel(sk.v)}</div>` : ''}</td>`;
    }).join('')}<td data-l="Daraja" id="ql-${esc(s.id)}">${qLevel(s.id, p)}</td></tr>`;
  }).join('');
  return `<p class="mut small"><b>${PHASE_NAME[p]}</b> bosqichi. Har bir mezon uchun ballni bosing: <b>1</b> — boshlangʻich, <b>2</b> — oʻrta, <b>3</b> — yuqori. «oʻyin: N» — oʻyin natijasidan chiqqan tavsiya (faqat yoʻl-yoʻriq). Tugatgach, «Saqlash»ni bosing. Izoh yozish uchun oddiy koʻrinishdagi katakchadan foydalaning.</p>
  <div class="scroll"><table class="stack qgrid"><thead><tr><th>Bola</th>${CRIT.map(([k, n], i) => `<th title="${esc(rubTitle(k, n))}">M${i + 1}<div class="mut small qth">${esc(n)}</div></th>`).join('')}<th>Daraja</th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="row qbar">${qSaveBtn(p)}<span class="mut small qwarn">Saqlanmagan baholar sahifa yopilsa yoʻqoladi.</span></div>
  <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="protocol" data-p="${p}">Boʻsh blank (chop etish)</button><button class="btn ghost sm" data-act="protocol" data-p="${p}" data-fill="1">Toʻldirilgan bayonnoma</button></div>`;
}
function quickMark(sid) {
  const p = S.rxQuick, cellEl = document.getElementById('ql-' + sid);
  if (cellEl) { cellEl.innerHTML = qLevel(sid, p); cellEl.closest('tr')?.classList.add('chg'); }
  document.querySelectorAll('.qsave').forEach(b => { b.outerHTML = qSaveBtn(p); });
}
addEventListener('beforeunload', e => { if (Object.keys(S.rxEdit).length) { e.preventDefault(); e.returnValue = ''; } });

function diagModal(id, phase) {
  const s = S.students.find(x => x.id === id); if (!s) return;
  const rec = asmOf(id, phase), sc = rec?.scores || {}, c = coachOf(id);
  modal(`<h2>${esc(s.name)}: ${PHASE_NAME[phase].toLowerCase()}</h2><p class="mut">Bolani kuzatish, suhbat yoki topshiriq asosida har bir mezonni baholang.</p>
  ${CRIT.map(([k, n], i) => { const sk = c.skills[k]; return `<label class="f">M${i + 1}. ${n}${sk.v != null ? ` <span class="mut small">(oʻyinda ${sk.v}% — tavsiya: ${LV[autoLevel(sk.v)]})</span>` : ''}<select data-c="${k}"><option value="">— baholanmagan —</option>${[1, 2, 3].map(v => `<option value="${v}" ${+sc[k] === v ? 'selected' : ''} title="${esc(CRIT_DESC[k]?.[v] || '')}">${v} — ${LV[v]}${CRIT_DESC[k] ? `: ${esc(CRIT_DESC[k][v])}` : ''}</option>`).join('')}</select></label>`; }).join('')}
  <label class="f">Izoh (faqat pedagog va administratorga koʻrinadi)<textarea id="dnote" maxlength="2000">${esc(rec?.note || '')}</textarea></label>${rec ? `<p class="mut small">Saqlangan: ${fdt(rec.at)}</p>` : ''}
  <div class="row"><button class="btn tq" data-act="diagSave" data-id="${esc(id)}" data-p="${phase}">Saqlash</button>${rec ? `<button class="btn pom" data-act="diagDel" data-id="${esc(id)}" data-p="${phase}">Oʻchirish</button>` : ''}<button class="btn ghost" data-act="close">Yopish</button></div>`);
}

/* ---------- administrator: foydalanuvchilar ---------- */
const RL = { admin: 'Administrator', teacher: 'Pedagog', parent: 'Ota-ona' };
const STL = { pending: 'Kutmoqda', active: 'Faol', blocked: 'Bloklangan' };
function aUsers() {
  const me = S.user.id;
  return `<p class="mut">Pedagoglar roʻyxatdan oʻtgach, shu yerda tasdiqlanadi. Ota-onalar darhol faol boʻladi. Bloklangan foydalanuvchi hech qanday maʼlumotni koʻrmaydi.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Ism</th><th>Email</th><th>Muassasa</th><th>Rol</th><th>Holat</th><th>Roʻyxatdan oʻtgan</th><th>Oxirgi kirish</th><th></th></tr></thead><tbody>
  ${S.users.map(u => `<tr><td><b>${esc(u.full_name)}</b></td><td>${esc(u.email)}</td><td>${esc(u.organization || '')}</td>
  <td>${u.id === me ? RL[u.role] : `<select data-act2="role" data-id="${esc(u.id)}" aria-label="Rol">${Object.entries(RL).map(([k, n]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${n}</option>`).join('')}</select>`}</td>
  <td><span class="lvl ${u.status === 'active' ? 'l3' : u.status === 'pending' ? 'l2' : 'l1'}">${STL[u.status]}</span></td><td>${fdShort(u.created_at)}</td><td>${u.last_sign_in_at ? fdShort(u.last_sign_in_at) : '—'}</td>
  <td>${u.id === me ? '<span class="mut small">siz</span>' : `<div class="row">${u.status !== 'active' ? `<button class="btn tq sm" data-act="uSet" data-id="${esc(u.id)}" data-s="active">${u.status === 'pending' ? 'Tasdiqlash' : 'Faollashtirish'}</button>` : ''}${u.status !== 'blocked' ? `<button class="btn pom sm" data-act="uSet" data-id="${esc(u.id)}" data-s="blocked">Bloklash</button>` : ''}</div>`}</td></tr>`).join('') || '<tr><td colspan="8" class="mut">Foydalanuvchilar yoʻq</td></tr>'}
  </tbody></table></div>`;
}

/* ---------- administrator: bekatlar ---------- */
function aStations() {
  const all = allSt();
  const head = `<div class="row" style="justify-content:space-between;margin-bottom:12px"><p class="mut">Bekatlarni qoʻshing, tartibini oʻzgartiring, yashiring yoki tahrirlang. Oʻyinda faqat «faol» bekatlar koʻrinadi. Har bir sayohat — alohida xarita; tadqiqot statistikasi faqat «${esc(MAP.asosiy.n)}» bekatlarini hisoblaydi.</p><div class="row">${aiEnabled ? '<button class="btn ai-b" data-act="stAiOpen">✨ AI bilan bekat yaratish</button>' : ''}</div></div>`;
  if (!all.length) return head + '<p class="note">Bekatlar yoʻq. «Sozlamalar» boʻlimida namunaviy bekatlarni tiklang.</p>';
  return head + MAPS.map(m => {
    const L = all.filter(s => mapOf(s) === m.id);
    return `<section class="card stmap" style="margin-bottom:16px;border-top:6px solid ${esc(m.color)}"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(m.n)} <span class="mut small">· ${L.length} bekat · ${esc(HER[m.hero]?.n || '')}</span></h3><button class="btn tq sm" data-act="stNew" data-m="${m.id}">+ Yangi bekat</button></div>
  <div class="sl" style="margin-top:10px">${stList(L) || '<p class="mut">Bu sayohatda hali bekat yoʻq.</p>'}</div></section>`;
  }).join('');
}
function stList(L) {
  return L.map((s, i, a) => `<div class="si ${s.active === false ? 'off' : ''}"><span class="dot" style="--c:${esc(s.color)}">${icon(IC[s.icon] ? s.icon : 'nota', '')}</span><div class="grow"><b>${i + 1}. ${esc(s.title)}</b><div class="mut small">${(s.tasks || []).length} ta topshiriq · ${esc(HER[s.hero]?.n || '')} ${s.active === false ? '· yashirin' : ''}</div></div>
  <button class="btn ghost sm" data-act="stMove" data-id="${esc(s.id)}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button class="btn ghost sm" data-act="stMove" data-id="${esc(s.id)}" data-d="1" ${i < a.length - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button>
  <button class="btn ghost sm" data-act="stToggle" data-id="${esc(s.id)}">${s.active === false ? 'Faollashtirish' : 'Yashirish'}</button><button class="btn sm" data-act="stEdit" data-id="${esc(s.id)}">Tahrirlash</button><button class="btn pom sm" data-act="stDel" data-id="${esc(s.id)}">Oʻchirish</button></div>`).join('');
}
const opt = (obj, v) => Object.entries(obj).map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
const TT = TYPES;
const T3_TYPES = ['cmp', 'beat', 'play', 'blitz'];
const PLAY_N = Object.fromEntries(PLAY_INST.map(k => [k, INST_ALL[k]]));
const INSTR_N = Object.fromEntries(INSTR.map(k => [k, SND[k]]));
function vEditor() {
  const e = E;
  let h = `${e._ai ? `<p class="note">AI yaratgan qoralama. Matn va javoblarni tekshiring, kerak boʻlsa tuzating. Saqlangach bekat <b>yashirin</b> boʻladi — «Bekatlar» roʻyxatida «Faollashtirish»ni bossangiz, bolalarga koʻrinadi.</p>` : ''}<div class="card"><div class="row" style="justify-content:space-between"><span class="mut">Oʻzgarishlar «Saqlash» bosilgach oʻyinda koʻrinadi</span><div class="row"><button class="btn ghost sm" data-act="edCancel">Bekor qilish</button><button class="btn tq sm" data-act="edSave">Saqlash</button></div></div>
  <div class="fgrid" style="margin-top:14px"><label class="f">Bekat nomi<input type="text" data-k="title" maxlength="80" value="${esc(e.title)}"></label><label class="f">Sayohat (xarita)<select data-k="map">${opt(Object.fromEntries(MAPS.map(m => [m.id, m.n])), mapOf(e))}</select></label><label class="f">Qahramon<select data-k="hero">${opt(Object.fromEntries(Object.entries(HER).map(([k, v]) => [k, v.n])), e.hero)}</select></label>
  <label class="f">Belgi<select data-k="icon">${opt(Object.fromEntries(Object.keys(IC).map(k => [k, SND[k] || { nota: 'Nota', tarvuz: 'Tarvuz', sandiq: 'Sandiq' }[k] || k])), e.icon)}</select></label><label class="f">Rang<input type="color" data-k="color" value="${esc(e.color)}" style="min-height:44px;width:100%"></label></div>
  <label class="f" style="margin-top:12px">Qahramon soʻzlari (har qator — alohida pufakcha)<textarea data-k="speech" data-lines="1">${esc((e.speech || []).join('\n'))}</textarea></label>
  <h3 style="margin-top:18px">Topshiriqlar</h3>`;
  (e.tasks || []).forEach((t, i) => {
    h += `<div class="tbox"><div class="row" style="justify-content:space-between"><b>${i + 1}. ${TT[t.type]}</b><div class="row"><button class="btn ghost sm" data-act="edMove" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button class="btn ghost sm" data-act="edMove" data-i="${i}" data-d="1" ${i < e.tasks.length - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button><button class="btn pom sm" data-act="edDel" data-i="${i}">Oʻchirish</button></div></div>
    <label class="f">Topshiriq matni<input type="text" data-k="tasks.${i}.q" maxlength="200" value="${esc(t.q)}"></label>`;
    if (t.type === 'sort') h += (t.items || []).map((x, j) => `<div class="irow"><select data-k="tasks.${i}.items.${j}.s" aria-label="Tovush">${opt(SND, x.s)}</select><input type="text" data-k="tasks.${i}.items.${j}.l" value="${esc(x.l)}" aria-label="Nomi"><label class="ck"><input type="checkbox" data-k="tasks.${i}.items.${j}.ok" ${x.ok ? 'checked' : ''}>toʻgʻri</label><button class="btn ghost sm" data-act="edDelItem" data-i="${i}" data-j="${j}" aria-label="Qatorni oʻchirish">✕</button></div>`).join('') + `<button class="btn ghost sm" data-act="edAddItem" data-i="${i}" ${(t.items || []).length >= 8 ? 'disabled' : ''}>+ Rasm qoʻshish</button>`;
    else if (t.type === 'quiz') h += `<div class="fgrid"><label class="f">Tovush (ixtiyoriy)<select data-k="tasks.${i}.s"><option value="">— tovushsiz —</option>${opt(SND, t.s)}</select></label><label class="f">Toʻgʻri javob raqami<input type="number" min="1" max="${(t.opts || []).length || 1}" data-k="tasks.${i}.a" data-num="1" value="${(+t.a || 0) + 1}"></label></div><label class="f">Variantlar (har qator — bitta variant, 2–4 ta)<textarea data-k="tasks.${i}.opts" data-lines="1">${esc((t.opts || []).join('\n'))}</textarea></label>`;
    else if (t.type === 'match') h += `<fieldset class="f"><legend>Juft kartochkalar (2–6 ta cholgʻu)</legend><div class="row">${INSTR.map(k => `<label class="ck"><input type="checkbox" data-act2="instr" data-i="${i}" value="${k}" ${(t.items || []).includes(k) ? 'checked' : ''}>${esc(SND[k])}</label>`).join('')}</div></fieldset>`;
    else if (t.type === 'seq') h += `<div class="fgrid">${[0, 1, 2, 3, 4].map(j => `<label class="f">${j + 1}-tovush<select data-k="tasks.${i}.items.${j}"><option value="">—</option>${opt(INSTR_N, (t.items || [])[j])}</select></label>`).join('')}</div><p class="mut small">Cholgʻular shu tartibda chaladi (2–5 ta, takrorlanmasin).</p>`;
    else if (t.type === 'tf') h += `<div class="fgrid"><label class="f">Javob<select data-k="tasks.${i}.a" data-bool="1"><option value="1" ${t.a ? 'selected' : ''}>Gap toʻgʻri</option><option value="0" ${t.a ? '' : 'selected'}>Gap notoʻgʻri</option></select></label><label class="f">Tovush (ixtiyoriy)<select data-k="tasks.${i}.s"><option value="">— tovushsiz —</option>${opt(SND, t.s)}</select></label></div>`;
    else if (t.type === 'inst') h += `<label class="f">Qaysi cholgʻu chalinadi (toʻgʻri javob)<select data-k="tasks.${i}.s">${opt(INST_NAME, t.s)}</select></label><fieldset class="f"><legend>Javob variantlari (2–4 ta; toʻgʻri javob oʻzi qoʻshiladi)</legend><div class="row">${Object.keys(INST_NAME).map(k => `<label class="ck"><input type="checkbox" data-act2="iopt" data-i="${i}" value="${k}" ${(t.opts || []).includes(k) ? 'checked' : ''}>${esc(INST_NAME[k])}</label>`).join('')}</div></fieldset>`;
    else if (t.type === 'echo') h += `<div class="fgrid"><label class="f">Cholgʻu<select data-k="tasks.${i}.inst">${opt(Object.fromEntries(ECHO_INST.map(k => [k, INST_NAME[k]])), t.inst)}</select></label><label class="f">Kuy notalari (2–6 ta, boʻsh joy bilan)<input type="text" data-k="tasks.${i}.notes" data-deg="6" value="${esc(degText(t.notes))}" placeholder="Do Re Mi"></label></div><p class="mut small">Notalar: ${NOTE_NAME.join(', ')} (yuqori Do — «Do2»).</p>`;
    else if (t.type === 'note') h += `<label class="f">Topiladigan notalar (1–5 ta, boʻsh joy bilan)<input type="text" data-k="tasks.${i}.notes" data-deg="5" value="${esc(degText(t.notes))}" placeholder="Do Mi Sol"></label><p class="mut small">Bola har bir notani nota yoʻlida koʻradi va nomini tanlaydi. Notalar: ${NOTE_NAME.join(', ')} (yuqori Do — «Do2»).</p>`;
    else if (t.type === 'cmp') h += `<div class="fgrid"><label class="f">Nima soʻraladi<select data-k="tasks.${i}.k">${opt(Object.fromEntries(Object.entries(CMP_K).map(([k, v]) => [k, 'Qaysi biri ' + v])), t.k)}</select></label><label class="f">Savollar soni (3–6)<input type="number" min="3" max="6" data-k="tasks.${i}.n" data-int="1" value="${t.n}"></label><label class="f">Shart: kamida nechta toʻgʻri<input type="number" min="1" max="6" data-k="tasks.${i}.need" data-int="1" value="${t.need}"></label><label class="f">Cholgʻu<select data-k="tasks.${i}.inst">${opt(PLAY_N, t.inst)}</select></label></div><p class="mut small">Juft ovozlar har safar tasodifiy tuziladi. «Kuchliroq» va «uzunroq» savollarida sintez ovozi ishlatiladi.</p>`;
    else if (t.type === 'beat') h += `<div class="fgrid"><label class="f">Temp (60–140 zarb/daqiqa)<input type="number" min="60" max="140" data-k="tasks.${i}.bpm" data-int="1" value="${t.bpm}"></label><label class="f">Zarblar soni (4–16)<input type="number" min="4" max="16" data-k="tasks.${i}.n" data-int="1" value="${t.n}"></label><label class="f">Shart: zarblarning necha foizi (50–100)<input type="number" min="50" max="100" step="5" data-k="tasks.${i}.need" data-pct="1" value="${Math.round(t.need * 100)}"></label><label class="f">Cholgʻu<select data-k="tasks.${i}.inst">${opt(Object.fromEntries(BEAT_INST.map(k => [k, INST_ALL[k]])), t.inst)}</select></label></div>`;
    else if (t.type === 'play') h += `<div class="fgrid"><label class="f">Cholgʻu<select data-k="tasks.${i}.inst">${opt(PLAY_N, t.inst)}</select></label><label class="f">Kuy (darsdagi)<select data-k="tasks.${i}.song">${opt(Object.fromEntries(SONGS.map(s => [s.id, s.n])), t.song)}</select></label><label class="f">Nechta nota (3–12)<input type="number" min="3" max="12" data-k="tasks.${i}.len" data-int="1" value="${t.len}"></label><label class="f">Shart: koʻpi bilan xato (0–5)<input type="number" min="0" max="5" data-k="tasks.${i}.miss" data-int="1" value="${t.miss}"></label></div><p class="mut small">«Avval oʻrganing» tugmasi avtomatik ravishda shu cholgʻudagi shu kuy darsiga olib boradi (#chal-cholgʻu-kuy).</p>`;
    else if (t.type === 'blitz') h += `<fieldset class="f"><legend>Cholgʻular (3–8 ta)</legend><div class="row">${Object.keys(INST_ALL).map(k => `<label class="ck"><input type="checkbox" data-act2="bzi" data-i="${i}" value="${k}" ${(t.items || []).includes(k) ? 'checked' : ''}>${esc(INST_ALL[k])}</label>`).join('')}</div></fieldset><div class="fgrid"><label class="f">Har savolga soniya (3–15)<input type="number" min="3" max="15" data-k="tasks.${i}.sec" data-int="1" value="${t.sec}"></label><label class="f">Shart: kamida nechta toʻgʻri<input type="number" min="1" max="8" data-k="tasks.${i}.need" data-int="1" value="${t.need}"></label></div>`;
    else h += `<label class="f">Naqsh (q — qisqa qarsak, Q — uzun qarsak, d — qisqa depsinish, D — uzun depsinish; boʻsh joy bilan)<input type="text" data-k="tasks.${i}.p" value="${esc(t.p)}"></label>`;
    h += `<label class="f">«Avval oʻrganing» havolasi (ixtiyoriy)<input type="text" data-k="tasks.${i}.learn" maxlength="50" value="${esc(t.learn || '')}" placeholder="${t.type === 'play' ? esc(learnOf(t)) : '#chal-fortepiano-yulduzcha, #djmaktab-5, #uskuna-doira'}"></label>`;
    h += '</div>';
  });
  return h + `<div class="row" style="margin-top:14px">${Object.entries(TYPES).map(([k, n]) => `<button class="btn ghost sm" data-act="edAdd" data-t="${k}">+ ${esc(n)}</button>`).join('')}${aiEnabled ? '<button class="btn ai-b sm" data-act="genOpen">✨ AI bilan topshiriq yaratish</button>' : ''}</div></div>`;
}
// Nota nomlari ↔ pogʻonalar (0 — Do … 7 — yuqori Do)
const DEG_OF = { do: 0, re: 1, mi: 2, fa: 3, sol: 4, lya: 5, la: 5, si: 6, do2: 7, 'do²': 7 };
const degText = a => (a || []).map(d => NOTE_NAME[d] ?? '').filter(Boolean).join(' ').replace(/²/g, '2');
const parseDeg = (s, max) => String(s || '').toLowerCase().split(/[\s,;–—-]+/).map(w => DEG_OF[w]).filter(d => d != null).slice(0, max);
function taskSummary(t) {
  if (t.type === 'inst') return `${t.q} — ✓ ${INST_NAME[t.s]} (${t.opts.map(k => INST_NAME[k]).join(' / ')})`;
  if (t.type === 'echo') return `${t.q} — ${INST_NAME[t.inst]}: ${t.notes.map(d => NOTE_NAME[d]).join(' – ')}`;
  if (t.type === 'note') return `${t.q} — ${t.notes.map(d => NOTE_NAME[d]).join(', ')}`;
  if (t.type === 'match') return `${t.q} — juftlar: ${t.items.map(k => SND[k]).join(', ')}`;
  if (t.type === 'seq') return `${t.q} — tartib: ${t.items.map(k => SND[k]).join(' → ')}`;
  if (T3_TYPES.includes(t.type)) return `${t.q} — ${t.type === 'blitz' ? t.items.map(k => INST_ALL[k]).join(', ') + '; ' : t.type === 'play' ? `${INST_ALL[t.inst]}, ${SONG[t.song]?.n || t.song}; ` : ''}shart: ${taskGoal(t)}${t.learn ? ` · 📘 ${t.learn}` : ''}`;
  if (t.type === 'tf') return `${t.q} — ${t.a ? '✓ toʻgʻri' : '✗ notoʻgʻri'}${t.s ? ` (tovush: ${SND[t.s]})` : ''}`;
  if (t.type === 'quiz') return `${t.q} — ${t.opts.map((o, i) => (i === t.a ? '✓ ' : '') + o).join(' / ')}${t.s ? ` (tovush: ${SND[t.s]})` : ''}`;
  if (t.type === 'sort') return `${t.q} — ${t.items.map(i => (i.ok ? '✓ ' : '') + i.l).join(', ')}`;
  return `${t.q} — ${toks(t.p).map(k => RTOK[k][2]).join(', ')}`;
}
const stRow = s => ({ id: s.id, map: mapOf(s), ord: s.ord || 0, title: s.title, hero: s.hero, icon: s.icon, color: s.color, active: s.active !== false, speech: s.speech || [], tasks: s.tasks || [], updated_at: new Date().toISOString() });
async function saveStation(s) { const { error } = await sb.from('stations').upsert(stRow(s)); if (error) { toast(errText(error)); return false; } return true; }

function aSettings() {
  const c = S.set || {};
  return `<form class="card" id="setF" style="display:grid;gap:14px;max-width:720px"><label class="ck" style="white-space:normal"><input type="checkbox" name="lock" ${c.lock ? 'checked' : ''}> Bekatlar faqat tartib bilan ochilsin (oldingisini oʻtmaguncha keyingisi yopiq)</label>
  <label class="ck" style="white-space:normal"><input type="checkbox" name="extra_maps" ${c.extra_maps !== false ? 'checked' : ''}> Qoʻshimcha sayohatlar (${MAPS.filter(m => m.id !== 'asosiy').map(m => esc(m.n)).join(', ')}) bolalarga koʻrinsin</label>
  <p class="mut small" style="margin:-6px 0 0">Pilot davomida tajriba sharoiti oʻzgarmasligi uchun ularni yopib qoʻyish mumkin. Yopilganda bolalar faqat asosiy xaritani koʻradi; natijalar oʻchmaydi.</p>
  <label class="f">Xaritadagi Azizaning salomi<textarea name="welcome" maxlength="500">${esc(c.welcome || WELCOME)}</textarea></label><div><button class="btn tq">Saqlash</button></div></form>
  <div class="card" style="margin-top:16px;max-width:720px;display:grid;gap:10px"><h3>Namunaviy bekatlar</h3><p class="mut">Asosiy xaritaning ${DEF.length} ta va qoʻshimcha sayohatlarning ${DEF_MAPS.length} ta namunaviy bekatini qayta yuklash mumkin. Shu nomdagi bekatlar namunaviy holatiga qaytadi, boshqa bekatlarga tegilmaydi.</p><div><button class="btn ghost" data-act="seed">Namunaviy bekatlarni tiklash</button></div></div>
  ${backupCard()}
  <div class="card" style="margin-top:16px;max-width:720px;display:grid;gap:10px"><h3>Xatolar jurnali</h3><p class="mut">Bolalar, pedagoglar va ota-onalar qurilmalarida yuz bergan dasturiy xatolar shu yerga yigʻiladi (shaxsiy maʼlumotsiz). Pilot davomida haftasiga bir marta koʻrib, ishlab chiquvchiga yuboring.</p><div><button class="btn ghost" data-act="errShow">Jurnalni koʻrish</button></div></div>`;
}
const errRow = e => `<tr><td class="small">${fdShort(Date.parse(e.last_at))}</td><td class="small">${esc(e.page)}</td><td><b>${esc(e.message)}</b>${e.stack ? `<details><summary class="mut small">stek</summary><pre class="small" style="white-space:pre-wrap;max-height:180px;overflow:auto">${esc(e.stack)}</pre></details>` : ''}<div class="mut small">${esc(e.ver || '')} · ${esc((e.ua || '').slice(0, 90))}</div></td><td class="n">${e.n}</td></tr>`;
let ERR_TEXT = '';
async function errModal() {
  const { data, error } = await sb.from('client_errors').select('*').order('last_at', { ascending: false }).limit(100);
  if (error) return toast(errText(error));
  const list = data || [];
  ERR_TEXT = list.map(e => `${e.last_at} | ${e.page} | ×${e.n} | ${e.message}\n${e.ver || ''} | ${e.ua || ''}\n${e.stack || ''}`).join('\n\n');
  modal(`<h2>Xatolar jurnali</h2>${list.length ? `<p class="mut small">${list.length} ta xato (oxirgisi yuqorida). «Nusxalash» bilan matnni olib, ishlab chiquvchiga yuboring.</p><div class="scroll" style="max-height:60vh"><table class="stack"><thead><tr><th>Oxirgi marta</th><th>Sahifa</th><th>Xato</th><th>Necha marta</th></tr></thead><tbody>${list.map(errRow).join('')}</tbody></table></div>` : '<p>Xatolar yoʻq. 🎉</p>'}
  <div class="row" style="margin-top:12px">${list.length ? `<button class="btn tq sm" data-act="errCopy">Nusxalash</button><button class="btn pom sm" data-act="errClear">Jurnalni tozalash</button>` : ''}<button class="btn ghost sm" data-act="close">Yopish</button></div>`);
}
// Zaxira nusxa: bulutdagi barcha maʼlumot (RLS administratorga koʻrsatgani) bitta JSON faylga.
// Supabase bepul tarifida yuklab olinadigan zaxira yoʻq, shuning uchun pilot davomida haftasiga bir marta olish tavsiya etiladi.
const BK_KEY = 'mq-last-backup';
function backupCard() {
  let last = 0; try { last = +localStorage.getItem(BK_KEY) || 0; } catch { /* */ }
  const days = last ? Math.floor((Date.now() - last) / 864e5) : null;
  return `<div class="card" style="margin-top:16px;max-width:720px;display:grid;gap:10px"><h3>Zaxira nusxa</h3>
  <p class="mut">Barcha guruhlar, bolalar, oʻyin natijalari, urinishlar jurnali, diagnostika baholari va bekatlar bitta faylga yuklanadi. Pilot davomida <b>haftasiga bir marta</b> oling va faylni fleshka yoki Google Drive’da saqlang. Faylda bolalarning ismlari bor: uni begonalarga bermang.</p>
  <p class="${days == null || days >= 7 ? 'note' : 'mut small'}">${last ? `Bu brauzerda oxirgi zaxira: ${fdt(last)}${days >= 7 ? ` (${days} kun oldin — yangisini oling)` : ''}.` : 'Bu brauzerda hali zaxira olinmagan.'}</p>
  <div><button class="btn tq" data-act="backup">Zaxira nusxani yuklab olish (.json)</button></div></div>`;
}
async function makeBackup() {
  const all = (t, cols, ...ord) => selectAll(o => ord.reduce((q, c) => q.order(c), sb.from(t).select(cols, o)));
  const spec = {
    stations: all('stations', '*', 'id'),
    settings: all('settings', '*', 'id'),
    groups: all('groups', 'id, name, join_code, teacher_id, cohort, created_at', 'id'),
    students: all('students', 'id, group_id, name, avatar, has_pin, assess, note, assessed_at, created_at', 'id'),
    results: all('results', '*', 'student_id', 'station_id'),
    student_parents: all('student_parents', '*', 'student_id', 'parent_id'),
    assessments: all('assessments', '*', 'student_id', 'phase'),
    activity: all('activity', '*', 'id'),
    chat_log: all('chat_log', '*', 'id')
  };
  const keys = Object.keys(spec), res = await Promise.all(Object.values(spec)), tables = {}, missing = [];
  res.forEach((r, i) => { if (r.error) missing.push(keys[i]); else tables[keys[i]] = r.data; });
  if (missing.some(k => ['groups', 'students', 'results'].includes(k))) throw res[keys.indexOf(missing[0])].error;
  const users = await sb.rpc('admin_list_users');
  tables.profiles = users.error ? [] : users.data;
  return { app: 'musiqiy-ertaklar', version: 1, created_at: new Date().toISOString(), by: S.user.id, missing, counts: Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])), tables };
}

function aProfile() {
  const p = S.prof;
  return `<form class="card aform" id="profF" style="max-width:560px"><h3>Maʼlumotlarim</h3><label class="f">Ism va familiya<input type="text" name="full_name" required minlength="2" maxlength="120" value="${esc(p.full_name)}"></label>
  <label class="f">Taʼlim muassasasi<input type="text" name="organization" maxlength="160" value="${esc(p.organization || '')}"></label><p class="mut small">Email: ${esc(S.user.email)} · Rol: ${RL[p.role]}</p><div><button class="btn tq">Saqlash</button></div></form>
  <form class="card aform" id="pwF" style="max-width:560px;margin-top:16px"><h3>Parolni almashtirish</h3><label class="f">Yangi parol (kamida 8 belgi)<input type="password" name="password" required minlength="8" autocomplete="new-password"></label><div><button class="btn tq">Almashtirish</button></div></form>
  <div style="margin-top:16px"><button class="btn pom" data-act="signOut">Hisobdan chiqish</button></div>`;
}

/* ---------- hodisalar ---------- */
function setPath(o, p, v) { const k = p.split('.'); let x = o; for (let i = 0; i < k.length - 1; i++) x = x[k[i]]; x[k[k.length - 1]] = v; }
const newId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const ACT = {
  reload: () => { if (S.tab === 'organish') LACT.lRefresh(); reload(); },
  copy: async b => { try { await navigator.clipboard.writeText(b.dataset.t); toast('Nusxalandi: ' + b.dataset.t); } catch { toast(b.dataset.t); } },
  signOut: async () => { await sb.auth.signOut(); location.reload(); },
  regen: async b => {
    if (!await ask('Yangi guruh kodi yaratilsinmi? Eski kod ishlamay qoladi va eski kod bilan kirgan bolalar oʻyindan chiqariladi.', 'Ha, yangilash')) return;
    const { error } = await sb.rpc('regenerate_join_code', { grp: b.dataset.id }); if (error) return toast(errText(error)); reload();
  },
  gRename: async b => {
    const g = S.groups.find(x => x.id === b.dataset.id); if (!g) return;
    modal(`<h2>Guruh nomi</h2><form id="gRenF" data-id="${esc(g.id)}" class="aform"><label class="f">Yangi nom<input type="text" name="n" required maxlength="80" value="${esc(g.name)}"></label><div class="row"><button class="btn tq">Saqlash</button><button type="button" class="btn ghost" data-act="close">Bekor qilish</button></div></form>`);
  },
  gDel: async b => {
    const g = S.groups.find(x => x.id === b.dataset.id); if (!g) return;
    const n = S.students.filter(s => s.group_id === g.id).length;
    if (!await ask(`«${g.name}» guruhi${n ? ` va undagi ${n} ta bolaning barcha natijalari` : ''} oʻchirilsinmi? Buni qaytarib boʻlmaydi.`)) return;
    const { error } = await sb.from('groups').delete().eq('id', g.id); if (error) return toast(errText(error)); reload();
  },
  stuEdit: b => { const s = S.students.find(x => x.id === b.dataset.id); if (s) stuEditModal(s); },
  stuDel: async b => {
    const s = S.students.find(x => x.id === b.dataset.id);
    if (!s || !await ask(`${s.name} va uning barcha natijalari oʻchirilsinmi? Buni qaytarib boʻlmaydi.`)) return;
    const { error } = await sb.from('students').delete().eq('id', s.id); if (error) return toast(errText(error)); reload();
  },
  pinSet: b => { const s = S.students.find(x => x.id === b.dataset.id); if (s) pinModal(s); },
  pinTap: b => { const s = S.students.find(x => x.id === b.dataset.id); if (s) pinModal(s, (b.dataset.p + b.dataset.d).slice(0, 4)); },
  pinSave: async b => { const { error } = await sb.rpc('set_student_pin', { student: b.dataset.id, pin: b.dataset.p }); if (error) return toast(errText(error)); close(); toast('Rasmli parol saqlandi.'); reload(); },
  pinClear: async b => { if (!await ask('Parol olib tashlansinmi? Bola faqat rasmini tanlab kiradi.', 'Ha, olib tashlash')) return; const { error } = await sb.rpc('set_student_pin', { student: b.dataset.id, pin: null }); if (error) return toast(errText(error)); reload(); },
  parentCode: async b => {
    const s = S.students.find(x => x.id === b.dataset.id); if (!s) return;
    const { data, error } = await sb.rpc('student_parent_code', { student: s.id, regenerate: b.dataset.r === '1' }); if (error) return toast(errText(error));
    const par = S.parents.filter(p => p.student_id === s.id);
    modal(`<h2>${esc(s.name)}: ota-ona kodi</h2><p class="bigcode">${esc(data)}</p><p>Ota-ona <b>${esc(location.origin + page('ota-ona.html'))}</b> sahifasida roʻyxatdan oʻtib, shu kodni kiritadi va farzandining natijalarini koʻradi.</p>
    <p class="mut small">Ulangan ota-onalar: ${par.length ? par.map(p => esc(p.profiles?.full_name || '—')).join(', ') : 'hali yoʻq'}</p>
    <div class="row"><button class="btn tq" data-act="copy" data-t="${esc(data)}">Nusxalash</button><button class="btn ghost" data-act="parentCode" data-id="${esc(s.id)}" data-r="1">Yangi kod</button><button class="btn ghost" data-act="close">Yopish</button></div><p class="mut small">Yangi kod yaratilsa, eskisi bilan endi ulanib boʻlmaydi (ulangan ota-onalar qoladi).</p>`);
  },
  kidsBulk: b => {
    const g = S.groups.find(x => x.id === b.dataset.id); if (!g) return;
    modal(`<h2>${esc(g.name)}: roʻyxat bilan qoʻshish</h2><form id="kidsF" data-g="${esc(g.id)}" class="aform">
    <label class="f">Har bir qatorga bitta bola (ism va familiya)<textarea name="t" rows="12" required placeholder="Aliyev Jasur&#10;Karimova Madina&#10;Toshpoʻlatov Sardor"></textarea></label>
    <p class="mut small">Raqamlar («1.», «2)») oʻzi olib tashlanadi. Guruhda bor ism qayta qoʻshilmaydi. Har bir bolaga alohida rasm beriladi (keyin «Tahrirlash»da almashtirsa boʻladi).</p>
    <div class="row"><button class="btn tq">Qoʻshish</button><button class="btn ghost" type="button" data-act="close">Bekor qilish</button></div></form>`);
  },
  sheet: async b => {
    const g = S.groups.find(x => x.id === b.dataset.id); if (!g) return;
    const kids = S.students.filter(s => s.group_id === g.id);
    if (!kids.length) return toast('Avval guruhga bola qoʻshing.');
    b.disabled = true;
    try {
      const res = await Promise.all(kids.map(s => sb.rpc('student_parent_code', { student: s.id, regenerate: false })));
      const bad = res.find(r => r.error); if (bad) return toast(errText(bad.error));
      showSheet(g, kids.map((s, i) => ({ ...s, code: res[i].data })));
    } finally { b.disabled = false; }
  },
  sheetPrint: () => window.print(),
  errShow: () => errModal(),
  errCopy: async () => { try { await navigator.clipboard.writeText(ERR_TEXT); toast('Jurnal nusxalandi.'); } catch { toast('Nusxalab boʻlmadi: brauzer ruxsat bermadi.'); } },
  errClear: async () => {
    if (!await ask('Xatolar jurnali tozalansinmi?', 'Ha, tozalash')) return;
    const { error } = await sb.from('client_errors').delete().gt('id', 0); if (error) return toast(errText(error));
    toast('Jurnal tozalandi.');
  },
  guidePrint: () => openSheet('Qoʻllanmani chop eting yoki PDF sifatida saqlang.', guidePrintHtml(isAdmin())),
  sheetClose: () => { document.body.classList.remove('sheet-on'); const el = document.getElementById('sheet'); if (el) el.innerHTML = ''; },
  playAs: async b => {
    const s = S.students.find(x => x.id === b.dataset.id); if (!s) return;
    const { data, error } = await sb.rpc('play_as', { student: s.id }); if (error || !data?.ok) return toast('Bu bola nomidan oʻynab boʻlmadi.');
    try { localStorage.setItem('mq-player', JSON.stringify({ id: s.id, name: s.name, avatar: s.avatar })); } catch { /* */ }
    location.href = page('');
  },
  assess: b => assessModal(b.dataset.id),
  assessSave: async b => {
    const s = S.students.find(x => x.id === b.dataset.id); if (!s) return;
    const { error } = await sb.from('students').update({ assess: readAssess(), note: $('#anote').value.trim(), assessed_at: new Date().toISOString() }).eq('id', s.id);
    if (error) return toast(errText(error)); close(); reload();
  },
  aiKid: async b => {
    const out = $('#aiOut'), use = $('#aiUse'); b.disabled = true; out.hidden = false; use.hidden = true; out.textContent = 'AI oʻylayapti…';
    try { const { text } = await callAI('kid', { student: b.dataset.id, assess: readAssess() }); if (out.isConnected) { out.textContent = text; use.hidden = false; } } catch (e) { out.textContent = aiMsg(e); } finally { b.disabled = false; }
  },
  aiUse: () => { const n = $('#anote'), o = $('#aiOut'); if (n && o) n.value = (n.value.trim() ? n.value.trim() + '\n\n' : '') + o.textContent.trim(); },
  aiGroup: async () => {
    const A = S.ai, key = gfil(); if (A.gBusy) return;
    A.gBusy = true; A.gKey = key; A.g = 'AI oʻylayapti…'; render();
    try { const { text } = await callAI('group', key ? { group: key } : {}); if (A.gKey === key) A.g = text; } catch (e) { if (A.gKey === key) A.g = aiMsg(e); } finally { A.gBusy = false; if (S.tab === 'stat' && !E) render(); }
  },
  csv: () => {
    const L = active(), list = kids();
    const rows = [['Bola', 'Guruh', ...L.map(s => s.title), 'Oʻrtacha %', 'Daraja', ...CRIT.map(c => c[1]), 'Izoh']];
    list.forEach(s => rows.push([s.name, gname(s.group_id), ...L.map(x => { const r = resOf(s.id, x.id); return r ? best(r) : ''; }), avgOf(s.id), LV[levelOf(s.assess)] || '', ...CRIT.map(c => LV[s.assess?.[c[0]]] || ''), s.note || '']));
    downloadCsv(`baholash-jurnali-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  },
  diag: b => diagModal(b.dataset.id, b.dataset.p),
  backup: async b => {
    b.disabled = true; b.textContent = 'Tayyorlanmoqda…';
    try {
      const d = await makeBackup(), t = new Date(), p = n => String(n).padStart(2, '0');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' }));
      a.download = `musiqiy-ertaklar-zaxira-${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      try { localStorage.setItem(BK_KEY, String(Date.now())); } catch { /* */ }
      render();
      toast(`Zaxira tayyor: ${d.counts.groups} guruh, ${d.counts.students} bola, ${d.counts.results} natija, ${d.counts.activity ?? 0} urinish, ${d.counts.assessments ?? 0} diagnostika bahosi.${d.missing.length ? ` Oʻqilmadi: ${d.missing.join(', ')}.` : ''}`);
    } catch (e) { toast(errText(e)); b.disabled = false; b.textContent = 'Zaxira nusxani yuklab olish (.json)'; }
  },
  rxQuick: b => { S.rxQuick = b.dataset.p; render(); },
  pilotEdit: () => { S.pilotEdit = !S.pilotEdit; render(); },
  consent: b => { const g = S.groups.find(x => x.id === b.dataset.id); if (g) showConsent(g); },
  protocol: b => {
    if (b.dataset.fill && qPending(b.dataset.p)) return toast('Avval jadvaldagi oʻzgarishlarni saqlang.');
    showProtocol(b.dataset.p, !!b.dataset.fill);
  },
  rxQuickOff: async () => {
    if (qPending(S.rxQuick) && !await ask('Saqlanmagan baholar bor. Ular bekor qilinsinmi?', 'Ha, bekor qilish')) return;
    for (const k of Object.keys(S.rxEdit)) if (k.endsWith('|' + S.rxQuick)) delete S.rxEdit[k];
    S.rxQuick = null; render();
  },
  rxQuickSave: async b => {
    const p = S.rxQuick, ins = [], upd = [];
    for (const key of Object.keys(S.rxEdit)) {
      const [sid, ph] = key.split('|'); if (ph !== p) continue;
      const rec = asmOf(sid, ph), scores = qScores(sid, ph);
      if (!rec) ins.push({ student_id: sid, phase: ph, scores });
      else if (CRIT.some(([k]) => +(rec.scores || {})[k] !== +(scores[k] || 0) && scores[k])) upd.push([sid, scores]);
      else delete S.rxEdit[key];
    }
    if (!ins.length && !upd.length) { render(); return; }
    b.disabled = true; b.textContent = 'Saqlanmoqda…';
    let saved = 0, err = null;
    if (ins.length) {
      const { error } = await sb.from('assessments').insert(ins);
      if (error) err = error; else { saved += ins.length; ins.forEach(r => delete S.rxEdit[qKey(r.student_id, p)]); }
    }
    const res = await Promise.all(upd.map(([sid, scores]) => sb.from('assessments').update({ scores }).eq('student_id', sid).eq('phase', p).then(r => [sid, r.error])));
    for (const [sid, e] of res) { if (e) err = err || e; else { saved++; delete S.rxEdit[qKey(sid, p)]; } }
    await reload();
    toast(err ? `${saved} ta bola saqlandi, qolganlarida xatolik: ${errText(err)} Baholar jadvalda qoldi — qayta «Saqlash»ni bosing.` : `${saved} ta bolaning baholari saqlandi.`);
  },
  diagSave: async b => {
    const sid = b.dataset.id, phase = b.dataset.p, scores = readAssess(), note = $('#dnote').value.trim();
    if (!Object.keys(scores).length && !note) return toast('Kamida bitta mezonni baholang.');
    b.disabled = true;
    const { error } = asmOf(sid, phase)
      ? await sb.from('assessments').update({ scores, note }).eq('student_id', sid).eq('phase', phase)
      : await sb.from('assessments').insert({ student_id: sid, phase, scores, note });
    b.disabled = false;
    if (error) return toast(errText(error));
    close(); toast('Saqlandi.'); reload();
  },
  diagDel: async b => {
    if (!await ask(`${PHASE_NAME[b.dataset.p]} natijasi oʻchirilsinmi?`, 'Ha, oʻchirish')) return;
    const { error } = await sb.from('assessments').delete().eq('student_id', b.dataset.id).eq('phase', b.dataset.p);
    if (error) return toast(errText(error));
    close(); reload();
  },
  rxPng: async () => {
    const c = chartSvg(rxData().sum);
    if (!c) return toast('Diagramma uchun maʼlumot yoʻq.');
    try { await downloadPng(`tadqiqot-diagramma-${new Date().toISOString().slice(0, 10)}.png`, c); } catch { toast('Rasmni tayyorlab boʻlmadi. Brauzerni yangilab, qayta urinib koʻring.'); }
  },
  rxCopyText: async () => {
    const { sum, eng } = rxData(), t = reportText(sum, eng).join('\n\n');
    try { await navigator.clipboard.writeText(t); toast('Matn nusxalandi — Word hujjatiga qoʻyishingiz mumkin.'); } catch { toast('Nusxalab boʻlmadi: matnni belgilab, Ctrl+C bosing.'); }
  },
  rxXlsx: () => {
    const { K, asm, sum, eng } = rxData();
    const kidsRows = researchRows({ students: K, groups: S.groups, assessments: asm, extra: gameExtra, names: S.rxNames });
    const { rows, bold } = summaryRows(sum, eng);
    const about = [
      ['Musiqiy ertaklar olamiga sayohat — pilot sinov maʼlumotlari'],
      ['Yuklangan sana', new Date().toLocaleString('uz-UZ')],
      ['Bolalar soni', K.length],
      [],
      ['Mezonlar', '', 'Qanday tekshiriladi', '3 ball', '2 ball', '1 ball'], ...CRIT.map(([k, n], i) => [`M${i + 1}`, n, CRIT_HOW[k] || '', ...[3, 2, 1].map(v => CRIT_DESC[k]?.[v] || LV_DESC[v])]),
      [],
      ['Baholash shkalasi', '1 — boshlangʻich, 2 — oʻrta, 3 — yuqori daraja'],
      ['Umumiy daraja', 'Mezonlar oʻrtachasi: 1,00–1,66 — boshlangʻich; 1,67–2,33 — oʻrta; 2,34–3,00 — yuqori'],
      ['Bosqichlar', PHASES.map(([, n]) => n).join(', ')],
      ['Pirson χ²', 'Tajriba va nazorat guruhlari darajalar taqsimotining farqi; hisoblangan χ² kritik qiymatdan katta boʻlsa, farq statistik ahamiyatli (p < 0,05)'],
      ['Samaradorlik koeffitsienti', 'Nazorat bosqichida tajriba guruhi oʻrtacha bali / nazorat guruhi oʻrtacha bali'],
      ['Vilkokson T-mezoni', 'Bir guruhning aniqlovchi va nazorat bosqichlaridagi ballari (bogʻliq tanlanmalar). Faqat ikkala bosqichda baholangan bolalar olinadi; ball oʻzgarmagan bolalar rang berishda hisobga olinmaydi'],
      ['Mann–Uitni U-mezoni', 'Tajriba va nazorat guruhlari (mustaqil tanlanmalar): bosqich bali va oʻsish (nazorat − aniqlovchi) boʻyicha'],
      ['p qiymati', 'Ikki tomonlama. Kichik tanlanmada (Vilkokson: ≤ 50 juftlik, Mann–Uitni: ≤ 60 bola) aniq usulda, teng ranglar hisobga olingan holda; kattasida normal yaqinlashuv bilan. Z — normal yaqinlashuv qiymati (teng ranglarga tuzatish bilan)'],
      ['Spirmen ρ', 'Ranglar korrelyatsiyasi (−1…1), tajriba guruhida: oʻyindagi faollik ↔ oʻsish (6-jadval) va oʻyindagi mezon natijasi ↔ pedagogning nazorat bosqichidagi bahosi (7-jadval). |ρ| < 0,3 — kuchsiz, 0,3–0,7 — oʻrtacha, > 0,7 — kuchli. p: n ≤ 9 boʻlsa aniq (barcha joylashuvlar), aks holda t-taqsimot bilan. Korrelyatsiya sabab-oqibatni isbotlamaydi'],
      ['Samara kattaligi r','r = |Z| / √N (Vilkokson: N — juftliklar soni; Mann–Uitni: N — ikki guruhdagi bolalar soni). 0,1 — kichik, 0,3 — oʻrtacha, 0,5 — katta (Koen)'],
      ['Oʻyin maʼlumotlari', 'Oʻyin M1–M5, %, oʻtilgan bekatlar va oʻrtacha natija — faqat asosiy xarita («Musiqiy ertaklar olami») bekatlaridan; oʻyin vaqti va faol kunlar — urinishlar jurnalidan, barcha sayohatlar boʻyicha (bolaning oʻyindagi umumiy shugʻullanishi)'],
      ['Maxfiylik', S.rxNames ? 'Faylda bolalarning ismlari bor — uni uchinchi shaxslarga bermang' : 'Bolalar anonim kod bilan berilgan (B-XXXXXX)']
    ];
    downloadXlsx(`tadqiqot-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      { name: 'Xulosa', rows, bold },
      { name: 'Bolalar', rows: kidsRows, bold: [0], freeze: true },
      { name: 'Izoh', rows: about, bold: [0, 4] }
    ]);
  },
  uSet: async b => {
    const u = S.users.find(x => x.id === b.dataset.id); if (!u) return;
    if (b.dataset.s === 'blocked' && !await ask(`${u.full_name} bloklansinmi? U hech qanday maʼlumotni koʻra olmaydi.`, 'Ha, bloklash')) return;
    const { error } = await sb.rpc('admin_set_user', { target: u.id, new_status: b.dataset.s }); if (error) return toast(errText(error)); reload();
  },
  stNew: b => { const m = MAP[b.dataset.m] ? b.dataset.m : 'asosiy'; E = { _new: true, id: newId(), map: m, ord: nextOrd(m), title: 'Yangi bekat', hero: MAP[m].hero, icon: 'nota', color: MAP[m].color, active: true, speech: ['Salom, bolajonlar!'], tasks: [] }; render(); },
  stEdit: b => { const s = S.stations.find(x => x.id === b.dataset.id); if (s) { E = JSON.parse(JSON.stringify(s)); render(); } },
  stToggle: async b => { const s = S.stations.find(x => x.id === b.dataset.id); if (s && await saveStation({ ...s, active: s.active === false })) reload(); },
  stDel: async b => {
    const s = S.stations.find(x => x.id === b.dataset.id);
    if (!s || !await ask(`«${s.title}» bekati va unga tegishli barcha natijalar oʻchirilsinmi? Faqat yashirish uchun «Yashirish» tugmasidan foydalaning.`)) return;
    const { error } = await sb.from('stations').delete().eq('id', s.id); if (error) return toast(errText(error)); reload();
  },
  stMove: async b => {
    const s0 = S.stations.find(x => x.id === b.dataset.id); if (!s0) return;
    const L = allSt().filter(x => mapOf(x) === mapOf(s0)), i = L.findIndex(x => x.id === s0.id), j = i + +b.dataset.d; if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    const { error } = await sb.from('stations').upsert(L.map((s, k) => stRow({ ...s, ord: k + 1 }))); if (error) return toast(errText(error)); reload();
  },
  edCancel: () => { E = null; render(); },
  edSave: async () => {
    const tasks = (E.tasks || []).map(t => cleanTask(t, t.type)), bad = tasks.findIndex(t => !t);
    if (bad >= 0) return toast(`${bad + 1}-topshiriq toʻliq emas: matn, kamida 2 ta variant/rasm va toʻgʻri javob boʻlishi kerak.`);
    if (!String(E.title || '').trim()) return toast('Bekat nomini yozing.');
    // boshqa sayohatga koʻchirilgan bekat oʻsha xaritaning oxiriga qoʻyiladi
    const orig = S.stations.find(x => x.id === E.id);
    if (orig && mapOf(orig) !== mapOf(E)) E.ord = nextOrd(mapOf(E));
    if (await saveStation({ ...E, title: E.title.trim(), speech: (E.speech || []).filter(Boolean), tasks })) { E = null; S.tab = 'bekatlar'; history.replaceState(null, '', '#bekatlar'); reload(); }
  },
  edAdd: b => {
    const NEW = {
      sort: { type: 'sort', q: 'Faqat musiqiy tovushlarni tanla', items: [{ s: 'dutor', l: 'Dutor', ok: true }, { s: 'ari', l: 'Ari', ok: false }] },
      quiz: { type: 'quiz', q: 'Savol matni', opts: ['Birinchi variant', 'Ikkinchi variant'], a: 0 },
      rhythm: { type: 'rhythm', q: 'Ritmni takrorla', p: 'q q Q' },
      match: { type: 'match', q: 'Ovozi bir xil kartochkalarni top', items: ['dutor', 'doira', 'nay'] },
      seq: { type: 'seq', q: 'Cholgʻular qaysi tartibda chaldi?', items: ['doira', 'nay', 'dutor'] },
      tf: { type: 'tf', q: 'Doira — zarbli cholgʻu.', a: true, s: 'doira' },
      inst: { type: 'inst', q: 'Qaysi cholgʻu chalyapti?', s: 'rubob', opts: ['dutor', 'rubob', 'nay'] },
      echo: { type: 'echo', q: 'Kuyni tinglang va takrorlang', inst: 'dutor', notes: [0, 2, 4] },
      note: { type: 'note', q: 'Bu qaysi nota?', notes: [0, 2, 4] },
      cmp: { type: 'cmp', q: 'Qaysi ovoz balandroq?', k: 'high', n: 4, need: 3, inst: 'fortepiano' },
      beat: { type: 'beat', q: 'Zarbni ushlang', bpm: 90, n: 8, need: 0.75, inst: 'doira' },
      play: { type: 'play', q: 'Fortepianoda «Yulduzcha»ni chaling', inst: 'fortepiano', song: 'yulduzcha', len: 7, miss: 2 },
      blitz: { type: 'blitz', q: 'Cholgʻuni tez toping!', items: ['dutor', 'doira', 'nay', 'karnay'], sec: 8, need: 3 }
    };
    if (NEW[b.dataset.t]) E.tasks.push(JSON.parse(JSON.stringify(NEW[b.dataset.t]))); render();
  },
  stAiOpen: () => {
    modal(`<h2>AI bilan yangi bekat</h2><p class="mut">Kontent agenti mavzu boʻyicha qahramon, qisqa hikoya va aralash oʻyinlardan iborat bekat qoralamasini tayyorlaydi. Siz tekshirib, tuzatib saqlaysiz.</p>
    <label class="f">Mavzu yoki gʻoya<textarea id="sTopic" maxlength="500" placeholder="masalan: Navroʻz bayrami qoʻshiqlari, karnay-surnay, sumalak sayli"></textarea></label>
    <label class="f">Topshiriqlar soni<input type="number" id="sN" min="2" max="8" value="5"></label>
    <fieldset class="f"><legend>Oʻyin turlari</legend><div class="row">${Object.entries(TYPES).map(([k, n]) => `<label class="ck"><input type="checkbox" class="sType" value="${k}" checked>${esc(n)}</label>`).join('')}</div></fieldset>
    <div class="row"><button class="btn ai-b" data-act="stAiRun">✨ Yaratish</button><button class="btn ghost" data-act="close">Yopish</button></div><div id="sOut"></div>`);
  },
  stAiRun: async b => {
    const out = $('#sOut'); b.disabled = true; out.innerHTML = '<p class="mut">AI bekat tayyorlayapti… (bir daqiqagacha)</p>';
    try {
      const types = [...document.querySelectorAll('.sType:checked')].map(x => x.value);
      const { station } = await callAI('station', { topic: $('#sTopic').value.trim(), n: +$('#sN').value || 5, types });
      if (!station) throw { code: 'invalid_json' };
      E = { ...station, _new: true, _ai: true, id: newId(), map: 'asosiy', ord: nextOrd('asosiy'), active: false };
      close(); S.tab = 'bekatlar'; render();
    } catch (e) { if (out.isConnected) out.innerHTML = `<p class="note">${esc(aiMsg(e))}</p>`; } finally { b.disabled = false; }
  },
  aiReport: async b => {
    const s = S.students.find(x => x.id === b.dataset.id); if (!s) return;
    modal(`<h2>${esc(s.name)}: murabbiy hisoboti</h2><div class="aibox" id="rOut">AI tayyorlayapti…</div><div class="row"><button class="btn ghost sm" id="rCopy" data-act="copy" data-t="" hidden>Nusxalash</button><button class="btn ghost" data-act="close">Yopish</button></div><p class="mut small">AI ga faqat raqamlar yuboriladi, bolaning ismi emas.</p>`);
    try {
      const { text } = await callAI('report', { student: s.id, audience: 'teacher' });
      const o = $('#rOut'), c = $('#rCopy'); if (o) o.textContent = text; if (c) { c.dataset.t = text; c.hidden = false; }
    } catch (e) { const o = $('#rOut'); if (o) o.textContent = aiMsg(e); }
  },
  actCsv: () => {
    const ids = new Set(kids().map(s => s.id)), nm = id => S.students.find(s => s.id === id), byId = Object.fromEntries(S.stations.map(s => [s.id, s]));
    const rows = [['Vaqt', 'Bola', 'Guruh', 'Bekat', 'Topshiriq', 'Turi', 'Mezon', 'Natija %', 'Vaqt (soniya)']];
    S.act.filter(a => ids.has(a.student)).forEach(a => {
      const st = byId[a.station], t = st?.tasks?.[a.i], k = nm(a.student);
      rows.push([fdt(a.at), k?.name || '', gname(k?.group_id), st?.title || a.station, t?.q || `${a.i + 1}-topshiriq`, TYPES[a.type] || a.type, taskCrit(t || { type: a.type }).toUpperCase(), Math.round(a.score * 100), Math.round((a.ms || 0) / 1000)]);
    });
    downloadCsv(`urinishlar-jurnali-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  },
  edDel: b => { E.tasks.splice(+b.dataset.i, 1); render(); },
  edMove: b => { const i = +b.dataset.i, j = i + +b.dataset.d; [E.tasks[i], E.tasks[j]] = [E.tasks[j], E.tasks[i]]; render(); },
  edAddItem: b => { E.tasks[+b.dataset.i].items.push({ s: 'doira', l: 'Doira', ok: true }); render(); },
  edDelItem: b => { E.tasks[+b.dataset.i].items.splice(+b.dataset.j, 1); render(); },
  genOpen: () => {
    GEN = [];
    modal(`<h2>AI bilan topshiriq yaratish</h2><label class="f">Mavzu yoki gʻoya<textarea id="gTopic" maxlength="500" placeholder="masalan: Navroʻz qoʻshiqlari, karnay va surnay, alla"></textarea></label>
    <div class="fgrid"><label class="f">Turi<select id="gType">${opt(Object.fromEntries(Object.entries(TYPES).filter(([k]) => k !== 'play')), 'quiz')}</select></label><label class="f">Soni<input type="number" id="gN" min="1" max="5" value="3"></label></div>
    <div class="row"><button class="btn ai-b" data-act="genRun">✨ Yaratish</button><button class="btn ghost" data-act="close">Yopish</button></div><div id="gOut"></div>`);
  },
  genRun: async b => {
    const out = $('#gOut'); b.disabled = true; out.innerHTML = '<p class="mut">AI topshiriqlar tayyorlayapti…</p>';
    try {
      const { tasks } = await callAI('gen', { topic: $('#gTopic').value.trim(), type: $('#gType').value, n: +$('#gN').value || 3 });
      GEN = (tasks || []).map(t => cleanTask(t, t.type)).filter(Boolean);
      out.innerHTML = GEN.length ? `<p class="mut small">Keraklilarini belgilang. Qoʻshilgach, ularni tekshirib, «Saqlash»ni bosing.</p><div class="gen">${GEN.map((t, i) => `<label><input type="checkbox" data-g="${i}" checked><span>${esc(taskSummary(t))}</span></label>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn tq" data-act="genAdd">Tanlanganlarni qoʻshish</button></div>` : `<p class="note">${esc(aiMsg({ code: 'invalid_json' }))}</p>`;
    } catch (e) { out.innerHTML = `<p class="note">${esc(aiMsg(e))}</p>`; } finally { b.disabled = false; }
  },
  genAdd: () => { if (!E) return; document.querySelectorAll('[data-g]').forEach(x => { if (x.checked && GEN[+x.dataset.g]) E.tasks.push(GEN[+x.dataset.g]); }); GEN = []; close(); render(); },
  seed: async () => {
    if (!await ask(`Namunaviy ${DEF.length + DEF_MAPS.length} ta bekat (asosiy xarita va ${MAPS.length - 1} ta sayohat) qayta yuklansinmi? Shu nomdagi bekatlardagi oʻzgarishlar yoʻqoladi.`, 'Ha, yuklash')) return;
    const { error } = await sb.from('stations').upsert([...DEF, ...DEF_MAPS].map(stRow)); if (error) return toast(errText(error)); toast('Namunaviy bekatlar tiklandi.'); reload();
  }
};
Object.assign(ACT, LACT);
initLearn({ S, render: () => render(), isAdmin });
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = ACT[b.dataset.act]; if (f) f(b, e); });
document.addEventListener('input', e => {
  const x = e.target; if (!E || !x.dataset.k) return;
  let v = x.type === 'checkbox' ? x.checked : x.value;
  if (x.dataset.lines) v = v.split('\n').map(s => s.trim()).filter((s, i, a) => s || i < a.length - 1);
  if (x.dataset.num) v = Math.max(0, (+v || 1) - 1);
  if (x.dataset.int) v = Math.round(+v || 0);
  if (x.dataset.pct) v = Math.round(+v || 75) / 100;
  if (x.dataset.bool) v = v === '1';
  if (x.dataset.deg) v = parseDeg(v, +x.dataset.deg);
  setPath(E, x.dataset.k, v);
});
document.addEventListener('change', async e => {
  const x = e.target;
  if (x.id === 'gf') { S.gf = x.value; render(); return; }
  if (x.id === 'rxNames') { S.rxNames = x.checked; return; }
  if (x.dataset.qs && S.rxQuick) { (S.rxEdit[qKey(x.dataset.qs, S.rxQuick)] ||= {})[x.dataset.qc] = +x.value; quickMark(x.dataset.qs); return; }
  if (x.dataset.cohort) {
    const g = S.groups.find(y => y.id === x.dataset.cohort); if (!g) return;
    const { error } = await sb.from('groups').update({ cohort: x.value || null }).eq('id', g.id);
    if (error) { x.value = g.cohort || ''; return toast(errText(error)); }
    g.cohort = x.value || null; toast('Saqlandi.'); render(); return;
  }
  if (E && x.dataset.act2 === 'instr') {
    const t = E.tasks[+x.dataset.i]; if (!t) return;
    t.items = INSTR.filter(k => (k === x.value ? x.checked : (t.items || []).includes(k)));
    return;
  }
  if (E && x.dataset.act2 === 'bzi') {
    const t = E.tasks[+x.dataset.i]; if (!t) return;
    t.items = Object.keys(INST_ALL).filter(k => (k === x.value ? x.checked : (t.items || []).includes(k))).slice(0, 8);
    return;
  }
  if (E && x.dataset.act2 === 'iopt') {
    const t = E.tasks[+x.dataset.i]; if (!t) return;
    t.opts = Object.keys(INST_NAME).filter(k => (k === x.value ? x.checked : (t.opts || []).includes(k)));
    return;
  }
  if (E && x.dataset.lines) setPath(E, x.dataset.k, x.value.split('\n').map(s => s.trim()).filter(Boolean));
  if (x.dataset.act2 === 'role') {
    const u = S.users.find(y => y.id === x.dataset.id);
    if (x.value === 'admin' && !await ask(`${u?.full_name} administrator qilinsinmi? U barcha maʼlumotlarni koʻradi va boshqaradi.`, 'Ha, tayinlash')) { x.value = u.role; return; }
    const { error } = await sb.rpc('admin_set_user', { target: x.dataset.id, new_role: x.value }); if (error) { toast(errText(error)); x.value = u.role; return; } reload();
  }
});
document.addEventListener('submit', async e => {
  const f = e.target, fd = new FormData(f), id = f.id;
  const handlers = {
    gNew: async () => { const { error } = await sb.from('groups').insert({ teacher_id: S.user.id, name: fd.get('n').trim() }); if (error) return toast(errText(error)); reload(); },
    kidsF: async () => {
      const gid = f.dataset.g, have = new Set(S.students.filter(s => s.group_id === gid).map(s => s.name.toLowerCase()));
      const all = parseNames(fd.get('t')), names = all.filter(n => !have.has(n.toLowerCase()));
      if (!names.length) return toast(all.length ? 'Bu bolalar guruhda allaqachon bor.' : 'Roʻyxat boʻsh. Har bir qatorga bitta ism yozing.');
      if (names.length > 60) return toast('Bir martada koʻpi bilan 60 ta bola qoʻshish mumkin.');
      const av = groupAvatars(gid, names.length);
      const { error } = await sb.from('students').insert(names.map((name, i) => ({ group_id: gid, name, avatar: av[i] })));
      if (error) return toast(errText(error));
      close(); await reload();
      toast(`${names.length} ta bola qoʻshildi.${all.length > names.length ? ` ${all.length - names.length} tasi guruhda allaqachon bor edi.` : ''}`);
    },
    gRenF: async () => { const { error } = await sb.from('groups').update({ name: fd.get('n').trim() }).eq('id', f.dataset.id); if (error) return toast(errText(error)); close(); reload(); },
    stuF: async () => { const { error } = await sb.from('students').update({ name: fd.get('n').trim(), group_id: fd.get('g'), avatar: fd.get('a') || 'nota' }).eq('id', f.dataset.id); if (error) return toast(errText(error)); close(); reload(); },
    setF: async () => { const { error } = await sb.from('settings').update({ lock: fd.get('lock') === 'on', extra_maps: fd.get('extra_maps') === 'on', welcome: String(fd.get('welcome') || '').trim(), updated_at: new Date().toISOString() }).eq('id', 1); if (error) return toast(errText(error)); toast('Sozlamalar saqlandi.'); reload(); },
    pilotF: async () => {
      const raw = Object.fromEntries(['start', 'end', ...PILOT_PHASES].map(k => [k, String(fd.get(k) || '')]));
      raw.minWeekly = Number(fd.get('minWeekly'));
      const bad = validatePilot(raw); if (bad) return toast(bad);
      const pilot = normPilot(raw), contact = normContact({ researcher: fd.get('researcher'), phone: fd.get('phone') }), now = new Date().toISOString();
      const { data, error } = await sb.from('settings').update({ pilot, updated_at: now }).eq('id', 1).select('pilot');
      if (error) return toast(errText(error));
      if (!data?.length) return toast('Saqlanmadi: pilot sanalarini faqat administrator oʻzgartira oladi.');
      S.pilot = normPilot(data[0].pilot); S.pilotEdit = false;
      const rc = await sb.from('research_contact').update({ ...contact, updated_at: now }).eq('id', 1).select('researcher, phone');
      if (!rc.error && rc.data?.length) S.contact = normContact(rc.data[0]);
      render(); toast(rc.error || !rc.data?.length ? 'Pilot rejasi saqlandi, lekin tadqiqotchi maʼlumotlari saqlanmadi.' : 'Pilot rejasi saqlandi.');
    },
    profF: async () => { const { error } = await sb.from('profiles').update({ full_name: fd.get('full_name').trim(), organization: fd.get('organization').trim() || null }).eq('id', S.user.id); if (error) return toast(errText(error)); S.prof = await getProfile(S.user.id); toast('Saqlandi.'); render(); },
    pwF: async () => { const { error } = await sb.auth.updateUser({ password: fd.get('password') }); if (error) return toast(errText(error)); f.reset(); toast('Parol almashtirildi.'); }
  };
  if (f.classList.contains('addkid')) {
    e.preventDefault();
    const gid = f.dataset.g, [avatar] = groupAvatars(gid, 1);
    const { error } = await sb.from('students').insert({ group_id: gid, name: fd.get('n').trim(), avatar }); if (error) return toast(errText(error));
    reload(); return;
  }
  if (handlers[id]) { e.preventDefault(); const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true; try { await handlers[id](); } finally { if (btn) btn.disabled = false; } }
});

/* ---------- yoʻnalish va kirish ---------- */
function route() { const h = location.hash.slice(1); if (h && h !== S.tab) { if (S.tab === 'organish') learnLeave(); S.tab = h; E = null; } if (S.prof) render(); }
addEventListener('hashchange', route);
addEventListener('focus', () => { if (S.prof && !E && Date.now() - S.loadedAt > 60000 && !document.querySelector('.ov')) reload(); });

async function enter(session) {
  S.user = session.user;
  const prof = await getProfile(S.user.id).catch(() => null);
  if (!prof) { root.innerHTML = '<p class="note band">Profil topilmadi. Administratorga murojaat qiling.</p>'; return; }
  if (MODE === 'admin' && prof.role !== 'admin') {
    const [href, label] = prof.role === 'parent' ? ['ota-ona.html', 'Ota-onalar kabineti'] : ['admin.html', 'Pedagog paneli'];
    root.innerHTML = `<div class="auth"><div class="auth-card card" style="grid-column:1/-1;max-width:560px;margin:auto"><h2>Bu sahifa faqat administrator uchun</h2><p>Siz ${prof.role === 'parent' ? 'ota-ona' : 'pedagog'} sifatida kirgansiz.</p><div class="row"><a class="btn tq" href="${page(href)}">${label} →</a><button class="btn ghost" data-act="signOut">Chiqish</button></div></div></div>`;
    return;
  }
  if (prof.role === 'parent') {
    root.innerHTML = `<div class="auth"><div class="auth-card card" style="grid-column:1/-1;max-width:560px;margin:auto"><h2>Bu pedagoglar paneli</h2><p>Siz ota-ona sifatida roʻyxatdan oʻtgansiz. Farzandingiz natijalari ota-onalar kabinetida.</p><div class="row"><a class="btn tq" href="${page('ota-ona.html')}">Ota-onalar kabineti →</a><button class="btn ghost" data-act="signOut">Chiqish</button></div></div></div>`;
    return;
  }
  if (prof.status !== 'active') return statusScreen(root, prof, async () => { await sb.auth.signOut(); location.reload(); });
  S.prof = prof; S.tab = location.hash.slice(1) || HOME_TAB;
  root.innerHTML = '<p class="band">Yuklanmoqda…</p>';
  await reload();
}

async function boot() {
  if (!configured) { root.innerHTML = '<div class="band"><p class="note">Server sozlanmagan: <code>.env</code> faylida VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY koʻrsatilishi kerak (README ga qarang).</p></div>'; return; }
  let recovering = false;
  sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; mountAuth(root, { role: 'teacher', mode: 'recovery', onSignedIn: s => enter(s) }); } });
  const { data: { session } } = await sb.auth.getSession();
  if (recovering) return;
  if (session && !session.user.is_anonymous) return enter(session);
  mountAuth(root, { role: MODE, onSignedIn: s => enter(s) });
}
boot();
