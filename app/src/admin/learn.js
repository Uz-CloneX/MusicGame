// Admin/pedagog paneli: «Oʻrganish» boʻlimi — mavzular, fayllar, notalar, qiziqarli maʼlumotlar va AI izohlar.
// Ruxsat: mavzuni tuzgan pedagog yoki administrator (RLS: learn_can_edit). Bolalar faqat faol mavzularni koʻradi.
import { sb } from '../lib/supabase.js';
import { $, esc, modal, close, ask, toast, page, errText } from '../lib/util.js';
import { HER } from '../lib/content.js';
import { IC, icon } from '../lib/art.js';
import { aiEnabled, callAI, aiMsg } from '../lib/ai.js';
import { KINDS, ACCEPT, fileInfo, publicUrl, uploadFile, removeFiles, loadTopics, loadTopic, SECTIONS, SECTION, secOf, ACTIVITIES, validHref } from '../lib/learn.js';
import { staffSvg, parseNotes, notesText, validSong, playSong, markCol } from '../lib/staff.js';
import { INST } from '../lib/instruments.js';
import { COMPOSER_INST } from '../game/studio.js';

let X = null; // { S, render, isAdmin }
const L = { list: null, cur: null, t: null, busy: '', facts: [], stop: null, err: '' };
const COLORS = ['#e94f8a', '#3aa0e0', '#f5a623', '#2bb673', '#8e5cd9', '#e2574c', '#16a5a5', '#c0862f'];
const ICON_N = { nota: 'Nota', tarvuz: 'Tarvuz', sandiq: 'Sandiq' };

export function initLearn(ctx) { X = ctx; }
const canEdit = t => X.isAdmin() || (t && t.created_by === X.S.user?.id);
const opt = (obj, v) => Object.entries(obj).map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
const fmtSize = n => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

async function refresh(openId = L.cur) {
  try {
    L.list = await loadTopics({ all: true });
    L.cur = openId && L.list.some(t => t.id === openId) ? openId : null;
    L.t = L.cur ? await loadTopic(L.cur) : null;
    if (L.t) L.t.created_by = L.list.find(t => t.id === L.cur)?.created_by;
    L.err = '';
  } catch (e) { L.err = errText(e); }
  X.render();
}

/* ---------- koʻrinishlar ---------- */
export function aLearn() {
  if (L.list === null) { refresh(); return '<p class="mut">Yuklanmoqda…</p>'; }
  if (L.err) return `<p class="note">Mavzularni yuklab boʻlmadi: ${esc(L.err)}</p><button class="btn ghost" data-act="lReload">Qayta urinish</button>`;
  return L.t ? vTopic(L.t) : vList();
}

