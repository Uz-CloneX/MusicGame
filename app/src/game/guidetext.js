// Yoʻlboshchi qahramon har bir sahifada nima deydi: emotsiya + matn.
// Matn = qahramonning oʻz iborasi (emotsiyaga mos) + sahifa tushuntirishi.
// quiet — sahifaning oʻzi gapiradi (bekat, mavzu, dars qadamlari): yoʻlboshchi matnni koʻrsatadi, lekin ovoz chiqarmaydi.
import { MAPS, HER } from '../lib/content.js';
import { SECTION } from '../../supabase/functions/_shared/learn-sec.js';
import { INST } from '../lib/instruments.js';
import { lessonsFor } from '../lib/songs.js';

export const EMOS = ['joy', 'wow', 'think', 'praise', 'cheer', 'dance'];

const INTJ = {
  barchin: {
    joy: ['Qanday zoʻr!', 'Hurraa!'], wow: ['Voy-voy!', 'Voy, qarang-a!'], think: ['Keling, oʻylab koʻramiz.', 'Hmm, nima qilsak ekan?'],
    praise: ['Barakalla!', 'Ofarin!'], cheer: ['Qani, birga sinab koʻramiz!', 'Xavotir olma, men yoningdaman!'], dance: ['Doiramni chalaman, sen raqsga tush!', 'Qani, raqsga!']
  },
  alpomish: {
    joy: ['Zoʻr-ku!', 'Yashasin!'], wow: ['Ana xolos!', 'Voy-boʻ!'], think: ['Hmm, bu yerda nima bor ekan?', 'Qani, oʻylab koʻraylik.'],
    praise: ['Barakalla, botir!', 'Qoyil!'], cheer: ['Botirlar qoʻrqmaydi!', 'Yana bir urinib koʻramiz!'], dance: ['Doʻmbiramni chalaman, qani, raqsga!', 'Ritmga mos qadam tashlaymiz!']
  }
};

export const GREET = {
  barchin: 'Salom! Men Barchinoyman. Doiram bilan seni musiqiy sayohatga olib boraman. Har bir sahifada nima qilishni aytib turaman.',
  alpomish: 'Salom, doʻstim! Men Alpomishman. Doʻmbiram bilan har bir sahifada senga yoʻl koʻrsataman. Botirlar qoʻrqmaydi — ketdik!'
};
export const BYE = { // almashtirilganda
  barchin: 'Endi men, Barchinoy, sen bilanman!', alpomish: 'Endi men, Alpomish, sen bilanman!'
};

const MAPX = {
  maqom: 'Bu yerda qadimiy maqom kuylarini tinglaymiz.', qoshiq: 'Xalq qoʻshiqlarini kuylaymiz va ularni ovozidan topamiz.',
  cholgu: 'Cholgʻularni ovozidan tanishni oʻrganamiz.', bayram: 'Bayram kuylari bilan quvonamiz.',
  raqs: 'Ritmga mos qarsak chalib, raqsga tushamiz.', kosmos: 'Yulduzlar orasida musiqa sirlarini ochamiz.',
  orkestr: 'Orkestrdagi cholgʻular bilan tanishamiz.', sahna: 'Katta sahnada kuy chalamiz va kuylaymiz.'
};
const FAMX = {
  chertma: n => `Bu — ${n}! Uning torlarini barmoq bilan chertib chalishadi. Torlarni bosib koʻr, qanday yoqimli ovoz!`,
  kamonli: n => `Bu — ${n}! Uni kamon bilan torlarini ishqalab chalishadi. Tugmalarni bosib, ovozini choʻzib eshit!`,
  urma: n => `Bu — ${n}! Uning torlariga choʻpchalar bilan urib chalishadi. Qani, torlarini bosib koʻr!`,
  puflama: n => `Bu — ${n}! U puflab chalinadi. Tugmalarni bos — ${n} sen uchun kuylaydi!`,
  zarbli: n => `Bu — ${n}! U urib chalinadi. Qani, zarblarni bosib, oʻz ritmingni chal!`,
  klavishli: n => `Bu — ${n}! Uning klavishlarini barmoq bilan bosib chalishadi. Klavishlarni bosib koʻr!`,
  tilchali: n => `Bu — ${n}! Uning metall tilchasini barmoq bilan chertib chalishadi.`
};
const GEARX = {
  djpult: 'Bu — DJ pulti: ikkita deka va mikser. «Play»ni bos, keyin tugmalarni burab koʻr!',
  vinil: 'Bu — vinil pleyer. Plastinkani aylantirib, scratch qilib koʻr!',
  mikser: 'Bu — DJ mikser. Ikki qoʻshiqni bir-biriga ulaymiz: surgichni sekin sur!',
  sempler: 'Bu — sempler. Rangli padlarni bosib, oʻz ritmingni yasa!',
  drummashina: 'Bu — drum-mashina. Kataklarni yoqib, baraban ritmini tuz!',
  launchpad: 'Bu — Launchpad. Rangli tugmalarni bosib, qoʻshiq boʻlaklarini yoq!'
};

