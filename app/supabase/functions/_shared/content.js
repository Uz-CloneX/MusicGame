// Oʻyin kontenti: bekatlar, tovushlar, qahramonlar, mezonlar.
// Yagona manba: brauzer (src/lib/content.js orqali), Edge Function (Deno) va seed skripti shu fayldan oladi.
// Faqat sof JS boʻlsin: DOM yoki Node API ishlatmang.

export const SND = {
  dutor: 'Dutor', rubob: 'Rubob', doira: 'Doira', nay: 'Nay', karnay: 'Karnay', qongiroq: 'Qoʻngʻiroqcha',
  eshak: 'Eshak', ari: 'Ari', mashina: 'Mashina', ketmon: 'Ketmon', yomgir: 'Yomgʻir',
  alla: 'Alla kuyi', raqs: 'Raqs kuyi', tantana: 'Tantanali kuy', xalq: 'Xalq kuyi', zamonaviy: 'Zamonaviy kuy'
};

export const HER = {
  aziza: { n: 'Aziza', robe: '#e94f8a', r2: '#ffd23f', hat: '#c2185b', girl: 1 },
  dehqon: { n: 'Dehqon bobo', robe: '#3a9d4a', r2: '#f2b21c', hat: '#222', mus: 1 },
  zumrad: { n: 'Zumrad', robe: '#0f8b8d', r2: '#f2b21c', hat: '#d7263d', girl: 1 },
  bobo: { n: 'Ali bobo', robe: '#2f5fb3', r2: '#f2b21c', salla: 1, beard: '#f4f4f4' },
  chol: { n: 'Bogʻbon', robe: '#8a4b20', r2: '#e7a35d', hat: '#222', beard: '#5a3410' },
  usta: { n: 'Usta', robe: '#d7263d', r2: '#2f5fb3', hat: '#0f8b8d', mus: 1 }
};

// q/Q — qisqa/uzun qarsak, d/D — qisqa/uzun depsinish
export const RTOK = { q: ['clap', 0, 'Qisqa qarsak'], Q: ['clap', 1, 'Uzun qarsak'], d: ['stomp', 0, 'Qisqa depsinish'], D: ['stomp', 1, 'Uzun depsinish'] };
export const toks = p => String(p || '').split(/\s+/).filter(k => RTOK[k]);

export const CRIT = [
  ['c1', 'Milliy cholgʻularni ovozidan taniydi'],
  ['c2', 'Xalq va zamonaviy kuylarni farqlaydi'],
  ['c3', 'Kuy kayfiyatini aniqlaydi'],
  ['c4', 'Ritmni his qiladi va takrorlaydi'],
  ['c5', 'Musiqiy atamalarni biladi']
];
export const LV = { 1: 'Boshlangʻich', 2: 'Oʻrta', 3: 'Yuqori' };

export const WELCOME = 'Salom, bolajonlar! Men Azizaman. Bugun ertaklar olami boʻylab musiqiy sayohatga chiqamiz!';
export const PRAISE = ['Barakalla!', 'Ofarin!', 'Juda zoʻr!', 'Qoyil!'];
export const ORD = ['Birinchi', 'Ikkinchi', 'Uchinchi', 'Toʻrtinchi', 'Beshinchi', 'Oltinchi'];
export const starsOf = p => (p >= 90 ? 3 : p >= 60 ? 2 : p > 0 ? 1 : 0);

// Bola tanlaydigan rasmlar (ism belgisi) va rasmli PIN uchun 6 ta belgi
export const AV_NAME = {
  dutor: 'Dutor', rubob: 'Rubob', doira: 'Doira', nay: 'Nay', karnay: 'Karnay', qongiroq: 'Qoʻngʻiroqcha',
  tarvuz: 'Tarvuz', sandiq: 'Sandiq', ari: 'Ari', eshak: 'Eshak', mashina: 'Mashina', yomgir: 'Yomgʻir',
  olma: 'Olma', quyosh: 'Quyosh', oy: 'Oy', yulduz: 'Yulduz', gul: 'Gul', baliq: 'Baliq', mushuk: 'Mushuk',
  qush: 'Qush', kapalak: 'Kapalak', anor: 'Anor', uzum: 'Uzum', choynak: 'Choynak', kema: 'Kema', daraxt: 'Daraxt'
};
export const AVATARS = Object.keys(AV_NAME);
export const PIN_ICONS = ['dutor', 'doira', 'nay', 'karnay', 'tarvuz', 'qongiroq'];

