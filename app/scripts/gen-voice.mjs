// Qahramonlar ovoz paketi: yoʻlboshchilar (Barchinoy, Alpomish) gaplari va bekatlardagi ertak qahramonlari nutqi
// Gemini TTS bilan oʻzbekcha oʻqiladi va public/voice/<kalit>.mp3 boʻlib saqlanadi (+ manifest.json).
// Kalit — ovoz + matn (supabase/functions/_shared/voicekey.js), brauzer shu roʻyxatdan faylni topadi.
//
//   node scripts/gen-voice.mjs            — yetishmayotgan gaplarni yaratish (bor fayllar tashlab ketiladi)
//   node scripts/gen-voice.mjs --dry      — faqat sanash
//   node scripts/gen-voice.mjs --only=guide|stations  --limit=50  --prune (roʻyxatda yoʻq fayllarni oʻchirish)
//
// Kalit gitignored app/deploy/supabase/ai.env (AI_API_KEY) dan oʻqiladi va hech qachon chop etilmaydi.
// Bepul tarifda kunlik limit tugasa, skript toʻxtaydi — keyinroq qayta ishga tushirilsa, qolganidan davom etadi.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { Mp3Encoder } from '@breezystack/lamejs';
import { TTS_MODEL, TTS_MODELS, voiceOf, voiceKey, voiceText } from '../supabase/functions/_shared/voicekey.js';
import { DEF, DEF_MAPS, taskSpeech } from '../supabase/functions/_shared/content.js';
import { GUIDES } from '../src/lib/guidehero.js';
import { guideTexts } from '../src/game/guidetext.js';

const ROOT = resolve(import.meta.dirname, '..'), OUT = resolve(ROOT, 'public/voice');
const arg = n => process.argv.find(a => a.startsWith(`--${n}`))?.split('=')[1] ?? (process.argv.includes(`--${n}`) ? true : null);
const DRY = !!arg('dry'), ONLY = arg('only'), LIMIT = +(arg('limit') || 1e9), PRUNE = !!arg('prune');
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** [{hero, text, key}] — muhimi birinchi: yoʻlboshchilar, keyin bekatlar */
export function voiceList() {
  const out = [], seen = new Set();
  const add = (hero, text) => {
    text = voiceText(text); if (!text) return;
    const key = voiceKey(voiceOf(hero), text);
    if (!seen.has(key)) { seen.add(key); out.push({ hero, text, key }); }
  };
  // ikkala yoʻlboshchi navbatma-navbat (limit tugasa ham ikkalasida bir xil sahifalar boʻladi)
  if (ONLY !== 'stations') { const L = GUIDES.map(g => guideTexts(g)); for (let i = 0; i < Math.max(...L.map(x => x.length)); i++) GUIDES.forEach((g, j) => L[j][i] && add(g, L[j][i])); }
  if (ONLY !== 'guide') for (const st of [...DEF, ...DEF_MAPS]) {
    if (st.active === false) continue;
    add(st.hero, (st.speech || []).filter(Boolean).join(' '));
    for (const t of st.tasks || []) add(st.hero, taskSpeech(t));
  }
  return out;
}

function encodeMp3(pcm, sr) {
  // boshi va oxiridagi jimlik qisqartiriladi (80 ms qoldiriladi)
  const thr = 300, pad = Math.round(sr * 0.08);
  let a = 0, b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < thr) a++;
  while (b > a && Math.abs(pcm[b]) < thr) b--;
  const s = pcm.subarray(Math.max(0, a - pad), Math.min(pcm.length, b + pad));
  const enc = new Mp3Encoder(1, sr, 40), parts = [];
  for (let i = 0; i < s.length; i += 1152) { const d = enc.encodeBuffer(s.subarray(i, i + 1152)); if (d.length) parts.push(Buffer.from(d)); }
  const e = enc.flush(); if (e.length) parts.push(Buffer.from(e));
  return { mp3: Buffer.concat(parts), sec: s.length / sr };
}

function apiKey() {
  const f = resolve(ROOT, 'deploy/supabase/ai.env');
  if (!existsSync(f)) throw new Error('deploy/supabase/ai.env topilmadi');
  const env = Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).filter(l => /^\w+=/.test(l)).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]));
  if (!env.AI_API_KEY) throw new Error('AI_API_KEY yoʻq');
  return env.AI_API_KEY;
}

