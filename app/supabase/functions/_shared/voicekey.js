// Qahramon ovozlari: qahramon → Gemini TTS ovozi va «ovoz + matn» kaliti (fayl nomi).
// Bir xil kalit brauzerda, ovoz paketi skriptida (scripts/gen-voice.mjs) va tts Edge Function'da ishlatiladi.
export const TTS_MODEL = 'gemini-3.8-flash-tts';
export const VOICE = {
  barchin: 'Leda', alpomish: 'Puck',          // yoʻlboshchilar: yosh qizcha / quvnoq bolakay
  aziza: 'Aoede', zumrad: 'Laomedeia',          // qizlar
  dehqon: 'Charon', bobo: 'Algenib', chol: 'Gacrux', usta: 'Orus'  // kattalar
};
export const voiceOf = hero => VOICE[hero] || VOICE.aziza;
/** Ovozga beriladigan matn: ortiqcha boʻshliqlar va belgilar tozalanadi */
export const voiceText = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
// cyrb53 — tez, barqaror 53 bitli xesh (brauzerda ham, Node/Deno'da ham bir xil)
function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (2097152 * (h2 >>> 0) + (h1 >>> 0)).toString(36);
}
/** Fayl kaliti: ovoz + matn (model kalitga kirmaydi — bepul limit tugasa, boshqa TTS modeli bilan davom etiladi) */
export const voiceKey = (voice, text) => cyrb53(`${voice}|${voiceText(text)}`);
/** Bepul tarifda har bir model kuniga ~10 ta soʻrov beradi — navbat bilan ishlatiladi */
export const TTS_MODELS = [TTS_MODEL, 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts', 'gemini-3.8-flash-lite-tts'];
