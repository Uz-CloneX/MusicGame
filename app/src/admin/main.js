// Pedagog va administrator paneli. admin.html: pedagoglar (administrator ham kira oladi);
// administrator.html: faqat administrator, login bilan kiriladi (body data-mode="admin").
// Pedagog: oʻz guruhlari, bolalari, natijalar, baholash. Administrator: barcha guruhlar,
// foydalanuvchilarni tasdiqlash, bekatlar (kontent) va sozlamalar. Ruxsatlarni RLS taʼminlaydi.
import { inject } from '@vercel/analytics';
import '../styles/app.css';
import { sb, configured, mapResult, getProfile, loadStations, loadSettings } from '../lib/supabase.js';
import { $, esc, modal, close, ask, toast, page, errText, fdt, fdShort, p2, downloadCsv } from '../lib/util.js';
import { SND, HER, CRIT, LV, DEF, WELCOME, starsOf, AVATARS, PIN_ICONS, toks, RTOK, cleanTask } from '../lib/content.js';
import { IC, icon, STAR, LOGO } from '../lib/art.js';
import { aiEnabled, callAI, aiMsg } from '../lib/ai.js';
import { mountAuth, statusScreen } from '../lib/auth.js';

// Initialize Vercel Web Analytics
inject();

const root = document.getElementById('root');
const MODE = document.body.dataset.mode === 'admin' ? 'admin' : 'teacher';
const HOME_TAB = MODE === 'admin' ? 'foydalanuvchilar' : 'stat';
const S = {
  user: null, prof: null, stations: [], groups: [], students: [], results: [], parents: [], users: [], set: {},
  tab: 'stat', gf: '', ai: { g: '', gKey: null, gBusy: false }, loadedAt: 0
};
let E = null, GEN = [];
const isAdmin = () => S.prof?.role === 'admin';

/* ---------- maʼlumotlar ---------- */
async function load() {
  const q = [
    loadStations({ all: isAdmin() }),
    sb.from('groups').select('id, name, join_code, teacher_id, created_at, profiles(full_name)').order('name'),
    sb.from('students').select('id, group_id, name, avatar, has_pin, assess, note, assessed_at, created_at').order('name'),
    sb.from('results').select('*'),
    sb.from('student_parents').select('student_id, parent_id, profiles(full_name)')
  ];
  if (isAdmin()) q.push(loadSettings(), sb.rpc('admin_list_users'));
  const [st, g, s, r, sp, set, users] = await Promise.all(q);
  for (const x of [g, s, r, sp, users]) if (x?.error) throw x.error;
  S.stations = st; S.groups = g.data || []; S.students = s.data || []; S.results = (r.data || []).map(mapResult);
  S.parents = sp.data || [];
  if (isAdmin()) { S.set = set || {}; S.users = users.data || []; }
  S.loadedAt = Date.now();
}
async function reload() { try { await load(); } catch (e) { toast(errText(e)); } render(); }

