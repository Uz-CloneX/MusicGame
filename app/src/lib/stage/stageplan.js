// Qaysi sahifada sahna koʻrinadi va qahramonlar nimani ushlaydi. Sof funksiya (testlanadi).
//   inst — cholgʻu; mystery — «ovozidan top» topshirigʻi: cholgʻu koʻrsatilmaydi (faqat raqs), aks holda javob maʼlum boʻlib qoladi
const SAFE = { play: 1, beat: 1, echo: 1 }; // bu topshiriqlarda cholgʻu baribir ekranda yozilgan
export function stagePlan(h, { task = null } = {}) {
  let m;
  if ((m = /^uskuna-([a-z]+)$/.exec(h))) return { inst: m[1], mini: 1 };
  if ((m = /^uskunalar-dj-([a-z]+)$/.exec(h))) return { inst: m[1], mini: 1 };
  if ((m = /^chal-([a-z]+)-/.exec(h))) return { inst: m[1], mini: 1 };
  if (/^uskunalar-(oyin|oyin-z|farq)$/.test(h)) return { mystery: true, mini: 1 };
  if (h === 'uskunalar-bastakor' || /^kuyyarat-\d/.test(h)) return { inst: 'dutor', mini: 1 };
  if (h === 'uskunalar-loop') return { mini: 1 };
  if (h === 'ustaxona') return { at: '.ws > div', mini: 1 };
  if (h === 'xarita-sahna') return { at: '#xaritaH' };
  if (/^xarita-/.test(h)) return { at: '.map' };
  if (h.startsWith('bekat-') && task) return SAFE[task.type] && task.inst ? { inst: task.inst, mini: 1 } : { mystery: true, mini: 1 };
  return null;
}