const inSec = sec => (L.list || []).filter(x => secOf(x) === sec);
const author = t => (t.created_by ? (canEdit(t) ? '' : ' · boshqa pedagog mavzusi') : ' · tayyor mavzu (standart)');
function topicRow(t, i, n) {
  return `<div class="si ${t.active ? '' : 'off'}"><span class="dot" style="--c:${esc(t.color)}">${icon(IC[t.icon] ? t.icon : 'nota', '')}</span><div class="grow"><b>${i + 1}. ${esc(t.title)}</b><div class="mut small">${esc(HER[t.hero]?.n || '')}${t.active ? '' : ' · yashirin'}${author(t)}</div></div>
    ${canEdit(t) ? `<button class="btn ghost sm" data-act="lMove" data-id="${esc(t.id)}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button class="btn ghost sm" data-act="lMove" data-id="${esc(t.id)}" data-d="1" ${i < n - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button>
    <button class="btn ghost sm" data-act="lToggle" data-id="${esc(t.id)}">${t.active ? 'Yashirish' : 'Faollashtirish'}</button>` : ''}
    <button class="btn sm" data-act="lOpen" data-id="${esc(t.id)}">${canEdit(t) ? 'Tahrirlash' : 'Koʻrish'}</button>${canEdit(t) ? `<button class="btn pom sm" data-act="lDel" data-id="${esc(t.id)}">Oʻchirish</button>` : ''}</div>`;
}
function vList() {
  const secs = SECTIONS.filter(s => inSec(s.id).length);
  return `<div class="row" style="justify-content:space-between;margin-bottom:12px"><p class="mut" style="max-width:700px">Mavzular boʻlimlarga ajratilgan. Har bir boʻlim xalqaro standartlar (NCAS, EYFS), Kodály, Orff va Dalcroze yondashuvlari hamda «Ilk qadam» dasturiga tayanadi. <b>Tayyor mavzular</b> avtomatik qoʻshilgan: ularda hikoya, faktlar, nota mashqlari, oʻyindagi mashqlar va dars rejasi bor. Oʻzingiz ham mavzu tuzib, rasm, audio, video, PDF va nota biriktirishingiz mumkin. Oʻyinda faqat <b>faol</b> mavzular koʻrinadi.</p><button class="btn tq" data-act="lNew">+ Yangi mavzu</button></div>
  ${secs.map(s => { const T = inSec(s.id); return `<section class="lsecblk"><div class="lsec-h"><span class="dot" style="--c:${s.color}">${icon(IC[s.icon] ? s.icon : 'nota', '')}</span><h3>${esc(s.n)} <span class="mut small">(${T.length})</span></h3><button class="btn ghost sm" data-act="lNew" data-sec="${s.id}">+ Mavzu</button></div>
    ${s.std ? `<p class="mut small lsec-std">Standartlar: ${esc(s.std)}</p>` : ''}<div class="sl">${T.map((t, i) => topicRow(t, i, T.length)).join('')}</div></section>`; }).join('') || '<p class="note">Hali mavzu yoʻq. «+ Yangi mavzu» tugmasini bosing.</p>'}`;
}

function itemPreview(it) {
  const d = it.data || {};
  if (it.kind === 'image') return `<img class="lthumb" src="${esc(publicUrl(d.path))}" alt="${esc(it.title || d.name || 'Rasm')}" loading="lazy">`;
  if (it.kind === 'audio') return `<audio controls preload="none" src="${esc(publicUrl(d.path))}"></audio>`;
  if (it.kind === 'video') return `<video class="lvid" controls preload="metadata" src="${esc(publicUrl(d.path))}"></video>`;
  if (it.kind === 'pdf') return `<a class="btn ghost sm" href="${esc(publicUrl(d.path))}" target="_blank" rel="noopener">📄 Ochish (${esc(fmtSize(d.size || 0))})</a>`;
  if (it.kind === 'notes') return validSong(d.notes) ? `<div class="cstaff lstaff" id="lst-${esc(it.id)}">${staffSvg(d.notes)}</div><div class="row"><button class="btn ghost sm" data-act="lPlay" data-id="${esc(it.id)}">▶ Tinglash</button><span class="mut small">${esc(INST[d.inst]?.n || '')} · ${+d.bpm || 96} BPM · ${esc(notesText(d.notes))}</span></div>` : '<p class="note">Nota buzilgan.</p>';
  if (it.kind === 'fact') return `<p class="lfact">${esc(d.text)}${d.ai ? ' <span class="badge">AI</span>' : ''}</p>`;
  if (it.kind === 'link') return validHref(d.href) ? `<p><a class="btn ghost sm" href="${esc(page(''))}${esc(d.href)}" target="_blank" rel="noopener">▶ ${esc(ACTIVITIES[d.href.slice(1)] || d.href)} ↗</a></p>` : '<p class="note">Havola notoʻgʻri.</p>';
  return '';
}