const active = () => S.stations.filter(s => s.active !== false).sort((a, b) => (a.ord || 0) - (b.ord || 0));
const allSt = () => S.stations.slice().sort((a, b) => (a.ord || 0) - (b.ord || 0));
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
  const work = [['stat', 'Statistika'], ['nazorat', 'Nazorat'], ['guruhlar', 'Guruhlar va bolalar'], ['baho', 'Baholash']];
  const adm = isAdmin() ? [['foydalanuvchilar', 'Foydalanuvchilar'], ['bekatlar', 'Bekatlar'], ['sozlamalar', 'Sozlamalar']] : [];
  // administrator sahifasida boshqaruv boʻlimlari birinchi turadi
  return [...(MODE === 'admin' ? [...adm, ...work] : [...work, ...adm]), ['profil', 'Profil']];
};
function render() {
  const T = TABS(), tabs = Object.fromEntries(T);
  if (!tabs[S.tab]) S.tab = HOME_TAB;
  const pend = S.users.filter(u => u.status === 'pending').length;
  const body = E ? vEditor() : { stat: aStat, nazorat: aMonitor, guruhlar: aGroups, baho: aJournal, foydalanuvchilar: aUsers, bekatlar: aStations, sozlamalar: aSettings, profil: aProfile }[S.tab]();
  root.innerHTML = `<div class="adm-shell"><aside class="side"><div class="slogo">${LOGO.replace('<svg ', '<svg width="40" height="40" ')}<span>${isAdmin() ? 'Administrator' : 'Pedagog paneli'}<small>${esc(S.prof.full_name)}</small></span></div>
  <nav aria-label="Panel boʻlimlari">${T.map(([k, n]) => `<a href="#${k}" ${k === S.tab ? 'aria-current="page"' : ''}>${n}${k === 'foydalanuvchilar' && pend ? ` <span class="badge">${pend}</span>` : ''}</a>`).join('')}</nav>
  <a class="back" href="${page('')}">← Oʻyinga oʻtish</a></aside>
  <main class="amain" id="main"><div class="row" style="justify-content:space-between;margin-bottom:18px"><h1>${E ? (E._new ? 'Yangi bekat' : 'Bekatni tahrirlash') : tabs[S.tab]}</h1>${E ? '' : '<button class="btn ghost sm" data-act="reload" aria-label="Maʼlumotlarni yangilash">↻ Yangilash</button>'}</div>${body}</main></div>`;
}

