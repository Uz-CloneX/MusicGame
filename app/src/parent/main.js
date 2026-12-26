// Ota-onalar kabineti (ota-ona.html): farzand natijalari, pedagog bahosi va tavsiyalari.
// Farzand pedagog bergan 8 belgili kod bilan ulanadi (link_parent). Faqat oʻz farzandlari koʻrinadi (RLS).
import '../styles/app.css';
import '../styles/milliy.css';
import { sb, configured, mapResult, getProfile, loadStations } from '../lib/supabase.js';
import { esc, ask, toast, page, errText, fdShort } from '../lib/util.js';
import { CRIT, LV, starsOf, MAPS, mapOf } from '../lib/content.js';
import { icon, STAR, LOGO, IKAT, mosaic } from '../lib/art.js';
import { coachSummary, BADGES, autoLevel } from '../lib/coach.js';
import { aiEnabled, callAI, aiMsg } from '../lib/ai.js';
import { mountAuth, statusScreen } from '../lib/auth.js';
import { selectAll } from '../lib/paged.js';
import { installErrorLog } from '../lib/errlog.js';
installErrorLog('ota-ona');

const root = document.getElementById('root');
const S = { user: null, prof: null, kids: [], stations: [], results: [], act: [], rep: {}, err: '' };

async function load() {
  const [st, k, r, a] = await Promise.all([
    loadStations(),
    sb.from('students').select('id, name, avatar, assess, note, assessed_at').order('name'),
    sb.from('results').select('*'),
    selectAll(o => sb.from('activity').select('student_id, station_id, task_idx, task_type, score, ms, at', o).order('id'))
  ]);
  if (k.error) throw k.error;
  // asosiy xarita — natija va murabbiy uchun; qoʻshimcha sayohatlar alohida qatorda
  S.stations = st.filter(s => mapOf(s) === 'asosiy'); S.trips = st.filter(s => mapOf(s) !== 'asosiy'); S.kids = k.data || []; S.results = (r.data || []).map(mapResult);
  S.act = (a.data || []).reverse().map(x => ({ student: x.student_id, station: x.station_id, i: x.task_idx, type: x.task_type, score: Number(x.score), ms: x.ms, at: Date.parse(x.at) }));
}

// Murabbiy agenti: farzandning muntazamligi, nishonlari va koʻnikmalari
function coachBlock(k) {
  const c = coachSummary({ stations: S.stations, results: S.results.filter(r => r.student === k.id), activity: S.act.filter(a => a.student === k.id) });
  const got = new Set(c.badges), rep = S.rep[k.id];
  return `<div class="card inner"><h3>Murabbiy: oʻqish jarayoni</h3>
  <div class="cstats"><div class="cs"><b>${c.streak}</b><span>kun ketma-ket</span></div><div class="cs"><b>${c.today} / ${c.goal}</b><span>bugungi topshiriqlar</span></div><div class="cs"><b>${Math.round(c.timeMs / 60000)}</b><span>daqiqa oʻyin</span></div><div class="cs"><b>${c.badges.length}</b><span>nishon</span></div></div>
  <div class="badges">${BADGES.map(b => `<span class="bdg ${got.has(b.id) ? 'on' : ''}" title="${esc(b.n + ': ' + b.d)}">${icon(b.icon, '')}<small>${esc(b.n)}</small></span>`).join('')}</div>
  <ul class="crit" style="margin-top:10px">${CRIT.map(([key, n]) => { const s = c.skills[key]; return `<li><span>${esc(n)}</span>${s.v == null ? '<span class="mut small">hali maʼlumot yoʻq</span>' : `<span class="lvl l${autoLevel(s.v)}">${s.v}%</span>`}</li>`; }).join('')}</ul>
  ${c.next ? `<p class="mut small">Keyingi qadam: «${esc(c.next.title)}» bekati ${c.next.why === 'new' ? '(hali oʻtilmagan)' : '(takrorlash foydali)'}.</p>` : ''}
  ${aiEnabled ? `<div class="ai"><button class="btn ai-b sm" data-act="report" data-id="${esc(k.id)}" ${rep?.busy ? 'disabled' : ''}>✨ Haftalik xulosa va uy mashqlari</button>${rep ? `<div class="aibox">${esc(rep.busy ? 'AI tayyorlayapti…' : rep.text)}</div>` : ''}</div>` : ''}</div>`;
}
async function reload() { try { await load(); } catch (e) { toast(errText(e)); } render(); }