function vTopic(t) {
  const ed = canEdit(t), items = t.items || [];
  const dis = ed ? '' : 'disabled';
  return `<div class="row" style="justify-content:space-between;margin-bottom:12px"><button class="btn ghost sm" data-act="lBack">← Mavzular</button><div class="row"><a class="btn ghost sm" href="${esc(page(''))}#mavzu-${esc(t.id)}" target="_blank" rel="noopener">Oʻyinda koʻrish ↗</a></div></div>
  <form class="card aform" id="lTopicF" data-id="${esc(t.id)}"><h3>Mavzu</h3>
    <div class="fgrid"><label class="f">Nomi<input type="text" name="title" required maxlength="120" value="${esc(t.title)}" ${dis}></label>
    <label class="f">Boʻlim<select name="section" ${dis}>${opt(Object.fromEntries(SECTIONS.map(s => [s.id, s.n])), secOf(t))}</select></label>
    <label class="f">Qahramon (bolaga mavzuni aytib beradi)<select name="hero" ${dis}>${opt(Object.fromEntries(Object.entries(HER).map(([k, v]) => [k, v.n])), t.hero)}</select></label>
    <label class="f">Belgi<select name="icon" ${dis}>${opt(Object.fromEntries(Object.keys(IC).map(k => [k, ICON_N[k] || k])), t.icon)}</select></label>
    <label class="f">Rang<select name="color" ${dis}>${COLORS.map(c => `<option value="${c}" ${c === t.color ? 'selected' : ''} style="background:${c}">${c}</option>`).join('')}</select></label></div>
    <label class="f">Qisqacha (qahramon bolaga ovoz chiqarib aytadi, 600 belgigacha)<textarea name="summary" maxlength="600" rows="3" ${dis}>${esc(t.summary)}</textarea></label>
    <label class="f">Pedagog uchun matn / dars rejasi (ixtiyoriy)<textarea name="body" maxlength="8000" rows="5" ${dis}>${esc(t.body)}</textarea></label>
    ${SECTION[secOf(t)].std ? `<p class="mut small">Boʻlim standartlari: ${esc(SECTION[secOf(t)].std)}</p>` : ''}
    <label class="ck"><input type="checkbox" name="active" ${t.active ? 'checked' : ''} ${dis}> Faol — oʻyinda bolalarga koʻrinadi</label>
    ${ed ? '<div><button class="btn tq">Saqlash</button></div>' : `<p class="mut small">${t.created_by ? 'Bu mavzuni boshqa pedagog tuzgan' : 'Bu tayyor mavzu: uni administrator tahrirlaydi'} — siz faqat koʻrishingiz va darsda foydalanishingiz mumkin.</p>`}</form>

  <h3 style="margin:22px 0 10px">Materiallar (${items.length})</h3>
  <div class="litems">${items.map((it, i) => `<div class="card litem" data-kind="${esc(it.kind)}"><div class="row" style="justify-content:space-between"><b>${esc(KINDS[it.kind] || it.kind)}${it.title ? ': ' + esc(it.title) : ''}</b>
    ${ed ? `<span class="row"><button class="btn ghost sm" data-act="lIMove" data-id="${esc(it.id)}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button class="btn ghost sm" data-act="lIMove" data-id="${esc(it.id)}" data-d="1" ${i < items.length - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button><button class="btn pom sm" data-act="lIDel" data-id="${esc(it.id)}">Oʻchirish</button></span>` : ''}</div>
    ${itemPreview(it)}
    <label class="f">AI izoh (qahramon bolaga aytadi — tekshirib, tuzatib saqlang)<textarea id="lnote-${esc(it.id)}" maxlength="2000" rows="2" ${dis}>${esc(it.ai_note)}</textarea></label>
    ${ed ? `<div class="row">${aiEnabled ? `<button class="btn ai-b sm" data-act="lExplain" data-id="${esc(it.id)}">✨ AI izoh yozsin</button>` : ''}<button class="btn ghost sm" data-act="lNoteSave" data-id="${esc(it.id)}">Izohni saqlash</button></div>` : ''}</div>`).join('') || '<p class="mut">Hali material yoʻq.</p>'}</div>
  ${ed ? addPanels(t) : ''}`;
}

