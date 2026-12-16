// Xatolar jurnali uchun filtr (sof JS — testlanadi): qaysi xatolar yuborilmaydi.
const NOISE = [
  /ResizeObserver loop/i, /^Script error\.?$/i, /Non-Error promise rejection/i, /AbortError/i,
  /The play\(\) request was interrupted/i, /NotAllowedError/i,
  // internet uzilishi — oʻyin buni oʻzi koʻtaradi (navbat), xato emas
  /Failed to fetch/i, /Load failed/i, /NetworkError/i, /network ?error/i, /timeout|timed out/i
];

/** Xabarni yuborish kerakmi: boʻsh, shovqin yoki begona manbadan boʻlsa — yoʻq */
export function shouldReport(message, stack = '', origin = '') {
  const m = String(message || '').trim();
  if (!m || NOISE.some(r => r.test(m))) return false;
  if (/(chrome|moz|safari)-extension:\/\//.test(stack)) return false;
  // stekda bizning manzil umuman boʻlmasa (begona skript), yubormaymiz; stek yoʻq boʻlsa — yuboramiz
  if (stack && origin && /https?:\/\//.test(stack) && !stack.includes(origin)) return false;
  return true;
}
