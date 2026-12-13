// Yuborilmagan natijalar navbati (bogʻchada internet uzilib qolsa natija yoʻqolmasin).
// Natija avval qurilmaga (localStorage) yoziladi, internet tiklanganda tartib bilan yuboriladi.
// Sof modul: saqlash joyi va yuborish funksiyasi tashqaridan beriladi (testlarda soxta).

const KEY = 'mq-outbox';
const MAX_ITEMS = 300;
const MAX_AGE = 30 * 864e5; // 30 kundan eski yozuv tashlanadi

// Tarmoq xatosimi (qayta urinish mumkin) yoki maʼlumot/ruxsat xatosimi
export function isNetErr(error, status) {
  if (!error) return false;
  if (status === 0 || status >= 500 || status === 408 || status === 429) return true;
  const m = String(error.message || error.name || error.code || error);
  return /fetch|network|timeout|timed out|abort|load failed|offline|ECONN|ENOTFOUND/i.test(m);
}

export function createOutbox(storage) {
  const read = () => { try { const v = JSON.parse(storage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = list => { try { if (list.length) storage.setItem(KEY, JSON.stringify(list)); else storage.removeItem(KEY); } catch { /* xotira toʻla */ } };
  let busy = false;
  return {
    list: read,
    count: student => read().filter(x => !student || x.student === student).length,
    add(item) {
      const list = read();
      list.push({ id: Math.random().toString(36).slice(2) + Date.now().toString(36), at: Date.now(), tries: 0, ...item });
      write(list.slice(-MAX_ITEMS));
    },
    // send(item) → 'ok' | 'retry' (tarmoq yoʻq: toʻxtash) | 'skip' (hozir mumkin emas: keyinroq) | 'drop' (yaroqsiz)
    // yoki { step } — yozuvning bir qismi yuborildi, qolgani saqlanadi
    async flush(send) {
      if (busy) return { sent: 0, left: read().length };
      busy = true;
      let sent = 0;
      try {
        const now = Date.now();
        for (const item of read()) {
          if (now - item.at > MAX_AGE) { write(read().filter(x => x.id !== item.id)); continue; }
          let r;
          try { r = await send(item); } catch { r = 'retry'; }
          if (r && typeof r === 'object') { write(read().map(x => (x.id === item.id ? { ...x, ...r, tries: x.tries + 1 } : x))); break; }
          if (r === 'ok' || r === 'drop') { write(read().filter(x => x.id !== item.id)); if (r === 'ok') sent++; continue; }
          if (r === 'retry') { write(read().map(x => (x.id === item.id ? { ...x, tries: x.tries + 1 } : x))); break; }
          // 'skip': boshqa bola uchun — keyingisiga oʻtamiz
        }
      } finally { busy = false; }
      return { sent, left: read().length };
    }
  };
}