export const DEF = [
  { id: 'xazina', ord: 1, title: 'Xazina', hero: 'dehqon', icon: 'sandiq', color: '#e0a419', active: true,
    speech: ['Assalomu alaykum, bolajonlar! Bilasizmi, hamma tovushlar ikki xil boʻladi?', 'Musiqiy tovushlar — dutor, doira, qoʻngʻiroqcha. Shovqinli tovushlar — mashina, ari, eshak ovozi.', 'Har bir rasmni bosib tinglang va toʻgʻrisini tanlang!'],
    tasks: [
      { type: 'sort', q: 'Faqat musiqiy tovushlarni tanla', items: [{ s: 'dutor', l: 'Dutor', ok: true }, { s: 'eshak', l: 'Eshak', ok: false }, { s: 'doira', l: 'Doira', ok: true }, { s: 'ketmon', l: 'Ketmon', ok: false }, { s: 'nay', l: 'Nay', ok: true }, { s: 'ari', l: 'Ari', ok: false }, { s: 'qongiroq', l: 'Qoʻngʻiroqcha', ok: true }, { s: 'mashina', l: 'Mashina', ok: false }] },
      { type: 'sort', q: 'Endi faqat shovqinli tovushlarni tanla', items: [{ s: 'yomgir', l: 'Yomgʻir', ok: true }, { s: 'karnay', l: 'Karnay', ok: false }, { s: 'mashina', l: 'Mashina', ok: true }, { s: 'rubob', l: 'Rubob', ok: false }, { s: 'ari', l: 'Ari', ok: true }, { s: 'eshak', l: 'Eshak', ok: true }] }
    ] },
  { id: 'zumrad', ord: 2, title: 'Zumrad va Qimmat', hero: 'zumrad', icon: 'nay', color: '#0f8b8d', active: true,
    speech: ['Salom, doʻstlar! Men Zumradman. Kuylarni tinglashni juda yaxshi koʻraman.', 'Kuy ham xuddi odamdek quvonadi, mayin yoki tantanali yangraydi.', 'Tinglang va kuyning kayfiyatini toping!'],
    tasks: [
      { type: 'quiz', q: 'Bu kuy qanday kayfiyatda?', s: 'alla', opts: ['Quvnoq, oʻynoqi', 'Mayin, sokin (alla)', 'Tantanali'], a: 1 },
      { type: 'quiz', q: 'Bu kuy-chi?', s: 'raqs', opts: ['Quvnoq, raqsbop', 'Gʻamgin', 'Sokin'], a: 0 },
      { type: 'quiz', q: 'Bu kuy qanday yangrayapti?', s: 'tantana', opts: ['Mayin', 'Tantanali, bayramona', 'Gʻamgin'], a: 1 },
      { type: 'quiz', q: 'Bu xalq kuyimi yoki zamonaviy kuymi?', s: 'xalq', opts: ['Xalq kuyi — dutor va doira', 'Zamonaviy kuy — sintezator va baraban'], a: 0 },
      { type: 'quiz', q: 'Bu-chi? Xalq kuyimi yoki zamonaviy?', s: 'zamonaviy', opts: ['Xalq kuyi — dutor va doira', 'Zamonaviy kuy — sintezator va baraban'], a: 1 }
    ] },
  { id: 'alibobo', ord: 3, title: 'Ali bobo', hero: 'bobo', icon: 'doira', color: '#d7263d', active: true,
    speech: ['Xush kelibsizlar, bolalar! Sizlarni koʻrib juda xursandman.', 'Mening bekatimda blits-viktorina! Tez va toʻgʻri javob bering.'],
    tasks: [
      { type: 'quiz', q: 'Birga cholgʻu chaladigan bir guruh odamlar nima deb ataladi?', opts: ['Ansambl', 'Tomoshabin', 'Rassom'], a: 0 },
      { type: 'quiz', q: 'Orkestrni kim boshqaradi?', opts: ['Tomoshabin', 'Dirijyor', 'Oshpaz'], a: 1 },
      { type: 'quiz', q: 'Onajon bolasini uxlatayotib qanday qoʻshiq aytadi?', opts: ['Marsh', 'Raqs', 'Alla'], a: 2 },
      { type: 'quiz', q: 'Musiqa yozadigan odam kim?', opts: ['Kompozitor', 'Shoir', 'Rassom'], a: 0 },
      { type: 'quiz', q: 'Tinglang! Doira qanday cholgʻu?', s: 'doira', opts: ['Torli', 'Zarbli', 'Puflab chalinadigan'], a: 1 }
    ] },
  { id: 'tarvuz', ord: 4, title: 'Oltin tarvuz', hero: 'chol', icon: 'tarvuz', color: '#3a9d4a', active: true,
    speech: ['Bugun Aziza bilan tugʻilgan kunga boryapmiz. Sovgʻasiz borib boʻlmaydi-ku!', 'Keling, qarsak va depsinish bilan quvnoq raqs sovgʻa qilamiz.', 'Avval belgilarni koʻring, tinglang, keyin xuddi shunday takrorlang!'],
    tasks: [
      { type: 'rhythm', q: 'Ritmni takrorla', p: 'q q Q' },
      { type: 'rhythm', q: 'Endi oyoqlar bilan', p: 'd d D' },
      { type: 'rhythm', q: 'Qarsak va depsinish birga', p: 'q q d d Q' }
    ] },
  { id: 'bozor', ord: 5, title: 'Cholgʻular bozori', hero: 'usta', icon: 'karnay', color: '#2f5fb3', active: true,
    speech: ['Assalomu alaykum! Men cholgʻu yasaydigan ustaman.', 'Bozorimizda milliy cholgʻular koʻp. Ularni ovozidan taniy olasizmi?'],
    tasks: [
      { type: 'quiz', q: 'Qaysi cholgʻu chalyapti?', s: 'nay', opts: ['Dutor', 'Nay', 'Karnay'], icons: ['dutor', 'nay', 'karnay'], a: 1 },
      { type: 'quiz', q: 'Bu qaysi cholgʻu?', s: 'doira', opts: ['Doira', 'Qoʻngʻiroqcha', 'Rubob'], icons: ['doira', 'qongiroq', 'rubob'], a: 0 },
      { type: 'quiz', q: 'Bu-chi?', s: 'karnay', opts: ['Nay', 'Dutor', 'Karnay'], icons: ['nay', 'dutor', 'karnay'], a: 2 },
      { type: 'quiz', q: 'Tinglang, qaysi cholgʻu?', s: 'dutor', opts: ['Dutor', 'Doira', 'Karnay'], icons: ['dutor', 'doira', 'karnay'], a: 0 }
    ] },
  { id: 'xotira', ord: 6, title: 'Xotira bogʻi', hero: 'aziza', icon: 'qongiroq', color: '#e94f8a', active: true,
    speech: ['Salom! Men yana Azizaman. Bu sehrli bogʻda cholgʻular yashirinib olgan.', 'Ularning ovozini yaxshi eslab qolsangiz, hammasini topamiz!'],
    tasks: [
      { type: 'match', q: 'Ovozi bir xil kartochkalarni top', items: ['dutor', 'doira', 'nay'] },
      { type: 'seq', q: 'Cholgʻular qaysi tartibda chaldi?', items: ['doira', 'nay', 'dutor'] },
      { type: 'tf', q: 'Tinglang! Bu karnay ovozi.', a: true, s: 'karnay' },
      { type: 'tf', q: 'Alla — bu quvnoq raqs kuyi.', a: false, c: 'c3' },
      { type: 'match', q: 'Endi toʻrtta juftni top', items: ['rubob', 'karnay', 'qongiroq', 'doira'] }
    ] }
];

