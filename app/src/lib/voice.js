// Ovoz provayderlari. Tartib .env dagi VITE_VOICE_PROVIDERS bilan belgilanadi (vergul bilan):
//   cloud   — qahramonlarning haqiqiy oʻzbekcha ovozi (Gemini TTS):
//             1) ilova bilan birga keladigan ovoz paketi (public/voice, scripts/gen-voice.mjs),
//             2) Edge Function «tts» — umumiy keshni (Storage «tts») tekshiradi, boʻlmasa yangi ovoz yaratadi
//                (bola/pedagog sessiyasi va manifest.cloud = true kerak)
//   claude  — sahifa claude.ai ichida ochilganda Claude ovozi (sinov bosqichi uchun)
//   browser — brauzerning oʻz ovozi, faqat oʻzbekcha ovoz oʻrnatilgan boʻlsa
//   browser_tr — oʻzbekcha ovoz boʻlmasa, turkcha ovoz (lotin yozuvini taxminan toʻgʻri oʻqiydi)
// Birinchi ishlagani tanlanadi; cloud gapni topa olmasa, shu gap keyingi (brauzer) ovozda aytiladi.
import { sb, SUPABASE_URL, SUPABASE_KEY } from './supabase.js';
import { heroKey } from './guidehero.js';
import { voiceOf, voiceKey, voiceText } from './voicekey.js';

const CLAUDE_VOICE = { aziza: 'airy', zumrad: 'airy', barchin: 'airy', alpomish: 'buttery', dehqon: 'rounded', bobo: 'rounded', chol: 'rounded', usta: 'buttery' };
// brauzer ovozida qahramonlar ovoz balandligi bilan farqlanadi (qizcha — ingichka, bolakay — biroz ingichka)
const PITCH = { barchin: 1.35, alpomish: 1.12, aziza: 1.25, zumrad: 1.25, dehqon: 0.85, bobo: 0.8, chol: 0.85 };
const QUIET = ['rate_limited', 'busy', 'viewer_stopped', 'interrupted', 'replaced', 'cancelled', 'stopped'];
const fatal = code => Object.assign(new Error(code), { code, fatal: true });
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

// ovoz paketi roʻyxati (public/voice/manifest.json): bir marta yuklanadi
// CLOUD — paketda yoʻq gaplar keshdan / Edge Function orqali olinsinmi (manifest.cloud, toʻlovli TTS yoqilganda)
let PACK = null, CLOUD = false, packP = null;
const loadPack = () => (packP ||= fetch(BASE + 'voice/manifest.json', { cache: 'no-cache' })
  .then(r => (r.ok ? r.json() : null)).then(j => { PACK = new Set(j?.keys || []); CLOUD = j?.cloud === true; }).catch(() => { PACK = new Set(); }));
// bir sessiyada yaratilgan gaplar (qayta bosilganda serverga bormaydi)
const made = new Map();