/** Sahifa uchun {emo, body, quiet}; info.title — bekat nomi (asosiy sahifa bilmaydi) */
export function pageLine(h, info = {}) {
  const L = (emo, body, quiet = false) => ({ emo, body, quiet });
  if (h === 'xarita') return L('wow', 'Bu — Musiqiy ertaklar olami xaritasi! Har bir bekatda ertak qahramonlari seni kutyapti. Bekatni bosamiz, topshiriqlarni bajarib, yulduzlar yigʻamiz!');
  if (h.startsWith('xarita-')) {
    const m = MAPS.find(x => x.id === h.slice(7));
    return L('wow', m ? `Bu — «${m.n}» sayohati! ${MAPX[m.id] || ''} Bekatlarni birma-bir bosib oʻtamiz.`.replace('  ', ' ') : 'Yangi sayohat! Bekatlarni birma-bir bosib oʻtamiz.');
  }
  if (h.startsWith('mukofot')) return L('praise', 'Hamma bekatlardan oʻtding! Mana sening mukofotlaring. Sen haqiqiy musiqachisan!');
  if (h.startsWith('bekat-')) return L('cheer', `${info.title ? `«${info.title}» bekatiga keldik. ` : ''}Ertak qahramonini diqqat bilan tingla, keyin topshiriqni bajar. Qiyin boʻlsa, men yordam beraman!`, true);
  if (h === 'uskunalar') return L('wow', 'Bu — cholgʻular xonasi! Milliy cholgʻularimiz ham, zamonaviy cholgʻular ham shu yerda. Bittasini tanla-da, chalib koʻr!');
  if (h === 'uskunalar-milliy') return L('joy', 'Bular — oʻzbek milliy cholgʻulari: dutor, doira, nay, karnay va boshqalar. Rasmini bos, keyin tugmalarni bosib chal!');
  if (h === 'uskunalar-zamonaviy') return L('wow', 'Bular — zamonaviy cholgʻular: fortepiano, gitara, skripka, baraban. Qaysi biri senga yoqadi? Bosib, ovozini eshit!');
  if (h === 'uskunalar-oyin' || h === 'uskunalar-oyin-z') return L('think', 'Oʻyin vaqti! Cholgʻu ovozini tingla va qaysi cholgʻu ekanini top. Diqqat bilan tinglaymiz!');
  if (h === 'uskunalar-farq') return L('think', 'Bu cholgʻu milliymi yoki zamonaviymi? Ovozini tinglab, toʻgʻri javobni bos!');
  if (h === 'uskunalar-bastakor') return L('wow', 'Bu — Bastakor! Bu yerda oʻz kuyingni yozasan. Rangli notalarni katakchalarga qoʻy, keyin chalib eshit!');
  if (h === 'uskunalar-loop') return L('dance', 'Loop studiyasi! Kataklarni bosib ritm yasaymiz, u toʻxtovsiz aylanib chalaveradi.');
  if (h === 'uskunalar-dj') return L('dance', 'DJ uskunalari! Haqiqiy DJlar shular bilan musiqa ijro etadi. Birini tanlab koʻr!');
  if (h.startsWith('uskunalar-dj-')) return L('dance', GEARX[h.slice(13)] || 'DJ uskunasi! Tugmalarni bosib koʻr.');
  if (h.startsWith('uskuna-')) {
    const x = INST[h.slice(7)];
    return L('wow', x ? (FAMX[x.fam] || FAMX.zarbli)(x.n) : 'Cholgʻuni bosib chalib koʻr!');
  }
  if (h === 'organish') return L('think', 'Bu — Oʻrganish boʻlimi. Bu yerda musiqa sirlarini bilib olamiz: tinglaymiz, kuylaymiz, chalishni va kuy yaratishni oʻrganamiz. Qaysi boʻlimni tanlaysan?');
  if (h.startsWith('organish-')) {
    const s = SECTION[h.slice(9)];
    return L('think', s ? `«${s.n}» boʻlimi. ${s.d} Mavzuni tanla, men senga aytib beraman!` : 'Mavzuni tanla!');
  }
  if (h.startsWith('mavzu-')) return L('think', 'Mavzuni diqqat bilan tinglaymiz. Savoling boʻlsa, «Suhbat» tugmasini bos!', true);
  if (h === 'chal') return L('joy', 'Chalishni oʻrganamiz! Cholgʻuni tanla. Avval kuyni tinglaymiz, keyin qadamma-qadam birga chalamiz.');
  if (h.startsWith('chal-')) {
    const [id, sid] = h.slice(5).split('-'), x = INST[id];
    if (!x) return L('joy', 'Cholgʻuni tanla!');
    if (!sid) return L('joy', `${x.n}da qaysi kuyni chalamiz? Osonidan boshlaymiz — yulduzlar yigʻib, qiyinrogʻiga oʻtamiz!`);
    // kuy nomi sahifada yozilgan; gap umumiy — oldindan yozib olingan ovoz hamma darsda ishlaydi
    return L('cheer', 'Yangi kuyni oʻrganamiz! Avval «Tingla»ni bos, keyin yonib turgan tugmalarni ketma-ket bos. Shoshilmaymiz!');
  }
  if (h === 'djmaktab') return L('dance', 'DJ maktabiga xush kelibsan! Har bir darsda haqiqiy DJ pultida bitta yangi usulni oʻrganamiz.');
  if (h.startsWith('djmaktab-')) return L('dance', 'Topshiriqni oʻqib beraman — koʻrsatilgan tugmani top va bos!', true);
  if (h === 'kuyyarat') return L('wow', 'Bugun bastakor boʻlamiz! Sakkizta darsda oʻz kuyingni yaratishni oʻrganasan. Birinchi darsdan boshlaymiz!');
  if (h.startsWith('kuyyarat-')) return L('think', 'Notalarni katakchalarga qoʻyib, oʻz kuyingni tuz. Keyin «Tekshirish»ni bos!', true);
  if (h === 'ustaxona') return L('joy', 'Ustaxonaga xush kelibsan! Bu yerda kuy yasaymiz, cholgʻularni chalamiz, ovozingni sehrli qilamiz va orkestrni boshqaramiz!');
  return L('joy', 'Qani, birga oʻynaymiz! Xohlagan boʻlimni tanla.');
}