// Topshiriq turlari (oʻyin shablonlari). Yangi tur qoʻshilsa: cleanTask, taskSpeech, prompts.js (evalAnswer, SHAPE),
// oʻyin (src/game/main.js) va muharrir (src/admin/main.js) ham yangilanadi.
export const TYPES = {
  quiz: 'Savol (variantli)',
  sort: 'Tovush saralash',
  rhythm: 'Ritm',
  match: 'Xotira oʻyini (juftini top)',
  seq: 'Tovushlar ketma-ketligi',
  tf: 'Toʻgʻri yoki notoʻgʻri'
};
// Cholgʻu tovushlari (xotira va ketma-ketlik oʻyinlari uchun rasmi bor tovushlar)
export const INSTR = ['dutor', 'rubob', 'doira', 'nay', 'karnay', 'qongiroq'];
// Bekat belgilari (src/lib/art.js dagi IC kalitlari bilan bir xil)
export const ICONS = ['nota', 'sandiq', 'tarvuz', 'dutor', 'rubob', 'doira', 'nay', 'karnay', 'qongiroq', 'eshak', 'ari', 'mashina', 'ketmon', 'yomgir'];
export const COLORS = ['#e0a419', '#0f8b8d', '#d7263d', '#3a9d4a', '#2f5fb3', '#e94f8a', '#8a4b20'];