function addPanels(t) {
  return `<div class="grid2 ladd" style="margin-top:18px">
  <form class="card aform" id="lFileF"><h3>Fayl yuklash</h3><p class="mut small">Rasm, audio, video yoki PDF — har biri 20 MB gacha. Bir nechtasini birdan tanlash mumkin.</p>
    <label class="f">Fayllar<input type="file" name="f" multiple required accept="${ACCEPT}"></label>
    <label class="f">Nomi (ixtiyoriy; boʻsh boʻlsa — fayl nomi)<input type="text" name="title" maxlength="160"></label>
    <div><button class="btn tq">Yuklash</button></div><p class="mut small" id="lFileMsg" aria-live="polite">${esc(L.busy)}</p></form>

  <form class="card aform" id="lNotesF"><h3>Nota qoʻshish</h3><p class="mut small">Notalarni soʻz bilan yozing: <b>Do Re Mi Fa Sol Lya Si Do2</b>. «<b>-</b>» — oldingi nota choʻziladi (yarim nota), «<b>p</b>» — pauza, «<b>|</b>» — takt chizigʻi. 16 tagacha qadam (4 takt).</p>
    <label class="f">Nomi<input type="text" name="title" maxlength="160" placeholder="masalan: Alla kuyi"></label>
    <label class="f">Notalar<textarea name="n" id="lNotesT" rows="2" required placeholder="Lya Lya Sol Fa | Mi - Fa Sol | Mi Re - p | Re - p p"></textarea></label>
    <div id="lNotesPrev" class="cstaff lstaff"></div><p class="mut small" id="lNotesBad"></p>
    <div class="fgrid"><label class="f">Cholgʻu<select name="inst">${COMPOSER_INST.map(i => `<option value="${i}">${esc(INST[i].n)}</option>`).join('')}</select></label><label class="f">Tezlik (BPM)<input type="number" name="bpm" min="60" max="160" value="96"></label></div>
    <div class="row"><button type="button" class="btn ghost" data-act="lNotesPlay">▶ Tinglash</button><button class="btn tq">Qoʻshish</button></div></form>

  <form class="card aform" id="lFactF"><h3>Qiziqarli maʼlumot</h3>
    <label class="f">Matn (1–2 gap, qahramon aytadi)<textarea name="text" maxlength="300" rows="2" placeholder="Bilasizmi, doira — eng qadimiy cholgʻulardan biri!"></textarea></label>
    <div class="row"><button class="btn tq">Qoʻshish</button>${aiEnabled ? '<button type="button" class="btn ai-b" data-act="lFactsAi">✨ AI bilan yaratish</button>' : ''}</div>
    <div id="lFactsOut">${factsOut()}</div></form>

  <form class="card aform" id="lLinkF"><h3>Mashq havolasi</h3><p class="mut small">Mavzu sahifasida «Mashq qilamiz» tugmasi chiqadi: bola mavzuni oʻyindagi mashq bilan mustahkamlaydi.</p>
    <label class="f">Mashq<select name="href">${Object.entries(ACTIVITIES).map(([k, n]) => `<option value="#${esc(k)}">${esc(n)}</option>`).join('')}</select></label>
    <label class="f">Tugma matni (ixtiyoriy)<input type="text" name="title" maxlength="160" placeholder="masalan: «Xazina» bekatida tovushlarni saralaymiz"></label>
    <div><button class="btn tq">Qoʻshish</button></div></form>
  </div>`;
}
function factsOut() {
  if (!L.facts.length) return '';
  return `<p class="mut small">Keraklilarini belgilang va qoʻshing (keyin tahrirlash uchun oʻchirib, qayta yozish mumkin).</p><div class="gen">${L.facts.map((f, i) => `<label><input type="checkbox" data-lf="${i}" checked><span>${esc(f)}</span></label>`).join('')}</div><div class="row" style="margin-top:8px"><button type="button" class="btn tq" data-act="lFactsAdd">Tanlanganlarni qoʻshish</button></div>`;
}