const PROVIDERS = {
  async cloud() {
    await loadPack();
    if (!PACK.size && !(CLOUD && sb)) return null;
    let audio = null, stopped = false;
    // true — oxirigacha (yoki toʻxtatilguncha) chalindi, false — fayl topilmadi / ochilmadi
    const playUrl = src => new Promise(res => {
      audio?.pause();
      const a = audio = new Audio(src);
      let started = false;
      a.onplaying = () => { started = true; };
      a.onended = a.onpause = () => res(true);
      a.onerror = () => res(started);
      a.play().catch(e => res(e?.name === 'NotAllowedError')); // ruxsat hali yoʻq — boshqa ovozga oʻtmaymiz
    });
    async function synth(text, hero, cache = true) {
      if (!CLOUD || !sb) return null;
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const r = await fetch(`${SUPABASE_URL}/functions/v1/tts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, hero, cache })
      }).catch(() => null);
      if (!r?.ok) return null;
      return URL.createObjectURL(await r.blob());
    }
    let turn = 0;
    return {
      name: 'cloud',
      async speak(text, hero, { live = false } = {}) {
        stopped = false;
        const my = ++turn, gone = () => stopped || my !== turn, k = voiceKey(voiceOf(hero), text);
        if (PACK.has(k)) return playUrl(`${BASE}voice/${k}.mp3`);
        if (made.has(k)) return playUrl(made.get(k));
        if (live) {
          // AI javobi: gaplar alohida yaratiladi — birinchisi tayyor boʻlishi bilan eshitiladi. Umumiy keshga yozilmaydi.
          const parts = (text.match(/[^.!?…]+[.!?…]*/g) || [text]).map(s => s.trim()).filter(s => /\p{L}/u.test(s)).slice(0, 5), jobs = parts.map(s => synth(s, hero, false));
          for (let i = 0; i < jobs.length; i++) {
            const url = await jobs[i];
            if (gone()) return true;
            if (!url) return i > 0;
            await playUrl(url); URL.revokeObjectURL(url);
            if (gone()) return true;
          }
          return true;
        }
        const url = await synth(text, hero); // funksiyaning oʻzi avval umumiy keshni tekshiradi
        if (gone()) return true;
        if (!url) return false; // brauzer ovoziga (boʻlsa) oʻtiladi
        made.set(k, url);
        return playUrl(url);
      },
      stop() { stopped = true; audio?.pause(); }
    };
  },

  async claude() {
    const cl = window.claude;
    if (!cl || !cl.use) return null;
    const t = await cl.use('tts');
    if (!t) return null;
    return {
      name: 'claude',
      async speak(text, hero) {
        const o = { language: 'uz' };
        if (CLAUDE_VOICE[hero]) o.voice = CLAUDE_VOICE[hero];
        for (let k = 0; k < 2; k++) {
          try { await t.speak(text, o); return; } catch (e) {
            if (e?.code === 'not_granted') throw fatal('not_granted');
            if (k || QUIET.includes(e?.code)) return;
            delete o.language; // oʻzbek tili qoʻllanmasa, standart til bilan qayta urinish
          }
        }
      },
      stop() { try { t.stop(); } catch { /* */ } }
    };
  },

  async browser() {
    const v = await findVoice(/^uz/i);
    return v ? browserVoice('browser', v, window.speechSynthesis) : null;
  },

  // Oʻzbekcha ovoz boʻlmasa: turkcha ovoz lotin yozuvidagi oʻzbekchani taxminan oʻqiydi (zaxira)
  async browser_tr() {
    const v = await findVoice(/^tr/i);
    return v ? browserVoice('browser_tr', v, window.speechSynthesis) : null;
  }
};

async function findVoice(re) {
  const ss = typeof window !== 'undefined' && window.speechSynthesis;
  if (!ss) return null;
  let voices = ss.getVoices();
  if (!voices.length) {
    await new Promise(r => { ss.addEventListener('voiceschanged', r, { once: true }); setTimeout(r, 1500); });
    voices = ss.getVoices();
  }
  return voices.find(x => re.test(x.lang)) || null;
}

function browserVoice(name, v, ss) {
  return {
    name,
    speak(text, hero) {
      return new Promise(res => {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = v; u.lang = v.lang; u.rate = 0.95; u.pitch = PITCH[hero] || 1;
        u.onend = u.onerror = res;
        ss.cancel(); ss.speak(u);
      });
    },
    stop() { ss.cancel(); }
  };
}

const ORDER = String(import.meta.env.VITE_VOICE_PROVIDERS || 'cloud,claude,browser,browser_tr').split(',').map(s => s.trim()).filter(s => PROVIDERS[s]);
if (!ORDER.includes('cloud')) ORDER.unshift('cloud'); // qahramonlarning oʻz ovozi doim birinchi
const disabled = new Set();
const listeners = new Set();
let active = null, backup = null, n = 0, auto = false;
try { auto = localStorage.getItem('mq-voice') === '1'; } catch { /* */ }

async function pick() {
  active = null; backup = null;
  for (const name of ORDER) {
    if (disabled.has(name)) continue;
    let p = null;
    try { p = await PROVIDERS[name](); } catch { p = null; }
    if (!p) continue;
    if (!active) active = p;
    else if (active.name === 'cloud') { backup = p; break; } // cloud topa olmagan gaplar uchun zaxira
    else break;
  }
  listeners.forEach(f => f());
}

export const voice = {
  get ready() { return !!active; },
  get provider() { return active?.name || null; },
  get auto() { return auto && !!active; },
  setAuto(v) { auto = !!v; try { localStorage.setItem('mq-voice', auto ? '1' : '0'); } catch { /* */ } listeners.forEach(f => f()); },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
  init: pick,
  /** Gapirish hodisalari: f('start', matn, qahramon) va f('end') — qahramon animatsiyasi uchun */
  onSpeak(f) { speakers.add(f); return () => speakers.delete(f); },
  stop() { n++; active?.stop(); backup?.stop(); emit('end'); },
  /** o.live — AI ning yangi javobi (boʻlaklab yaratiladi, umumiy keshga yozilmaydi) */
  async speak(text, hero, o = {}) {
    hero = heroKey(hero); // 'guide' → tanlangan yoʻlboshchi
    text = voiceText(text);
    if (!active || !text) return;
    const my = ++n, p = active;
    backup?.stop();
    emit('start', text, hero);
    try {
      const ok = await p.speak(text, hero, o);
      if (ok === false && backup && my === n) await backup.speak(text, hero);
    } catch (e) {
      if (e?.fatal && my === n) { disabled.add(p.name); await pick(); if (active) return voice.speak(text, hero, o); }
    } finally {
      if (my === n) emit('end'); // yangi gap boshlangan boʻlsa, uning animatsiyasi davom etadi
    }
  }
};
const speakers = new Set();
function emit(...a) { speakers.forEach(f => { try { f(...a); } catch { /* */ } }); }