/* ---------- diagrammalar ---------- */
function hbars(rows, max = 100, unit = '%') {
  return rows.length ? `<div class="hb">${rows.map(r => `<div class="hbr" title="${esc(r.l)}: ${r.v}${unit}${r.sub ? ' · ' + esc(r.sub) : ''}"><span class="hbl">${esc(r.l)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><span class="hbt"><i style="width:${max ? Math.min(100, r.v / max * 100) : 0}%"></i></span><b class="hbv">${r.v}${unit}</b></div>`).join('')}</div>` : '<p class="mut">Hali maʼlumot yoʻq.</p>';
}
const gsel = () => `<label class="f" style="max-width:320px;margin-bottom:16px">Guruh<select id="gf"><option value="">Barcha guruhlar</option>${S.groups.map(g => `<option value="${esc(g.id)}" ${g.id === gfil() ? 'selected' : ''}>${esc(g.name)}${isAdmin() && g.profiles ? ` — ${esc(g.profiles.full_name)}` : ''}</option>`).join('')}</select></label>`;

/* ---------- statistika ---------- */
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
  const aiCard = aiEnabled ? `<div class="card" style="margin-bottom:16px;display:grid;gap:10px"><div class="row" style="justify-content:space-between"><h3>Claude xulosasi</h3><button class="btn ai-b sm" data-act="aiGroup" ${A.gBusy ? 'disabled' : ''}>✨ ${key ? 'Guruh' : 'Barcha guruhlar'} boʻyicha xulosa</button></div><div class="aibox" id="aiG" ${A.g && A.gKey === key ? '' : 'hidden'}>${esc(A.g)}</div><p class="mut small" style="margin:0">Claude'ga faqat umumlashtirilgan raqamlar yuboriladi, bolalarning ismlari emas.</p></div>` : '';
  return gsel() + aiCard + `<div class="kpis"><div class="kpi"><b>${K.length}</b>bola roʻyxatda</div><div class="kpi"><b>${played.length}</b>oʻynagan</div><div class="kpi"><b>${full}</b>barcha bekatni tugatgan</div><div class="kpi"><b>${tries}</b>jami urinish</div><div class="kpi"><b>${avg}%</b>oʻrtacha natija</div><div class="kpi"><b>${asd.length}</b>pedagog baholagan</div></div>
  <div class="panels"><div class="card"><h3>Bekatlar boʻyicha oʻrtacha natija</h3><p class="mut small">Har bekatdagi eng yaxshi natijalarning oʻrtachasi</p>${hbars(perSt)}</div>
  <div class="card"><h3>Eng qiyin topshiriqlar</h3><p class="mut small">Toʻgʻri bajarilish ulushi eng past boʻlgan 6 ta topshiriq</p>${hbars(tk.slice(0, 6))}</div>
  <div class="card"><h3>Faollik: soʻnggi 14 kun</h3><p class="mut small">Kunlik bekat oʻtishlar soni</p><div class="cols">${days.map(x => `<div title="${p2(x.d.getDate())}.${p2(x.d.getMonth() + 1)}: ${x.n} ta"><em>${x.n || ''}</em><i style="height:${x.n / dm * 100}%"></i></div>`).join('')}</div><div class="cl">${days.map((x, i) => `<span>${i % 2 ? '' : p2(x.d.getDate())}</span>`).join('')}</div></div>
  <div class="card"><h3>Yulduzlar taqsimoti</h3><p class="mut small">90%+ — 3, 60%+ — 2, qolgani — 1 yulduz</p>${hbars(st, Math.max(1, ...st.map(x => x.v)), ' ta')}</div></div>
  <div class="card" style="margin-top:16px"><h3>Guruhlar kesimida</h3><div class="scroll"><table class="stack"><thead><tr><th>Guruh</th><th>Bolalar</th><th>Oʻynagan</th><th>Tugatgan</th><th>Oʻrtacha natija</th></tr></thead><tbody>${G.map(x => `<tr><td><b>${esc(x.g)}</b></td><td class="n">${x.n}</td><td class="n">${x.pl}</td><td class="n">${x.full}</td><td class="n">${x.avg}%</td></tr>`).join('') || '<tr><td colspan="5" class="mut">Guruhlar yoʻq</td></tr>'}</tbody></table></div></div>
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
    <form class="row addkid" data-g="${esc(g.id)}" style="margin-top:12px"><input type="text" name="n" required maxlength="80" placeholder="Bolaning ismi" aria-label="Bolaning ismi" style="max-width:320px"><button class="btn tq sm">+ Bola qoʻshish</button>
    <span style="margin-left:auto" class="row"><button class="btn ghost sm" type="button" data-act="gRename" data-id="${esc(g.id)}">Nomini oʻzgartirish</button><button class="btn pom sm" type="button" data-act="gDel" data-id="${esc(g.id)}">Guruhni oʻchirish</button></span></form></section>`;
  };
  return `<form class="card row" id="gNew" style="margin-bottom:16px"><label class="f" style="flex:1 1 260px">Yangi guruh nomi<input type="text" name="n" required maxlength="80" placeholder="masalan: Tayyorlov guruhi «Lola»"></label><button class="btn tq" style="align-self:end">Guruh ochish</button></form>
  <p class="mut small">Bolalar oʻyinga <b>guruh kodi</b> bilan kiradi: kodni terib, oʻz rasmini tanlaydi. Xohlasangiz, har bir bolaga 4 ta rasmdan iborat parol qoʻying. <b>Ota-ona kodi</b> esa ota-onaga farzandining natijalarini koʻrish uchun beriladi.</p>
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
  <fieldset class="avpick"><legend>Rasm (bola oʻzini shu rasm orqali topadi)</legend>${AVATARS.map(a => `<label><input type="radio" name="a" value="${a}" ${a === s.avatar ? 'checked' : ''}>${icon(a, '')}</label>`).join('')}</fieldset>
  <div class="row"><button class="btn tq">Saqlash</button><button class="btn ghost" type="button" data-act="close">Bekor qilish</button></div></form>`);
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
  ${CRIT.map(([k, n]) => `<label class="f">${n}<select data-c="${k}"><option value="">— tanlang —</option>${[1, 2, 3].map(v => `<option value="${v}" ${+a[k] === v ? 'selected' : ''}>${LV[v]}</option>`).join('')}</select></label>`).join('')}
  ${aiEnabled ? `<div class="ai"><div class="row"><button class="btn ai-b sm" data-act="aiKid" data-id="${esc(id)}">✨ Claude tahlili</button><span class="mut small">Claude'ga natijalar va baholar yuboriladi, bolaning ismi emas.</span></div><div class="aibox" id="aiOut" hidden></div><div><button class="btn ghost sm" id="aiUse" data-act="aiUse" hidden>Izohga qoʻshish</button></div></div>` : ''}
  <label class="f">Izoh (ota-onaga ham koʻrinadi)<textarea id="anote" maxlength="4000">${esc(s.note || '')}</textarea></label>${s.assessed_at ? `<p class="mut small">Oxirgi baholash: ${fdt(s.assessed_at)}</p>` : ''}<div class="row"><button class="btn tq" data-act="assessSave" data-id="${esc(id)}">Saqlash</button><button class="btn ghost" data-act="close">Yopish</button></div>`);
}
const readAssess = () => { const a = {}; document.querySelectorAll('.modal select[data-c]').forEach(x => { if (x.value) a[x.dataset.c] = +x.value; }); return a; };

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
  const L = allSt();
  return `<div class="row" style="justify-content:space-between;margin-bottom:12px"><p class="mut">Bekatlarni qoʻshing, tartibini oʻzgartiring, yashiring yoki tahrirlang. Oʻyinda faqat «faol» bekatlar koʻrinadi.</p><button class="btn tq" data-act="stNew">+ Yangi bekat</button></div>
  <div class="sl">${L.map((s, i, a) => `<div class="si ${s.active === false ? 'off' : ''}"><span class="dot" style="--c:${esc(s.color)}">${icon(IC[s.icon] ? s.icon : 'nota', '')}</span><div class="grow"><b>${i + 1}. ${esc(s.title)}</b><div class="mut small">${(s.tasks || []).length} ta topshiriq · ${esc(HER[s.hero]?.n || '')} ${s.active === false ? '· yashirin' : ''}</div></div>
  <button class="btn ghost sm" data-act="stMove" data-id="${esc(s.id)}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button class="btn ghost sm" data-act="stMove" data-id="${esc(s.id)}" data-d="1" ${i < a.length - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button>
  <button class="btn ghost sm" data-act="stToggle" data-id="${esc(s.id)}">${s.active === false ? 'Faollashtirish' : 'Yashirish'}</button><button class="btn sm" data-act="stEdit" data-id="${esc(s.id)}">Tahrirlash</button><button class="btn pom sm" data-act="stDel" data-id="${esc(s.id)}">Oʻchirish</button></div>`).join('') || '<p class="note">Bekatlar yoʻq. «Sozlamalar» boʻlimida namunaviy bekatlarni tiklang.</p>'}</div>`;
}
const opt = (obj, v) => Object.entries(obj).map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
const TT = { sort: 'Tovush saralash', quiz: 'Savol (variantli)', rhythm: 'Ritm' };
function vEditor() {
  const e = E;
  let h = `<div class="card"><div class="row" style="justify-content:space-between"><span class="mut">Oʻzgarishlar «Saqlash» bosilgach oʻyinda koʻrinadi</span><div class="row"><button class="btn ghost sm" data-act="edCancel">Bekor qilish</button><button class="btn tq sm" data-act="edSave">Saqlash</button></div></div>
  <div class="fgrid" style="margin-top:14px"><label class="f">Bekat nomi<input type="text" data-k="title" maxlength="80" value="${esc(e.title)}"></label><label class="f">Qahramon<select data-k="hero">${opt(Object.fromEntries(Object.entries(HER).map(([k, v]) => [k, v.n])), e.hero)}</select></label>
  <label class="f">Belgi<select data-k="icon">${opt(Object.fromEntries(Object.keys(IC).map(k => [k, SND[k] || { nota: 'Nota', tarvuz: 'Tarvuz', sandiq: 'Sandiq' }[k] || k])), e.icon)}</select></label><label class="f">Rang<input type="color" data-k="color" value="${esc(e.color)}" style="min-height:44px;width:100%"></label></div>
  <label class="f" style="margin-top:12px">Qahramon soʻzlari (har qator — alohida pufakcha)<textarea data-k="speech" data-lines="1">${esc((e.speech || []).join('\n'))}</textarea></label>
  <h3 style="margin-top:18px">Topshiriqlar</h3>`;
  (e.tasks || []).forEach((t, i) => {
    h += `<div class="tbox"><div class="row" style="justify-content:space-between"><b>${i + 1}. ${TT[t.type]}</b><div class="row"><button class="btn ghost sm" data-act="edMove" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button class="btn ghost sm" data-act="edMove" data-i="${i}" data-d="1" ${i < e.tasks.length - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button><button class="btn pom sm" data-act="edDel" data-i="${i}">Oʻchirish</button></div></div>
    <label class="f">Topshiriq matni<input type="text" data-k="tasks.${i}.q" maxlength="200" value="${esc(t.q)}"></label>`;
    if (t.type === 'sort') h += (t.items || []).map((x, j) => `<div class="irow"><select data-k="tasks.${i}.items.${j}.s" aria-label="Tovush">${opt(SND, x.s)}</select><input type="text" data-k="tasks.${i}.items.${j}.l" value="${esc(x.l)}" aria-label="Nomi"><label class="ck"><input type="checkbox" data-k="tasks.${i}.items.${j}.ok" ${x.ok ? 'checked' : ''}>toʻgʻri</label><button class="btn ghost sm" data-act="edDelItem" data-i="${i}" data-j="${j}" aria-label="Qatorni oʻchirish">✕</button></div>`).join('') + `<button class="btn ghost sm" data-act="edAddItem" data-i="${i}" ${(t.items || []).length >= 8 ? 'disabled' : ''}>+ Rasm qoʻshish</button>`;
    else if (t.type === 'quiz') h += `<div class="fgrid"><label class="f">Tovush (ixtiyoriy)<select data-k="tasks.${i}.s"><option value="">— tovushsiz —</option>${opt(SND, t.s)}</select></label><label class="f">Toʻgʻri javob raqami<input type="number" min="1" max="${(t.opts || []).length || 1}" data-k="tasks.${i}.a" data-num="1" value="${(+t.a || 0) + 1}"></label></div><label class="f">Variantlar (har qator — bitta variant, 2–4 ta)<textarea data-k="tasks.${i}.opts" data-lines="1">${esc((t.opts || []).join('\n'))}</textarea></label>`;
    else h += `<label class="f">Naqsh (q — qisqa qarsak, Q — uzun qarsak, d — qisqa depsinish, D — uzun depsinish; boʻsh joy bilan)<input type="text" data-k="tasks.${i}.p" value="${esc(t.p)}"></label>`;
    h += '</div>';
  });
  return h + `<div class="row" style="margin-top:14px"><button class="btn ghost sm" data-act="edAdd" data-t="sort">+ Tovush saralash</button><button class="btn ghost sm" data-act="edAdd" data-t="quiz">+ Savol</button><button class="btn ghost sm" data-act="edAdd" data-t="rhythm">+ Ritm</button>${aiEnabled ? '<button class="btn ai-b sm" data-act="genOpen">✨ Claude bilan yaratish</button>' : ''}</div></div>`;
}
function taskSummary(t) {
  if (t.type === 'quiz') return `${t.q} — ${t.opts.map((o, i) => (i === t.a ? '✓ ' : '') + o).join(' / ')}${t.s ? ` (tovush: ${SND[t.s]})` : ''}`;
  if (t.type === 'sort') return `${t.q} — ${t.items.map(i => (i.ok ? '✓ ' : '') + i.l).join(', ')}`;
  return `${t.q} — ${toks(t.p).map(k => RTOK[k][2]).join(', ')}`;
}
const stRow = s => ({ id: s.id, ord: s.ord || 0, title: s.title, hero: s.hero, icon: s.icon, color: s.color, active: s.active !== false, speech: s.speech || [], tasks: s.tasks || [], updated_at: new Date().toISOString() });
async function saveStation(s) { const { error } = await sb.from('stations').upsert(stRow(s)); if (error) { toast(errText(error)); return false; } return true; }

function aSettings() {
  const c = S.set || {};
  return `<form class="card" id="setF" style="display:grid;gap:14px;max-width:720px"><label class="ck" style="white-space:normal"><input type="checkbox" name="lock" ${c.lock ? 'checked' : ''}> Bekatlar faqat tartib bilan ochilsin (oldingisini oʻtmaguncha keyingisi yopiq)</label>
  <label class="f">Xaritadagi Azizaning salomi<textarea name="welcome" maxlength="500">${esc(c.welcome || WELCOME)}</textarea></label><div><button class="btn tq">Saqlash</button></div></form>
  <div class="card" style="margin-top:16px;max-width:720px;display:grid;gap:10px"><h3>Namunaviy bekatlar</h3><p class="mut">5 ta namunaviy bekatni qayta yuklash mumkin. Shu nomdagi bekatlar namunaviy holatiga qaytadi, boshqa bekatlarga tegilmaydi.</p><div><button class="btn ghost" data-act="seed">Namunaviy bekatlarni tiklash</button></div></div>`;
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
  reload: () => reload(),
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
    const out = $('#aiOut'), use = $('#aiUse'); b.disabled = true; out.hidden = false; use.hidden = true; out.textContent = 'Claude oʻylayapti…';
    try { const { text } = await callAI('kid', { student: b.dataset.id, assess: readAssess() }); if (out.isConnected) { out.textContent = text; use.hidden = false; } } catch (e) { out.textContent = aiMsg(e); } finally { b.disabled = false; }
  },
  aiUse: () => { const n = $('#anote'), o = $('#aiOut'); if (n && o) n.value = (n.value.trim() ? n.value.trim() + '\n\n' : '') + o.textContent.trim(); },
  aiGroup: async () => {
    const A = S.ai, key = gfil(); if (A.gBusy) return;
    A.gBusy = true; A.gKey = key; A.g = 'Claude oʻylayapti…'; render();
    try { const { text } = await callAI('group', key ? { group: key } : {}); if (A.gKey === key) A.g = text; } catch (e) { if (A.gKey === key) A.g = aiMsg(e); } finally { A.gBusy = false; if (S.tab === 'stat' && !E) render(); }
  },
  csv: () => {
    const L = active(), list = kids();
    const rows = [['Bola', 'Guruh', ...L.map(s => s.title), 'Oʻrtacha %', 'Daraja', ...CRIT.map(c => c[1]), 'Izoh']];
    list.forEach(s => rows.push([s.name, gname(s.group_id), ...L.map(x => { const r = resOf(s.id, x.id); return r ? best(r) : ''; }), avgOf(s.id), LV[levelOf(s.assess)] || '', ...CRIT.map(c => LV[s.assess?.[c[0]]] || ''), s.note || '']));
    downloadCsv(`baholash-jurnali-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  },
  uSet: async b => {
    const u = S.users.find(x => x.id === b.dataset.id); if (!u) return;
    if (b.dataset.s === 'blocked' && !await ask(`${u.full_name} bloklansinmi? U hech qanday maʼlumotni koʻra olmaydi.`, 'Ha, bloklash')) return;
    const { error } = await sb.rpc('admin_set_user', { target: u.id, new_status: b.dataset.s }); if (error) return toast(errText(error)); reload();
  },
  stNew: () => { E = { _new: true, id: newId(), ord: allSt().reduce((m, s) => Math.max(m, s.ord || 0), 0) + 1, title: 'Yangi bekat', hero: 'aziza', icon: 'nota', color: '#e94f8a', active: true, speech: ['Salom, bolajonlar!'], tasks: [] }; render(); },
  stEdit: b => { const s = S.stations.find(x => x.id === b.dataset.id); if (s) { E = JSON.parse(JSON.stringify(s)); render(); } },
  stToggle: async b => { const s = S.stations.find(x => x.id === b.dataset.id); if (s && await saveStation({ ...s, active: s.active === false })) reload(); },
  stDel: async b => {
    const s = S.stations.find(x => x.id === b.dataset.id);
    if (!s || !await ask(`«${s.title}» bekati va unga tegishli barcha natijalar oʻchirilsinmi? Faqat yashirish uchun «Yashirish» tugmasidan foydalaning.`)) return;
    const { error } = await sb.from('stations').delete().eq('id', s.id); if (error) return toast(errText(error)); reload();
  },
  stMove: async b => {
    const L = allSt(), i = L.findIndex(x => x.id === b.dataset.id), j = i + +b.dataset.d; if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    const { error } = await sb.from('stations').upsert(L.map((s, k) => stRow({ ...s, ord: k + 1 }))); if (error) return toast(errText(error)); reload();
  },
  edCancel: () => { E = null; render(); },
  edSave: async () => {
    const tasks = (E.tasks || []).map(t => cleanTask(t, t.type)), bad = tasks.findIndex(t => !t);
    if (bad >= 0) return toast(`${bad + 1}-topshiriq toʻliq emas: matn, kamida 2 ta variant/rasm va toʻgʻri javob boʻlishi kerak.`);
    if (!String(E.title || '').trim()) return toast('Bekat nomini yozing.');
    if (await saveStation({ ...E, title: E.title.trim(), speech: (E.speech || []).filter(Boolean), tasks })) { E = null; S.tab = 'bekatlar'; history.replaceState(null, '', '#bekatlar'); reload(); }
  },
  edAdd: b => { const t = b.dataset.t; E.tasks.push(t === 'sort' ? { type: 'sort', q: 'Faqat musiqiy tovushlarni tanla', items: [{ s: 'dutor', l: 'Dutor', ok: true }, { s: 'ari', l: 'Ari', ok: false }] } : t === 'quiz' ? { type: 'quiz', q: 'Savol matni', opts: ['Birinchi variant', 'Ikkinchi variant'], a: 0 } : { type: 'rhythm', q: 'Ritmni takrorla', p: 'q q Q' }); render(); },
  edDel: b => { E.tasks.splice(+b.dataset.i, 1); render(); },
  edMove: b => { const i = +b.dataset.i, j = i + +b.dataset.d; [E.tasks[i], E.tasks[j]] = [E.tasks[j], E.tasks[i]]; render(); },
  edAddItem: b => { E.tasks[+b.dataset.i].items.push({ s: 'doira', l: 'Doira', ok: true }); render(); },
  edDelItem: b => { E.tasks[+b.dataset.i].items.splice(+b.dataset.j, 1); render(); },
  genOpen: () => {
    GEN = [];
    modal(`<h2>Claude bilan topshiriq yaratish</h2><label class="f">Mavzu yoki gʻoya<textarea id="gTopic" maxlength="500" placeholder="masalan: Navroʻz qoʻshiqlari, karnay va surnay, alla"></textarea></label>
    <div class="fgrid"><label class="f">Turi<select id="gType"><option value="quiz">Savol (variantli)</option><option value="sort">Tovush saralash</option><option value="rhythm">Ritm</option></select></label><label class="f">Soni<input type="number" id="gN" min="1" max="5" value="3"></label></div>
    <div class="row"><button class="btn ai-b" data-act="genRun">✨ Yaratish</button><button class="btn ghost" data-act="close">Yopish</button></div><div id="gOut"></div>`);
  },
  genRun: async b => {
    const out = $('#gOut'); b.disabled = true; out.innerHTML = '<p class="mut">Claude topshiriqlar tayyorlayapti…</p>';
    try {
      const { tasks } = await callAI('gen', { topic: $('#gTopic').value.trim(), type: $('#gType').value, n: +$('#gN').value || 3 });
      GEN = (tasks || []).map(t => cleanTask(t, t.type)).filter(Boolean);
      out.innerHTML = GEN.length ? `<p class="mut small">Keraklilarini belgilang. Qoʻshilgach, ularni tekshirib, «Saqlash»ni bosing.</p><div class="gen">${GEN.map((t, i) => `<label><input type="checkbox" data-g="${i}" checked><span>${esc(taskSummary(t))}</span></label>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn tq" data-act="genAdd">Tanlanganlarni qoʻshish</button></div>` : `<p class="note">${esc(aiMsg({ code: 'invalid_json' }))}</p>`;
    } catch (e) { out.innerHTML = `<p class="note">${esc(aiMsg(e))}</p>`; } finally { b.disabled = false; }
  },
  genAdd: () => { if (!E) return; document.querySelectorAll('[data-g]').forEach(x => { if (x.checked && GEN[+x.dataset.g]) E.tasks.push(GEN[+x.dataset.g]); }); GEN = []; close(); render(); },
  seed: async () => {
    if (!await ask('Namunaviy 5 ta bekat qayta yuklansinmi? Shu nomdagi bekatlardagi oʻzgarishlar yoʻqoladi.', 'Ha, yuklash')) return;
    const { error } = await sb.from('stations').upsert(DEF.map(stRow)); if (error) return toast(errText(error)); toast('Namunaviy bekatlar tiklandi.'); reload();
  }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = ACT[b.dataset.act]; if (f) f(b, e); });