/* ---------- amallar ---------- */
const nextOrd = () => (L.t?.items || []).reduce((m, x) => Math.max(m, x.ord || 0), 0) + 1;
async function addItems(rows) {
  const { error } = await sb.from('topic_items').insert(rows.map((r, k) => ({ topic_id: L.cur, ord: nextOrd() + k, ...r })));
  if (error) throw error;
}
async function reorder(table, list, id, d) {
  const i = list.findIndex(x => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= list.length) return;
  const a = list.slice(); [a[i], a[j]] = [a[j], a[i]];
  const res = await Promise.all(a.map((x, k) => (x.ord === k + 1 ? null : sb.from(table).update({ ord: k + 1 }).eq('id', x.id))).filter(Boolean));
  const bad = res.find(r => r.error); if (bad) toast(errText(bad.error));
}
function stopSong() { if (L.stop) { const s = L.stop; L.stop = null; s(); } }

export const LACT = {
  lReload: () => { L.list = null; X.render(); },
  lRefresh: () => refresh(),
  lBack: () => { stopSong(); L.cur = null; L.t = null; L.facts = []; X.render(); },
  lOpen: b => { L.facts = []; refresh(b.dataset.id); },
  lNew: b => modal(`<h2>Yangi mavzu</h2><form id="lNewF" class="aform"><label class="f">Mavzu nomi<input type="text" name="title" required maxlength="120" placeholder="masalan: Milliy cholgʻular"></label><label class="f">Boʻlim<select name="section">${opt(Object.fromEntries(SECTIONS.map(s => [s.id, s.n])), SECTION[b?.dataset.sec] ? b.dataset.sec : 'umumiy')}</select></label><div class="row"><button class="btn tq">Yaratish</button><button type="button" class="btn ghost" data-act="close">Bekor qilish</button></div></form>`),
  lToggle: async b => {
    const t = L.list.find(x => x.id === b.dataset.id); if (!t) return;
    const { error } = await sb.from('topics').update({ active: !t.active, updated_at: new Date().toISOString() }).eq('id', t.id);
    if (error) return toast(errText(error)); refresh();
  },
  lMove: async b => {
    const t = L.list.find(x => x.id === b.dataset.id); if (!t) return;
    await reorder('topics', inSec(secOf(t)), t.id, +b.dataset.d); refresh();
  },
  lDel: async b => {
    const t = L.list.find(x => x.id === b.dataset.id); if (!t) return;
    if (!await ask(`«${t.title}» mavzusi va undagi barcha materiallar (fayllar ham) oʻchirilsinmi? Buni qaytarib boʻlmaydi.`)) return;
    const full = await loadTopic(t.id).catch(() => null);
    await removeFiles((full?.items || []).map(i => i.data?.path)).catch(() => {});
    const { error } = await sb.from('topics').delete().eq('id', t.id);
    if (error) return toast(errText(error));
    if (L.cur === t.id) { L.cur = null; L.t = null; }
    refresh();
  },
  lIMove: async b => { await reorder('topic_items', L.t.items, b.dataset.id, +b.dataset.d); refresh(); },
  lIDel: async b => {
    const it = L.t?.items.find(x => x.id === b.dataset.id); if (!it) return;
    if (!await ask(`«${it.title || KINDS[it.kind]}» oʻchirilsinmi?`)) return;
    if (it.data?.path) await removeFiles([it.data.path]).catch(() => {});
    const { error } = await sb.from('topic_items').delete().eq('id', it.id);
    if (error) return toast(errText(error)); refresh();
  },
  lPlay: b => {
    const it = L.t?.items.find(x => x.id === b.dataset.id); if (!it) return;
    stopSong();
    const box = document.getElementById('lst-' + it.id);
    L.stop = playSong(it.data.notes, it.data.inst, +it.data.bpm || 96, i => markCol(box, i));
  },
  lNotesPlay: () => {
    const f = $('#lNotesF'); if (!f) return;
    const { notes } = parseNotes(f.elements.n.value);
    if (!notes.some(d => d != null && d >= 0)) return toast('Avval notalarni yozing.');
    stopSong();
    L.stop = playSong(notes, f.elements.inst.value, +f.elements.bpm.value || 96, i => markCol($('#lNotesPrev'), i));
  },
  lExplain: async b => {
    const ta = document.getElementById('lnote-' + b.dataset.id); if (!ta) return;
    b.disabled = true; const old = ta.value; ta.value = 'AI oʻylayapti…';
    try { const { text } = await callAI('explain', { item: b.dataset.id }); if (ta.isConnected) ta.value = text; }
    catch (e) { if (ta.isConnected) ta.value = old; toast(aiMsg(e)); }
    finally { b.disabled = false; }
  },
  lNoteSave: async b => {
    const ta = document.getElementById('lnote-' + b.dataset.id); if (!ta) return;
    const { error } = await sb.from('topic_items').update({ ai_note: ta.value.trim().slice(0, 2000) }).eq('id', b.dataset.id);
    if (error) return toast(errText(error));
    const it = L.t?.items.find(x => x.id === b.dataset.id); if (it) it.ai_note = ta.value.trim();
    toast('Izoh saqlandi.');
  },
  lFactsAi: async b => {
    const out = $('#lFactsOut'); b.disabled = true; out.innerHTML = '<p class="mut">AI qiziqarli maʼlumotlar tayyorlayapti…</p>';
    try { const { facts } = await callAI('facts', { topic: L.cur, n: 4 }); L.facts = facts || []; if (out.isConnected) out.innerHTML = factsOut(); }
    catch (e) { if (out.isConnected) out.innerHTML = `<p class="note">${esc(aiMsg(e))}</p>`; }
    finally { b.disabled = false; }
  },
  lFactsAdd: async b => {
    const pick = [...document.querySelectorAll('[data-lf]')].filter(x => x.checked).map(x => L.facts[+x.dataset.lf]).filter(Boolean);
    if (!pick.length) return toast('Hech narsa tanlanmadi.');
    b.disabled = true;
    try { await addItems(pick.map(text => ({ kind: 'fact', title: '', data: { text, ai: true } }))); L.facts = []; refresh(); }
    catch (e) { toast(errText(e)); b.disabled = false; }
  }
};

