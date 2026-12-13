// Guruh roʻyxati bilan ishlash: nusxalangan ismlarni ajratish va bolalarga rasm taqsimlash.
// Sof funksiyalar (DOM yoʻq), testlarda toʻgʻridan-toʻgʻri tekshiriladi.
import { AVATARS } from './content.js';

// Excel/Word’dan nusxalangan roʻyxat: har qatorda bitta ism. Raqamlar («1.», «2)»), tab va
// ortiqcha boʻshliqlar olib tashlanadi; bir xil ism (katta-kichik harfdan qatʼi nazar) bir marta olinadi.
export function parseNames(text) {
  const seen = new Set();
  return String(text || '').split(/\r?\n/)
    .map(s => s.replace(/^\s*\d+\s*[.):\-–]?\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 80))
    .filter(s => {
      const k = s.toLowerCase();
      if (!s || seen.has(k)) return false;
      seen.add(k); return true;
    });
}

// Guruhda eng kam ishlatilgan rasmlarni tanlaydi: rasmlar soniga yetguncha hech biri takrorlanmaydi.
export function freeAvatars(used, n, list = AVATARS) {
  const cnt = Object.fromEntries(list.map(a => [a, 0]));
  for (const a of used) if (a in cnt) cnt[a]++;
  return Array.from({ length: n }, () => {
    const a = list.reduce((m, x) => (cnt[x] < cnt[m] ? x : m));
    cnt[a]++; return a;
  });
}