document.addEventListener('input', e => {
  const x = e.target; if (!E || !x.dataset.k) return;
  let v = x.type === 'checkbox' ? x.checked : x.value;
  if (x.dataset.lines) v = v.split('\n').map(s => s.trim()).filter((s, i, a) => s || i < a.length - 1);
  if (x.dataset.num) v = Math.max(0, (+v || 1) - 1);
  setPath(E, x.dataset.k, v);
});
document.addEventListener('change', async e => {
  const x = e.target;
  if (x.id === 'gf') { S.gf = x.value; render(); return; }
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
    gRenF: async () => { const { error } = await sb.from('groups').update({ name: fd.get('n').trim() }).eq('id', f.dataset.id); if (error) return toast(errText(error)); close(); reload(); },
    stuF: async () => { const { error } = await sb.from('students').update({ name: fd.get('n').trim(), group_id: fd.get('g'), avatar: fd.get('a') || 'nota' }).eq('id', f.dataset.id); if (error) return toast(errText(error)); close(); reload(); },
    setF: async () => { const { error } = await sb.from('settings').update({ lock: fd.get('lock') === 'on', welcome: String(fd.get('welcome') || '').trim(), updated_at: new Date().toISOString() }).eq('id', 1); if (error) return toast(errText(error)); toast('Sozlamalar saqlandi.'); reload(); },
    profF: async () => { const { error } = await sb.from('profiles').update({ full_name: fd.get('full_name').trim(), organization: fd.get('organization').trim() || null }).eq('id', S.user.id); if (error) return toast(errText(error)); S.prof = await getProfile(S.user.id); toast('Saqlandi.'); render(); },
    pwF: async () => { const { error } = await sb.auth.updateUser({ password: fd.get('password') }); if (error) return toast(errText(error)); f.reset(); toast('Parol almashtirildi.'); }
  };
  if (f.classList.contains('addkid')) {
    e.preventDefault();
    const gid = f.dataset.g, used = new Set(S.students.filter(s => s.group_id === gid).map(s => s.avatar));
    const avatar = AVATARS.find(a => !used.has(a)) || AVATARS[(Math.random() * AVATARS.length) | 0];
    const { error } = await sb.from('students').insert({ group_id: gid, name: fd.get('n').trim(), avatar }); if (error) return toast(errText(error));
    reload(); return;
  }
  if (handlers[id]) { e.preventDefault(); const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true; try { await handlers[id](); } finally { if (btn) btn.disabled = false; } }
});

/* ---------- yoʻnalish va kirish ---------- */
function route() { const h = location.hash.slice(1); if (h && h !== S.tab) { S.tab = h; E = null; } if (S.prof) render(); }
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
