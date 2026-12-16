// Oʻyindagi «Oʻrganish» boʻlimi: #organish — mavzular, #mavzu-<id> — mavzu sahifasi.
// Qahramon mavzuni aytib beradi, bola rasm, audio, video va notalarni koʻradi/tinglaydi,
// qiziqarli maʼlumotlarni eshitadi va qahramon bilan mavzuni muhokama qiladi (AI suhbat).
import { sb } from '../lib/supabase.js';
import { IC, icon } from '../lib/art.js';
import { loadTopics, loadTopic, publicUrl } from '../lib/learn.js';
import { staffSvg, validSong, playSong, markCol } from '../lib/staff.js';
import { INST } from '../lib/instruments.js';
import { composerLoad } from './studio.js';

let X = null; // { app, esc, hero, voice, spk, chat, chatAllowed }
const G = { topic: null, stop: null, seq: 0 };
export function initLearnGame(ctx) { X = ctx; }

export function learnStop() { if (G.stop) { const s = G.stop; G.stop = null; s(); } }
/** Suhbat uchun joriy mavzu (faqat mavzu sahifasida) */
export function curTopic() { return (location.hash || '').startsWith('#mavzu-') && G.topic ? G.topic : null; }

const say = (text, h) => { if (X.voice.auto && text) X.voice.speak(text, h || 'aziza'); };
const noteBubble = (text, h) => (text ? `<div class="lnote"><div class="mini-hero">${X.hero(h)}</div><p class="bubble">${X.spk(text, h)}${X.esc(text)}</p></div>` : '');

export async function vLearn() {
  learnStop(); G.topic = null;
  const my = ++G.seq;
  X.app.innerHTML = `<div class="wrap learn"><div class="hero"><div><h1>Oʻrganish</h1><p class="mut">Mavzuni tanlang: qahramon sizga qiziqarli hikoya qiladi, rasmlar, kuylar va notalarni koʻrsatadi.</p></div></div><p class="mut">Yuklanmoqda…</p></div>`;
  let T = [];
  try { T = sb ? await loadTopics() : []; } catch { T = null; }
  if (my !== G.seq) return;
  const intro = T && T.length ? 'Qaysi mavzuni oʻrganamiz? Rasmni bosing!' : 'Hozircha mavzular yoʻq. Tarbiyachingiz tez orada yangi mavzular qoʻshadi!';
  X.app.innerHTML = `<div class="wrap learn"><div class="hero"><div><h1>Oʻrganish</h1><p class="mut">Mavzuni tanlang: qahramon sizga qiziqarli hikoya qiladi, rasmlar, kuylar va notalarni koʻrsatadi.</p></div></div>
  <div class="ugide"><div class="mini-hero">${X.hero('aziza')}</div><div class="bubble">${X.spk(intro, 'aziza')}${X.esc(intro)}</div></div>
  ${T === null ? '<p class="note">Mavzularni yuklab boʻlmadi. Internetni tekshirib, sahifani yangilang.</p>' : ''}
  <div class="ucards lcards">${(T || []).map(t => `<a class="ucard" href="#mavzu-${X.esc(t.id)}" style="--c:${X.esc(t.color)}"><span class="uthumb">${icon(IC[t.icon] ? t.icon : 'nota', '')}</span><b>${X.esc(t.title)}</b>${t.summary ? `<small class="mut">${X.esc(t.summary.length > 90 ? t.summary.slice(0, 88) + '…' : t.summary)}</small>` : ''}</a>`).join('')}</div></div>`;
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
  X.app.innerHTML = `<div class="wrap learn"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish">← Mavzular</button></div><p class="mut">Yuklanmoqda…</p></div>`;
  let t = null;
  try { t = sb ? await loadTopic(id) : null; } catch { t = null; }
  if (my !== G.seq) return;
  G.topic = t;
  if (!t) { X.app.innerHTML = `<div class="wrap learn"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish">← Mavzular</button></div><p class="note">Bu mavzu topilmadi yoki hali ochilmagan.</p></div>`; return; }
  const h = t.hero || 'aziza', items = t.items || [];
  const facts = items.filter(i => i.kind === 'fact'), media = items.filter(i => i.kind !== 'fact');
  const intro = t.summary || `Keling, «${t.title}» mavzusini birga oʻrganamiz!`;
  X.app.innerHTML = `<div class="wrap learn" style="--c:${X.esc(t.color)}"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="organish">← Mavzular</button><h2>${X.esc(t.title)}</h2></div>
  <div class="ugide"><div class="mini-hero">${X.hero(h)}</div><div class="bubble">${X.spk(intro, h)}${X.esc(intro)}</div></div>
  ${X.chatAllowed() ? `<div class="row"><button class="btn pom" data-act="chat">💬 Mavzuni ${X.esc(X.heroName(h))} bilan muhokama qilish</button></div>` : ''}
  ${facts.length ? `<section><h2>Bilasizmi?</h2><div class="lfacts">${facts.map(f => `<div class="card lfactc"><p>${X.spk(f.data?.text, h)}${X.esc(f.data?.text)}</p>${f.ai_note ? `<p class="mut small">${X.esc(f.ai_note)}</p>` : ''}</div>`).join('')}</div></section>` : ''}
  ${media.length ? `<section><h2>Koʻramiz va tinglaymiz</h2><div class="litems">${media.map(it => itemHtml(it, h)).join('')}</div></section>` : ''}
  ${!items.length ? '<p class="mut">Bu mavzuga hali materiallar qoʻshilmagan.</p>' : ''}</div>`;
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
