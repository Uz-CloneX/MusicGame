// Mikrofon: bolaning nutqini matnga aylantirish (brauzerning Web Speech API si).
// Chrome/Edge da ishlaydi (internet kerak); qoʻllamaydigan brauzerda bola tayyor tugmalardan foydalanadi.
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const canListen = !!SR;

const ERR = {
  'not-allowed': 'Mikrofonga ruxsat berilmadi. Brauzer sozlamalarida ruxsat bering.',
  'service-not-allowed': 'Mikrofonga ruxsat berilmadi.',
  'no-speech': 'Ovoz eshitilmadi. Mikrofonni bosib, yana gapirib koʻring.',
  'audio-capture': 'Mikrofon topilmadi.',
  'network': 'Nutqni tanish uchun internet kerak.',
  'language-not-supported': 'Bu brauzer oʻzbekcha nutqni tanimaydi. Tugmalardan foydalaning.'
};

// onText(matn, yakuniymi) — gapirayotganda bir necha marta chaqiriladi; onEnd(xato matni | '')
export function listen({ lang = 'uz-UZ', onText, onEnd } = {}) {
  if (!SR) { onEnd?.('Bu brauzerda mikrofon orqali gapirish ishlamaydi. Tugmalardan foydalaning.'); return null; }
  const r = new SR();
  r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let finalText = '', err = '', ended = false;
  r.onresult = e => {
    let txt = '', fin = false;
    for (const res of e.results) { txt += res[0].transcript; if (res.isFinal) fin = true; }
    txt = txt.trim();
    if (fin) finalText = txt; else onText?.(txt, false);
  };
  r.onerror = e => { err = e.error === 'aborted' ? '' : ERR[e.error] || 'Nutqni tanib boʻlmadi. Yana urinib koʻring.'; };
  r.onend = () => {
    if (ended) return;
    ended = true;
    if (finalText) onText?.(finalText, true);
    onEnd?.(finalText ? '' : err);
  };
  try { r.start(); } catch { onEnd?.('Mikrofonni ishga tushirib boʻlmadi.'); return null; }
  return { stop() { try { r.stop(); } catch { /* */ } } };
}