const resOf = (sid, st) => S.results.find(r => r.student === sid && r.station === st);
const best = r => r.best ?? r.score;

function tripsLine(k) {
  const T = S.trips || [];
  const parts = MAPS.filter(m => m.id !== 'asosiy').map(m => { const L = T.filter(s => s.map === m.id); return L.length ? `${esc(m.n)}: <b>${L.filter(s => resOf(k.id, s.id)).length} / ${L.length}</b>` : ''; }).filter(Boolean);
  return parts.length ? `<p class="mut small">Qoʻshimcha sayohatlar — ${parts.join(' · ')}</p>` : '';
}
function kidCard(k) {
  const L = S.stations, rs = L.map(s => resOf(k.id, s.id)), done = rs.filter(Boolean).length;
  const avg = L.length ? Math.round(rs.reduce((a, r) => a + (r ? best(r) : 0), 0) / L.length) : 0;
  const last = Math.max(0, ...rs.filter(Boolean).map(r => r.at));
  const assessed = CRIT.some(([c]) => k.assess?.[c]);
  return `<section class="card kid"><div class="row" style="gap:16px"><span class="dot big" style="--c:var(--empty)">${icon(k.avatar, '')}</span><div class="grow"><h2>${esc(k.name)}</h2><p class="mut small">${done} / ${L.length} bekat oʻtilgan · oʻrtacha ${avg}%${last ? ` · oxirgi oʻyin: ${fdShort(last)}` : ''}</p></div>
  <div class="row"><button class="btn tq sm" data-act="play" data-id="${esc(k.id)}">Uyda oʻynash</button><button class="btn ghost sm" data-act="unlink" data-id="${esc(k.id)}">Ajratish</button></div></div>
  <div class="kidgrid"><div class="mos">${mosaic(L, s => resOf(k.id, s.id), 160)}</div>
  <div class="scroll"><table class="stack"><thead><tr><th>Bekat</th><th>Yulduzlar</th><th>Eng yaxshi</th><th>Urinish</th></tr></thead><tbody>${L.map((s, i) => { const r = rs[i]; return `<tr><td>${esc(s.title)}</td><td><span class="fs">${[1, 2, 3].map(n => STAR(r && n <= starsOf(best(r)))).join('')}</span></td><td class="n">${r ? best(r) + '%' : '—'}</td><td class="n">${r ? r.tries : '—'}</td></tr>`; }).join('')}</tbody></table></div></div>
  ${tripsLine(k)}
  <div class="card inner"><h3>Pedagog bahosi</h3>${assessed ? `<ul class="crit">${CRIT.map(([c, n]) => `<li><span>${esc(n)}</span>${k.assess?.[c] ? `<span class="lvl l${k.assess[c]}">${LV[k.assess[c]]}</span>` : '<span class="mut small">baholanmagan</span>'}</li>`).join('')}</ul>` : '<p class="mut">Pedagog hali baholamagan.</p>'}
  ${k.note ? `<h3 style="margin-top:12px">Pedagog izohi</h3><p class="pnote">${esc(k.note)}</p>` : ''}${k.assessed_at ? `<p class="mut small">${fdShort(k.assessed_at)}</p>` : ''}</div>
  ${coachBlock(k)}</section>`;
}