class Stop extends Error { }
let mi = 0; // joriy model (TTS_MODELS); kunlik limit tugasa keyingisiga oʻtiladi
async function tts(key, text, voice) {
  for (let k = 0; k < 8; k++) {
    let r, j;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${TTS_MODELS[mi]}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } })
      });
      j = await r.json();
    } catch (e) { await sleep(3000 * (k + 1)); continue; }
    if (r.ok) {
      const part = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
      if (!part) { await sleep(2000); continue; }
      const sr = +(/rate=(\d+)/.exec(part.inlineData.mimeType)?.[1] || 24000), b = Buffer.from(part.inlineData.data, 'base64');
      return { pcm: new Int16Array(b.buffer, b.byteOffset, b.length >> 1), sr };
    }
    const msg = j?.error?.message || '';
    if (r.status === 429) {
      if (/per ?day|daily|PerDay/i.test(msg + JSON.stringify(j?.error?.details || ''))) {
        if (mi + 1 < TTS_MODELS.length) { console.log(`  ${TTS_MODELS[mi]}: kunlik limit — ${TTS_MODELS[mi + 1]} ga oʻtamiz`); mi++; k--; continue; }
        throw new Stop('barcha modellarda kunlik limit tugadi');
      }
      const d = /"retryDelay":"(\d+)s"/.exec(JSON.stringify(j))?.[1];
      await sleep((+d || 20) * 1000 + 500); continue;
    }
    if (r.status >= 500) { await sleep(5000 * (k + 1)); continue; }
    throw new Stop(`HTTP ${r.status}: ${msg.slice(0, 160)}`);
  }
  throw new Stop('koʻp marta urinib boʻlmadi');
}

// papkadagi barcha fayllar (--only bilan ishga tushirilganda ham boshqa qism fayllari roʻyxatdan tushib qolmaydi)
function writeManifest() {
  const keys = readdirSync(OUT).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort();
  // cloud — brauzer paketda yoʻq gaplarni Edge Function «tts» orqali yaratsinmi (Gemini toʻlovli tarifi yoqilganda true)
  let cloud = false;
  try { cloud = JSON.parse(readFileSync(resolve(OUT, 'manifest.json'), 'utf8')).cloud === true; } catch { /* */ }
  if (arg('cloud')) cloud = arg('cloud') !== 'off';
  writeFileSync(resolve(OUT, 'manifest.json'), JSON.stringify({ model: TTS_MODEL, cloud, n: keys.length, keys }) + '\n');
  return keys.length;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('gen-voice.mjs')) {
  mkdirSync(OUT, { recursive: true });
  const all = voiceList();
  const todo = all.filter(x => !existsSync(resolve(OUT, x.key + '.mp3')));
  console.log(`Ovoz paketi: jami ${all.length} ta gap, yetishmaydi ${todo.length} ta (model ${TTS_MODEL})`);
  if (PRUNE) {
    const keep = new Set(all.map(x => x.key));
    for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f.slice(0, -4))) { unlinkSync(resolve(OUT, f)); console.log('oʻchirildi', f); }
  }
  if (DRY) { console.log('manifest:', writeManifest(all)); process.exit(0); }
  const key = apiKey();
  let done = 0, bytes = 0, stop = null;
  const queue = todo.slice(0, LIMIT);
  const worker = async () => {
    while (queue.length && !stop) {
      const x = queue.shift();
      try {
        const { pcm, sr } = await tts(key, x.text, voiceOf(x.hero));
        const { mp3, sec } = encodeMp3(pcm, sr);
        writeFileSync(resolve(OUT, x.key + '.mp3'), mp3);
        done++; bytes += mp3.length;
        console.log(`${done}/${queue.length + done} ${x.hero} ${sec.toFixed(1)}s ${Math.round(mp3.length / 1024)}KB — ${x.text.slice(0, 50)}`);
        if (done % 10 === 0) writeManifest(all);
      } catch (e) {
        if (e instanceof Stop) { stop = e.message; break; }
        console.log('xato:', e.message);
      }
    }
  };
  await Promise.all([worker()]); // bepul tarifda daqiqalik limit kichik — bitta navbat
  const n = writeManifest(all);
  console.log(`\nYaratildi: ${done} ta (${Math.round(bytes / 1024)} KB). Paketda: ${n} / ${all.length}.${stop ? ` Toʻxtadi: ${stop}` : ''}`);
}
