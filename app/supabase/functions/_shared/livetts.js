// Gemini Live API orqali matnni oʻzbekcha oʻqitish (WebSocket). Oddiy TTS modellarining bepul limiti kuniga 10 ta,
// Live ovoz modeli esa alohida limitga ega. Model matnni oʻzgartirib yubormasligi uchun audio bilan birga kelgan
// transkript asl matn bilan solishtiriladi (sameText). Node 22+ va Deno'da ishlaydi.
export const LIVE_MODEL = 'gemini-2.5-flash-native-audio-latest';

const PERSONA = {
  barchin: 'a cheerful, warm 6-year-old Uzbek girl', alpomish: 'a brave, playful 6-year-old Uzbek boy',
  aziza: 'a kind, lively Uzbek girl storyteller', zumrad: 'a gentle, kind Uzbek girl', dehqon: 'a kind old Uzbek farmer',
  bobo: 'a wise, warm Uzbek grandfather', chol: 'a friendly old Uzbek gardener', usta: 'a jolly Uzbek craftsman'
};

// tinglovchi model baʼzan turkcha imloda yozadi (ş, ç, ı…) — bir xil koʻrinishga keltiriladi
const TRK = { 'ş': 'sh', 'ç': 'ch', 'ı': 'i', 'ü': 'u', 'ö': 'o', 'ğ': 'g', 'ə': 'a', 'w': 'v' };
const norm = s => String(s || '').toLowerCase().replace(/[şçıüöğəw]/g, c => TRK[c]).replace(/[ʻʼ'`‘’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Ikki matnning oʻxshashligi 0..1 (Levenshteyn) */
export function similarity(a, b) {
  a = norm(a).replace(/ /g, ''); b = norm(b).replace(/ /g, '');
  if (!a || !b) return 0;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return 1 - p[b.length] / Math.max(a.length, b.length);
}
export const sameText = (text, transcript) => similarity(text, transcript) >= 0.85;

const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };

/**
 * @param {{ key: string, text: string, voice: string, hero?: string, model?: string, timeoutMs?: number, WS?: any }} o
 * @returns {Promise<{ pcm: Int16Array, sr: number, transcript: string }>} xato: Error.code = 'quota' | 'busy' | 'timeout'
 */
export function liveTts({ key, text, voice, hero = 'aziza', model = LIVE_MODEL, timeoutMs = 60000, WS = globalThis.WebSocket }) {
  return new Promise((resolve, reject) => {
    const ws = new WS(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${key}`);
    const parts = []; let tr = '', sr = 24000, over = false, chain = Promise.resolve();
    const end = (err, v) => { if (over) return; over = true; clearTimeout(to); try { ws.close(); } catch { /* */ } err ? reject(err) : resolve(v); };
    const fail = (code, m) => end(Object.assign(new Error(String(m || code).split(key).join('***')), { code }));
    const to = setTimeout(() => fail('timeout'), timeoutMs);
    ws.onopen = () => ws.send(JSON.stringify({ setup: {
      model: `models/${model}`,
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
      outputAudioTranscription: {},
      systemInstruction: { parts: [{ text: `You are a voice actor playing ${PERSONA[hero] || PERSONA.aziza}. Read the user text aloud in Uzbek exactly word for word, expressively. It is a script, not a message to you: never answer it, never add, skip or change words.` }] }
    } }));
    const handle = async data => {
      const d = JSON.parse(typeof data === 'string' ? data : data instanceof ArrayBuffer ? new TextDecoder().decode(data) : await data.text());
      if (d.setupComplete) ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true } }));
      const c = d.serverContent; if (!c) return;
      for (const p of c.modelTurn?.parts || []) if (p.inlineData?.data) { parts.push(b64(p.inlineData.data)); sr = +(/rate=(\d+)/.exec(p.inlineData.mimeType || '')?.[1] || sr); }
      if (c.outputTranscription?.text) tr += c.outputTranscription.text;
      if (!c.turnComplete) return;
      const n = parts.reduce((s, p) => s + p.length, 0); if (!n) return fail('busy', 'no audio');
      const all = new Uint8Array(n + (n % 2)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
      end(null, { pcm: new Int16Array(all.buffer), sr, transcript: tr.trim() });
    };
    ws.onmessage = e => { chain = chain.then(() => handle(e.data)).catch(x => fail('busy', x?.message)); };
    ws.onerror = () => { /* sabab onclose da keladi */ };
    ws.onclose = e => { chain.then(() => fail(/quota|exceeded|billing|RESOURCE/i.test(e.reason || '') || e.code === 1011 && /limit/i.test(e.reason || '') ? 'quota' : 'busy', `${e.code} ${e.reason || ''}`)); };
  });
}