const pick = (arr, seed) => arr[[...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % arr.length];
/** Yoʻlboshchi gapi: {emo, text, quiet} */
export function guideLine(h, gid, info = {}) {
  const p = pageLine(h, info), my = INTJ[gid] || INTJ.barchin;
  return { emo: p.emo, quiet: p.quiet, text: `${pick(my[p.emo], h)} ${p.body}` };
}
export const guideName = gid => HER[gid]?.n || 'Aziza';

/** Yoʻlboshchi gapiradigan barcha sahifalar (ovoz paketi shular uchun oldindan yoziladi) */
export function guideRoutes() {
  const ids = Object.keys(INST);
  // tartib — muhimlik boʻyicha (bepul limitda avval asosiy sahifalar yoziladi)
  return ['xarita', 'uskunalar', 'organish', 'ustaxona', 'uskunalar-milliy', 'uskunalar-zamonaviy', 'chal', 'kuyyarat', 'mukofot', 'chal-dutor-x',
    'uskunalar-oyin', 'uskunalar-farq', 'uskunalar-bastakor', 'djmaktab', 'uskunalar-loop', 'uskunalar-dj',
    ...MAPS.filter(m => m.id !== 'asosiy').map(m => 'xarita-' + m.id),
    ...Object.keys(GEARX).map(g => 'uskunalar-dj-' + g), ...ids.map(id => 'uskuna-' + id),
    ...Object.keys(SECTION).map(s => 'organish-' + s),
    ...ids.filter(id => lessonsFor(id).length).map(id => 'chal-' + id), '?'];
}
/** Ovoz paketi uchun yoʻlboshchi gaplari: [{gid, text}] (takrorlarsiz) */
export function guideTexts(gid) {
  const set = new Set([GREET[gid], BYE[gid]]);
  for (const h of guideRoutes()) { const l = guideLine(h, gid); if (!l.quiet) set.add(l.text); }
  return [...set];
}
