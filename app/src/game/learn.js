// Oʻyindagi «Oʻrganish» boʻlimi: #organish — mavzular, #mavzu-<id> — mavzu sahifasi.
// Qahramon mavzuni aytib beradi, bola rasm, audio, video va notalarni koʻradi/tinglaydi,
// qiziqarli maʼlumotlarni eshitadi va qahramon bilan mavzuni muhokama qiladi (AI suhbat).
import { sb, NET } from '../lib/supabase.js';
import { IC, icon } from '../lib/art.js';
import { loadTopics, loadTopic, publicUrl, SECTIONS, SECTION, secOf, validHref } from '../lib/learn.js';
import { staffSvg, validSong, playSong, markCol } from '../lib/staff.js';
import { INST } from '../lib/instruments.js';
import { composerLoad } from './studio.js';

let X = null; // { app, esc, hero, voice, spk, chat, chatAllowed }
const G = { topic: null, stop: null, seq: 0 };
export function initLearnGame(ctx) { X = ctx; }

export function learnStop() { if (G.stop) { const s = G.stop; G.stop = null; s(); } }
/** Suhbat uchun joriy mavzu (faqat mavzu sahifasida) */
export function curTopic() { return (location.hash || '').startsWith('#mavzu-') && G.topic ? G.topic : null; }

const say = (text, h) => { if (X.voice.auto && text) X.voice.speak(text, h || 'guide'); };
const noteBubble = (text, h) => (text ? `<div class="lnote"><div class="mini-hero">${X.hero(h)}</div><p class="bubble">${X.spk(text, h)}${X.esc(text)}</p></div>` : '');

const ico = k => icon(IC[k] ? k : 'nota', '');
const clipText = (s, n = 90) => (s.length > n ? s.slice(0, n - 2) + '…' : s);
const HEAD = '<div class="hero"><div><h1>Oʻrganish</h1><p class="mut">Boʻlimni, keyin mavzuni tanlang: qahramon sizga qiziqarli hikoya qiladi, rasmlar, kuylar va notalarni koʻrsatadi.</p></div></div>';