// Topshiriqni bola uchun ovoz chiqarib oʻqiladigan matnga aylantirish
export function taskSpeech(t) {
  if (!t) return '';
  const q = t.q || '';
  if (t.type === 'quiz') return q + ' ' + (t.opts || []).map((o, i) => `${ORD[i] || i + 1}: ${o}.`).join(' ');
  if (t.type === 'sort') return q + '. Rasmlar: ' + (t.items || []).map(x => x.l).join(', ') + '.';
  if (t.type === 'match') return q + '. Kartochkalarni bosing, ovozi bir xil boʻlgan juftlarni toping.';
  if (t.type === 'seq') return q + '. Avval tovushlarni tinglang, soʻng xuddi shu tartibda bosing.';
  if (t.type === 'tf') return q + ' Toʻgʻrimi yoki notoʻgʻrimi?';
  return q + '. Avval naqshni tinglang, soʻng takrorlang.';
}

// Topshiriq qaysi etnomadaniy mezonni (CRIT) rivojlantiradi. Topshiriqda "c" boʻlsa, oʻsha ustun.
const MOOD = ['alla', 'raqs', 'tantana'], STYLE = ['xalq', 'zamonaviy'];
export function taskCrit(t) {
  if (!t) return 'c5';
  if (/^c[1-5]$/.test(t.c || '')) return t.c;
  if (t.type === 'rhythm') return 'c4';
  if (t.type === 'sort' || t.type === 'match' || t.type === 'seq') return 'c1';
  if (MOOD.includes(t.s)) return 'c3';
  if (STYLE.includes(t.s)) return 'c2';
  if (INSTR.includes(t.s)) return 'c1';
  return 'c5';
}

// Topshiriqni tekshirish va tozalash (muharrir va AI generatori uchun umumiy)
export function cleanTask(x, type = x && x.type) {
  const t = cleanTask0(x, type);
  if (t && /^c[1-5]$/.test(x.c || '')) t.c = x.c;
  return t;
}
function cleanTask0(x, type) {
  if (!x || typeof x !== 'object') return null;
  const str = v => String(v ?? '').trim().slice(0, 200), q = str(x.q);
  if (!q) return null;
  if (type === 'quiz') {
    const opts = (Array.isArray(x.opts) ? x.opts : []).map(str).filter(Boolean).slice(0, 4);
    if (opts.length < 2) return null;
    const a = Math.round(+x.a);
    if (!(a >= 0 && a < opts.length)) return null;
    const t = { type: 'quiz', q, opts, a };
    if (SND[x.s]) t.s = x.s;
    if (Array.isArray(x.icons) && x.icons.length === opts.length) t.icons = x.icons.map(i => String(i).slice(0, 20));
    return t;
  }
  if (type === 'sort') {
    const items = (Array.isArray(x.items) ? x.items : []).filter(i => i && SND[i.s]).map(i => ({ s: i.s, l: str(i.l) || SND[i.s], ok: i.ok === true })).slice(0, 8);
    if (items.length < 2 || !items.some(i => i.ok)) return null;
    return { type: 'sort', q, items };
  }
  if (type === 'rhythm') {
    const p = toks(x.p).slice(0, 8).join(' ');
    return p ? { type: 'rhythm', q, p } : null;
  }
  if (type === 'match') {
    // takrorlanmaydigan 2–6 ta cholgʻu: har biridan 2 tadan kartochka
    const items = [...new Set((Array.isArray(x.items) ? x.items : []).map(String).filter(k => INSTR.includes(k)))].slice(0, 6);
    return items.length >= 2 ? { type: 'match', q, items } : null;
  }
  if (type === 'seq') {
    const items = [...new Set((Array.isArray(x.items) ? x.items : []).map(String).filter(k => INSTR.includes(k)))].slice(0, 5);
    return items.length >= 2 ? { type: 'seq', q, items } : null;
  }
  if (type === 'tf') {
    if (typeof x.a !== 'boolean') return null;
    const t = { type: 'tf', q, a: x.a };
    if (SND[x.s]) t.s = x.s;
    return t;
  }
  return null;
}
