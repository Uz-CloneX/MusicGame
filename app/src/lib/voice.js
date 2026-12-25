// Ovoz provayderlari. Tartib .env dagi VITE_VOICE_PROVIDERS bilan belgilanadi (vergul bilan):
//   claude  — sahifa claude.ai ichida ochilganda Claude ovozi (sinov bosqichi uchun)
//   remote  — Supabase Edge Function «tts» orqali tashqi ovoz AI (keyinroq ulanadi)
//   browser — brauzerning oʻz ovozi, faqat oʻzbekcha ovoz oʻrnatilgan boʻlsa
//   browser_tr — oʻzbekcha ovoz boʻlmasa, turkcha ovoz (lotin yozuvini taxminan toʻgʻri oʻqiydi)
// Birinchi ishlagani tanlanadi; u ishdan chiqsa, keyingisiga oʻtiladi.
import { sb, SUPABASE_URL, SUPABASE_KEY } from './supabase.js';
import { heroKey } from './guidehero.js';

const CLAUDE_VOICE = { aziza: 'airy', zumrad: 'airy', barchin: 'airy', alpomish: 'buttery', dehqon: 'rounded', bobo: 'rounded', chol: 'rounded', usta: 'buttery' };
// brauzer ovozida qahramonlar ovoz balandligi bilan farqlanadi (qizcha — ingichka, bolakay — biroz ingichka)
const PITCH = { barchin: 1.35, alpomish: 1.12, aziza: 1.25, zumrad: 1.25, dehqon: 0.85, bobo: 0.8, chol: 0.85 };
const QUIET = ['rate_limited', 'busy', 'viewer_stopped', 'interrupted', 'replaced', 'cancelled', 'stopped'];
const fatal = code => Object.assign(new Error(code), { code, fatal: true });

const PROVIDERS = {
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

  async remote() {
    if (!sb) return null;
    let audio = null;
    return {
      name: 'remote',
      async speak(text, hero) {
        const { data: { session } } = await sb.auth.getSession();
        if (!session) throw fatal('no_session');
        const r = await fetch(`${SUPABASE_URL}/functions/v1/tts`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.access_token}`, apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, hero })
        });
        if (r.status === 501) throw fatal('not_configured');
        if (!r.ok) return;
        const url = URL.createObjectURL(await r.blob());
        audio = new Audio(url);
        await new Promise(res => { audio.onended = audio.onerror = audio.onpause = res; audio.play().catch(res); });
        URL.revokeObjectURL(url);
      },
      stop() { if (audio) audio.pause(); }
    };
  },

  async browser() {
    const ss = window.speechSynthesis;
    if (!ss) return null;
    let voices = ss.getVoices();
    if (!voices.length) {
      await new Promise(r => { ss.addEventListener('voiceschanged', r, { once: true }); setTimeout(r, 1500); });
      voices = ss.getVoices();
    }
    const v = voices.find(x => /^uz/i.test(x.lang));
    if (!v) return null;
    return browserVoice('browser', v, ss);
  },

  // Oʻzbekcha ovoz boʻlmasa: turkcha ovoz lotin yozuvidagi oʻzbekchani taxminan oʻqiydi (zaxira)
  async browser_tr() {
    const ss = window.speechSynthesis;
    if (!ss) return null;
    let voices = ss.getVoices();
    if (!voices.length) {
      await new Promise(r => { ss.addEventListener('voiceschanged', r, { once: true }); setTimeout(r, 1500); });
      voices = ss.getVoices();
    }
    const v = voices.find(x => /^tr/i.test(x.lang));
    return v ? browserVoice('browser_tr', v, ss) : null;
  }
};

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

const ORDER = String(import.meta.env.VITE_VOICE_PROVIDERS || 'claude,browser,browser_tr').split(',').map(s => s.trim()).filter(s => PROVIDERS[s]);
const disabled = new Set();
const listeners = new Set();
let active = null, n = 0, auto = false;
try { auto = localStorage.getItem('mq-voice') === '1'; } catch { /* */ }

async function pick() {
  active = null;
  for (const name of ORDER) {
    if (disabled.has(name)) continue;
    try { active = await PROVIDERS[name](); } catch { active = null; }
    if (active) break;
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
  stop() { n++; if (active) active.stop(); emit('end'); },
  async speak(text, hero) {
    hero = heroKey(hero); // 'guide' → tanlangan yoʻlboshchi
    text = String(text || '').trim().slice(0, 1200);
    if (!active || !text) return;
    const my = ++n, p = active;
    emit('start', text, hero);
    try { await p.speak(text, hero); } catch (e) {
      if (e?.fatal && my === n) { disabled.add(p.name); await pick(); if (active) return voice.speak(text, hero); }
    } finally {
      if (my === n) emit('end'); // yangi gap boshlangan boʻlsa, uning animatsiyasi davom etadi
    }
  }
};
const speakers = new Set();
function emit(...a) { speakers.forEach(f => { try { f(...a); } catch { /* */ } }); }