/** #organish — boʻlimlar; #organish-<boʻlim> — boʻlimdagi mavzular */
export async function vLearn(sec = '') {
  learnStop(); G.topic = null;
  const my = ++G.seq;
  const S0 = sec ? SECTION[sec] : null;
  if (sec && !S0) { location.hash = 'organish'; return; }
  const back = S0 ? '<div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish">← Boʻlimlar</button></div>' : '';
  X.app.innerHTML = `<div class="wrap learn">${back}${S0 ? '' : HEAD}<p class="mut">Yuklanmoqda…</p></div>`;
  let T = [];
  const h0 = location.hash;
  try { T = sb ? await loadTopics() : []; } catch { T = null; }
  // yuklanguncha boshqa sahifaga oʻtilgan boʻlsa — chizilmaydi
  if (my !== G.seq || location.hash !== h0) return;
  const err = T === null ? '<p class="note">Mavzularni yuklab boʻlmadi. Internetni tekshirib, sahifani yangilang.</p>' : '';
  const by = {};
  for (const t of T || []) (by[secOf(t)] ||= []).push(t);
  const bubble = (text, h = 'guide') => `<div class="ugide"><div class="mini-hero">${X.hero(h)}</div><div class="bubble">${X.spk(text, h)}${X.esc(text)}</div></div>`;
  if (S0) {
    const list = by[sec] || [];
    X.app.innerHTML = `<div class="wrap learn" style="--c:${S0.color}">${back}<div class="hero"><div><h1>${X.esc(S0.n)}</h1><p class="mut">${X.esc(S0.d)}</p></div></div>
    ${bubble(list.length ? 'Qaysi mavzuni oʻrganamiz? Rasmni bosing!' : T === null ? 'Mavzularni ochib boʻlmadi. Kattalardan internetni tekshirib berishni soʻrang.' : 'Bu boʻlimda hozircha mavzu yoʻq.')}${err}
    <div class="ucards lcards">${list.map(t => `<a class="ucard" href="#mavzu-${X.esc(t.id)}" style="--c:${X.esc(t.color)}"><span class="uthumb">${ico(t.icon)}</span><b>${X.esc(t.title)}</b>${t.summary ? `<small class="mut">${X.esc(clipText(t.summary))}</small>` : ''}</a>`).join('')}</div></div>`;
    return;
  }
  const secs = SECTIONS.filter(s => by[s.id]?.length);
  const intro = secs.length ? 'Qaysi boʻlimni oʻrganamiz? Rasmni bosing!' : T === null ? 'Mavzularni ochib boʻlmadi. Kattalardan internetni tekshirib berishni soʻrang.' : 'Hozircha mavzular yoʻq. Tarbiyachingiz tez orada yangi mavzular qoʻshadi!';
  X.app.innerHTML = `<div class="wrap learn">${HEAD}${bubble(intro)}
  <a class="lchal" href="#chal"><span class="lci" aria-hidden="true">🎹</span><span><b>Chalishni oʻrganamiz</b><br><small class="mut">Har bir cholgʻu uchun 30 tadan ortiq kuy: tinglang, qadamma-qadam chaling, yulduz yigʻing!</small></span></a>
  <a class="lchal" href="#kuyyarat"><span class="lci" aria-hidden="true">✍️</span><span><b>Yangi kuy yaratishni oʻrganamiz</b><br><small class="mut">8 ta dars: oʻzingiz kuy yarating va uni rubob, qoʻshnay yoki satoda tinglang!</small></span></a>${err}
  <div class="ucards lcards lsecs">${secs.map(s => `<a class="ucard" href="#organish-${s.id}" style="--c:${s.color}"><span class="uthumb">${ico(s.icon)}</span><b>${X.esc(s.n)}</b><small class="mut">${X.esc(s.d)}</small><span class="lcount">${by[s.id].length} ta mavzu</span></a>`).join('')}</div></div>`;
}

function itemHtml(it, h) {
  const d = it.data || {}, title = it.title ? `<h3>${X.esc(it.title)}</h3>` : '';
  const note = noteBubble(it.ai_note, h);
  if (it.kind === 'image') return `<figure class="card litem"><img src="${X.esc(publicUrl(d.path))}" alt="${X.esc(it.title || 'Rasm')}" loading="lazy">${it.title ? `<figcaption>${X.esc(it.title)}</figcaption>` : ''}${note}</figure>`;
  if (it.kind === 'audio') return `<div class="card litem">${title || '<h3>Tinglang</h3>'}<audio controls preload="none" src="${X.esc(publicUrl(d.path))}"></audio>${note}</div>`;
  if (it.kind === 'video') return `<div class="card litem wide">${title}<video controls preload="metadata" playsinline src="${X.esc(publicUrl(d.path))}"></video>${note}</div>`;
  if (it.kind === 'pdf') return `<div class="card litem">${title || '<h3>Hujjat</h3>'}<a class="btn ghost" href="${X.esc(publicUrl(d.path))}" target="_blank" rel="noopener">📄 Ochish</a>${note}</div>`;
  if (it.kind === 'notes' && validSong(d.notes)) return `<div class="card litem wide">${title || '<h3>Kuy</h3>'}<div class="cstaff lstaff" id="gst-${X.esc(it.id)}">${staffSvg(d.notes)}</div>
    <div class="row"><button class="btn tq" data-act="lgPlay" data-id="${X.esc(it.id)}">▶ Tinglash</button><button class="btn ghost" data-act="lgCompose" data-id="${X.esc(it.id)}">Bastakorda ochish</button><span class="mut small">${X.esc(INST[d.inst]?.n || '')}</span></div>${note}</div>`;
  return '';
}