function render() {
  root.innerHTML = `<header class="top"><div class="wrap"><a class="logo" href="${page('')}">${LOGO}<span><b>Musiqa Olami</b><small>Musiqiy ertaklar olamiga sayohat</small></span></a><span class="chip">${esc(S.prof.full_name)}</span><button class="chip" data-act="out">Chiqish</button></div>${IKAT}</header>
  <main class="band" id="main"><div class="wrap" style="display:grid;gap:20px">
  <div class="hero"><div><h1>Ota-onalar kabineti</h1><p class="mut">Farzandingizning musiqiy sayohatdagi yutuqlari, pedagog bahosi va izohlari.</p></div></div>
  <form class="card row" id="linkF"><label class="f" style="flex:1 1 260px">Farzandni ulash: pedagog bergan 8 belgili kod<input type="text" name="code" required minlength="8" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" class="codein" placeholder="ABCD2345"></label><button class="btn tq" style="align-self:end">Ulash</button></form>
  ${S.kids.map(kidCard).join('') || '<p class="mut">Hali farzand ulanmagan. Kodni musiqa rahbari yoki tarbiyachidan soʻrang.</p>'}
  <div class="card meth"><h3>Uyda qanday qoʻllab-quvvatlash mumkin</h3><ul><li>Farzandingiz bilan xalq qoʻshiqlari va allalarni birga tinglang, kuy kayfiyati haqida suhbatlashing.</li><li>Qarsak va depsinish bilan oddiy ritmlarni takrorlash oʻyinini oʻynang.</li><li>Dutor, doira, nay, karnay ovozlarini tanishga harakat qiling — «Ustaxona» boʻlimida chalib koʻrish mumkin.</li><li>Natija emas, qiziqish muhim: har bir urinishni maqtang.</li></ul></div>
  </div></main><footer class="band"><div class="wrap">Maʼlumotlaringiz faqat sizga va farzandingiz pedagogiga koʻrinadi.</div></footer>`;
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'out') { await sb.auth.signOut(); location.reload(); }
  if (a === 'report') {
    const id = b.dataset.id; if (S.rep[id]?.busy) return;
    S.rep[id] = { busy: true }; render();
    try { const { text } = await callAI('report', { student: id, audience: 'parent' }); S.rep[id] = { text }; }
    catch (err) { S.rep[id] = { text: aiMsg(err) }; }
    render();
  }
  if (a === 'play') {
    const k = S.kids.find(x => x.id === b.dataset.id); if (!k) return;
    const { data, error } = await sb.rpc('play_as', { student: k.id });
    if (error || !data?.ok) return toast('Oʻyinni ochib boʻlmadi.');
    try { localStorage.setItem('mq-player', JSON.stringify({ id: k.id, name: k.name, avatar: k.avatar })); } catch { /* */ }
    location.href = page('');
  }
  if (a === 'unlink') {
    const k = S.kids.find(x => x.id === b.dataset.id); if (!k) return;
    if (!await ask(`${k.name} kabinetingizdan ajratilsinmi? Natijalar oʻchmaydi, qayta ulash uchun pedagogdan kod kerak boʻladi.`, 'Ha, ajratish')) return;
    const { error } = await sb.from('student_parents').delete().eq('student_id', k.id).eq('parent_id', S.user.id);
    if (error) return toast(errText(error)); reload();
  }
});
document.addEventListener('input', e => { if (e.target.classList.contains('codein')) e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'linkF') return;
  e.preventDefault();
  const btn = e.target.querySelector('button'); btn.disabled = true;
  try {
    const { data, error } = await sb.rpc('link_parent', { code: new FormData(e.target).get('code') });
    if (error) throw error;
    if (!data.ok) toast(data.error === 'not_found' ? 'Bunday kod topilmadi. Pedagogdan kodni qayta tekshirib oling.' : errText(data.error));
    else { toast(`${data.student.name} kabinetingizga ulandi.`); await reload(); }
  } catch (err) { toast(errText(err)); } finally { btn.disabled = false; }
});

async function enter(session) {
  S.user = session.user;
  const prof = await getProfile(S.user.id).catch(() => null);
  if (!prof) { root.innerHTML = '<p class="note band">Profil topilmadi.</p>'; return; }
  if (prof.role !== 'parent') {
    root.innerHTML = `<div class="auth"><div class="auth-card card" style="grid-column:1/-1;max-width:560px;margin:auto"><h2>Bu ota-onalar kabineti</h2><p>Siz ${prof.role === 'admin' ? 'administrator' : 'pedagog'} sifatida kirgansiz.</p><div class="row"><a class="btn tq" href="${page('admin.html')}">Pedagog paneli →</a><button class="btn ghost" data-act="out">Chiqish</button></div></div></div>`;
    return;
  }
  if (prof.status !== 'active') return statusScreen(root, prof, async () => { await sb.auth.signOut(); location.reload(); });
  S.prof = prof;
  root.innerHTML = '<p class="band">Yuklanmoqda…</p>';
  await reload();
}

async function boot() {
  if (!configured) { root.innerHTML = '<div class="band"><p class="note">Server sozlanmagan (README ga qarang).</p></div>'; return; }
  let recovering = false;
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; mountAuth(root, { role: 'parent', mode: 'recovery', onSignedIn: s => enter(s) }); } });
  const { data: { session } } = await sb.auth.getSession();
  if (recovering) return;
  if (session && !session.user.is_anonymous) return enter(session);
  mountAuth(root, { role: 'parent', onSignedIn: s => enter(s) });
}
boot();