/* ---------- formalar va kiritish ---------- */
document.addEventListener('input', e => {
  if (e.target.id !== 'lNotesT') return;
  const { notes, bad } = parseNotes(e.target.value), prev = $('#lNotesPrev'), b = $('#lNotesBad');
  if (prev) prev.innerHTML = e.target.value.trim() ? staffSvg(notes) : '';
  if (b) b.textContent = bad.length ? `Tushunilmadi yoki ortiqcha: ${bad.slice(0, 8).join(', ')}` : '';
});

document.addEventListener('submit', async e => {
  const f = e.target, id = f.id;
  const H = {
    lNewF: async fd => {
      const section = SECTION[fd.get('section')] ? fd.get('section') : 'umumiy';
      const ord = inSec(section).reduce((m, x) => Math.max(m, x.ord || 0), 0) + 1;
      const { data, error } = await sb.from('topics').insert({ title: String(fd.get('title')).trim(), section, ord, hero: 'aziza', created_by: X.S.user.id }).select('id').single();
      if (error) return toast(errText(error));
      close(); L.facts = []; refresh(data.id);
    },
    lTopicF: async fd => {
      const old = L.list.find(x => x.id === f.dataset.id), section = SECTION[fd.get('section')] ? fd.get('section') : 'umumiy';
      const row = { title: String(fd.get('title')).trim(), section, summary: String(fd.get('summary') || '').trim(), body: String(fd.get('body') || '').trim(), hero: fd.get('hero'), icon: fd.get('icon'), color: fd.get('color'), active: fd.get('active') === 'on', updated_at: new Date().toISOString() };
      // boshqa boʻlimga koʻchirilsa — oʻsha boʻlim oxiriga
      if (old && secOf(old) !== section) row.ord = inSec(section).reduce((m, x) => Math.max(m, x.ord || 0), 0) + 1;
      const { data, error } = await sb.from('topics').update(row).eq('id', f.dataset.id).select('id');
      if (error) return toast(errText(error));
      if (!data?.length) return toast('Saqlanmadi: bu mavzuni faqat uni tuzgan pedagog yoki administrator oʻzgartira oladi.');
      toast('Mavzu saqlandi.'); refresh();
    },
    lFileF: async fd => {
      const files = [...f.elements.f.files], title = String(fd.get('title') || '').trim();
      const bad = files.map(x => [x, fileInfo(x.name, x.type, x.size)]).filter(([, i]) => i.error);
      if (bad.length) return toast(`${bad[0][0].name}: ${bad[0][1].error}`);
      const done = [];
      try {
        for (let k = 0; k < files.length; k++) {
          L.busy = `Yuklanmoqda: ${k + 1} / ${files.length} — ${files[k].name}`;
          const m = $('#lFileMsg'); if (m) m.textContent = L.busy;
          const up = await uploadFile(L.cur, files[k]);
          done.push({ kind: up.kind, title: (files.length > 1 || !title ? up.data.name.replace(/\.[^.]+$/, '') : title).slice(0, 160), data: up.data });
        }
        await addItems(done);
      } catch (err) {
        await removeFiles(done.map(d => d.data.path)).catch(() => {});
        toast(errText(err));
      } finally { L.busy = ''; }
      refresh();
    },
    lNotesF: async fd => {
      const { notes, bad } = parseNotes(fd.get('n'));
      if (!notes.some(d => d != null && d >= 0)) return toast('Notalar topilmadi. Masalan: Do Re Mi Fa Sol');
      if (bad.length && !await ask(`Bu belgilar tushunilmadi va tashlab ketiladi: ${bad.slice(0, 8).join(', ')}. Davom etilsinmi?`, 'Ha, qoʻshish')) return;
      const bpm = Math.min(160, Math.max(60, Math.round(+fd.get('bpm') || 96)));
      try { await addItems([{ kind: 'notes', title: String(fd.get('title') || '').trim().slice(0, 160), data: { notes, inst: fd.get('inst'), bpm } }]); stopSong(); refresh(); }
      catch (err) { toast(errText(err)); }
    },
    lLinkF: async fd => {
      const href = String(fd.get('href') || '');
      if (!validHref(href) || !ACTIVITIES[href.slice(1)]) return toast('Mashqni tanlang.');
      const title = String(fd.get('title') || '').trim().slice(0, 160) || ACTIVITIES[href.slice(1)];
      try { await addItems([{ kind: 'link', title, data: { href } }]); refresh(); }
      catch (err) { toast(errText(err)); }
    },
    lFactF: async fd => {
      const text = String(fd.get('text') || '').replace(/\s+/g, ' ').trim();
      if (text.length < 8) return toast('Maʼlumot matnini yozing (kamida bir gap).');
      try { await addItems([{ kind: 'fact', title: '', data: { text: text.slice(0, 300), ai: false } }]); refresh(); }
      catch (err) { toast(errText(err)); }
    }
  };
  if (!H[id]) return;
  e.preventDefault();
  const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true;
  try { await H[id](new FormData(f)); } finally { if (btn?.isConnected) btn.disabled = false; }
});

/** Boʻlimdan chiqilganda (boshqa tab) chalinayotgan kuy toʻxtasin */
export function learnLeave() { stopSong(); }