export async function vTopic(id) {
  learnStop();
  const my = ++G.seq;
  X.app.innerHTML = `<div class="wrap learn"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish">← Boʻlimlar</button></div><p class="mut">Yuklanmoqda…</p></div>`;
  let t = null, failed = false;
  const h0 = location.hash;
  try { t = sb ? await loadTopic(id) : null; } catch { t = null; failed = true; }
  if (my !== G.seq || location.hash !== h0) return;
  G.topic = t;
  if (!t) {
    const msg = !failed ? 'Bu mavzu topilmadi yoki hali ochilmagan.'
      : NET.offline ? 'Bu mavzuni ochib boʻlmadi: internet yoʻq. Internet tiklanganda qayta urinib koʻring — avval ochilgan mavzular internetsiz ham ochiladi.'
      : 'Mavzuni yuklab boʻlmadi. Internetni tekshirib, sahifani yangilang.';
    X.app.innerHTML = `<div class="wrap learn"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish">← Boʻlimlar</button></div><p class="note">${msg}</p></div>`;
    return;
  }
  // standart qahramon (Aziza) oʻrniga bola tanlagan yoʻlboshchi gapiradi
  const h = !t.hero || t.hero === 'aziza' ? 'guide' : t.hero, items = t.items || [], sec = SECTION[secOf(t)];
  const facts = items.filter(i => i.kind === 'fact'), links = items.filter(i => i.kind === 'link' && validHref(i.data?.href));
  const media = items.filter(i => i.kind !== 'fact' && i.kind !== 'link');
  const intro = t.summary || `Keling, «${t.title}» mavzusini birga oʻrganamiz!`;
  X.app.innerHTML = `<div class="wrap learn" style="--c:${X.esc(t.color)}"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish-${sec.id}">← ${X.esc(sec.n)}</button><h2>${X.esc(t.title)}</h2></div>
  <div class="ugide"><div class="mini-hero">${X.hero(h)}</div><div class="bubble">${X.spk(intro, h)}${X.esc(intro)}</div></div>
  ${X.chatAllowed() ? `<div class="row"><button class="btn pom" data-act="chat">💬 Mavzuni ${X.esc(X.heroName(h))} bilan muhokama qilish</button></div>` : ''}
  ${facts.length ? `<section><h2>Bilasizmi?</h2><div class="lfacts">${facts.map(f => `<div class="card lfactc"><p>${X.spk(f.data?.text, h)}${X.esc(f.data?.text)}</p>${f.ai_note ? `<p class="mut small">${X.esc(f.ai_note)}</p>` : ''}</div>`).join('')}</div></section>` : ''}
  ${media.length ? `<section><h2>Koʻramiz va tinglaymiz</h2><div class="litems">${media.map(it => itemHtml(it, h)).join('')}</div></section>` : ''}
  ${links.length ? `<section><h2>Mashq qilamiz</h2><div class="lgos">${links.map(l => `<a class="btn tq" href="${X.esc(l.data.href)}">▶ ${X.esc(l.title || 'Mashqqa oʻtish')}</a>`).join('')}</div>${links.map(l => noteBubble(l.ai_note, h)).join('')}</section>` : ''}
  ${!items.length ? '<p class="mut">Bu mavzuga hali materiallar qoʻshilmagan.</p>' : ''}</div>`;
  document.dispatchEvent(new CustomEvent('mq:topic')); // yoʻlboshchi mavzu nomini aytadi
  say(intro, h);
}

export const LGACT = {
  lgPlay: b => {
    const it = G.topic?.items.find(x => x.id === b.dataset.id); if (!it) return;
    learnStop(); X.voice.stop();
    const box = document.getElementById('gst-' + it.id);
    G.stop = playSong(it.data.notes, it.data.inst, +it.data.bpm || 96, i => markCol(box, i));
  },
  lgCompose: b => {
    const it = G.topic?.items.find(x => x.id === b.dataset.id); if (!it) return;
    learnStop();
    if (composerLoad(it.data.notes, it.data.inst, +it.data.bpm)) location.hash = 'uskunalar-bastakor';
  }
};
