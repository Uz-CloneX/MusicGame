// Suhbat uchun «bola hozir qayerda»: har bir sahifaning nomi, taʼrifi, salomi va tayyor savol-javoblari.
//   · AI suhbatga sahifa nomi va taʼrifi yuboriladi — javob shu boʻlimga bogʻlanadi;
//   · mehmon rejimida yoki AI band boʻlganda qahramon shu tayyor javoblardan gapiradi (localAnswer).
import { MAPS } from '../lib/content.js';
import { SECTION } from '../../supabase/functions/_shared/learn-sec.js';
import { INST, FAMILIES } from '../lib/instruments.js';
import { SONG, RHYTHMS_M, RHYTHMS_Z } from '../lib/songs.js';
import { guideLine } from './guidetext.js';

const FAM = Object.fromEntries(FAMILIES.map(f => [f[0], f[2]]));
// [nomi, bu yerda nima qilinadi, qiziq maʼlumot]
const P = {
  xarita: ['Ertaklar xaritasi', 'Xaritada bekatlar bor. Bekatni bosasan, ertakni tinglaysan va topshiriqlarni bajarasan. Har bir bekat uchun uchtagacha yulduz beriladi.', 'Qadimda hikoyachilar ertakni musiqa bilan aytgan: qahramon kelganda bitta kuy, xavf yaqinlashganda boshqa kuy chalingan.'],
  'xarita-maqom': ['Maqomlar saroyi', 'Maqom kuylarini tinglab, ularning kayfiyatini va cholgʻusini topasan.', 'Shashmaqom — oltita katta maqom degani. U Buxoro va Samarqandda paydo boʻlgan.'],
  'xarita-qoshiq': ['Xalq qoʻshiqlari qishlogʻi', 'Alla, lapar, yalla kabi qoʻshiqlarni tinglaysan va bir-biridan ajratasan.', 'Laparni koʻpincha ikki kishi aytadi: biri soʻraydi, ikkinchisi qoʻshiq bilan javob beradi.'],
  'xarita-cholgu': ['Cholgʻular vodiysi', 'Cholgʻuni ovozidan topasan va eshitgan kuyni qaytarasan.', 'Har bir cholgʻuning ovoz rangi boshqacha. Buni tembr deyiladi: shu sababli dutorni naydan darrov ajratasan.'],
  'xarita-bayram': ['Bayram kuylari', 'Bayramlarga mos kuylarni topasan va ritm tuzasan.', 'Navroʻzda sumalak tuni bilan qaynatiladi, qozon atrofida qoʻshiq aytiladi.'],
  'xarita-raqs': ['Raqs va ritm oroli', 'Qarsak va depsinish bilan ritmni takrorlaysan.', 'Xorazm lazgisi juda sekin boshlanib, oxirida shiddat bilan tezlashadi.'],
  'xarita-kosmos': ['Kosmik musiqa stansiyasi', 'Baland va past, tez va sekin tovushlarni solishtirasan. Har bir oʻyinning sharti bor.', 'Haqiqiy koinotda havo yoʻq, shuning uchun u yerda tovush eshitilmaydi!'],
  'xarita-orkestr': ['Simfonik orkestr shahri', 'Orkestr cholgʻularini taniysan, zarbni ushlaysan va kuy chalasan.', 'Katta simfonik orkestrda yuzga yaqin sozanda birga chaladi.'],
  'xarita-sahna': ['Yulduzlar sahnasi', 'Kuy chalib, ritm ushlab, konsertga tayyorlanasan.', 'Artistlar sahnaga chiqishdan oldin ham ozgina hayajonlanadi. Bu tabiiy!'],
  mukofot: ['Mukofotlar', 'Yigʻgan yulduzlaring va mozaikangni koʻrasan.', 'Mozaika — mayda rangli boʻlaklardan yigʻilgan rasm. Samarqand va Buxoro binolari shunday bezatilgan.'],
  uskunalar: ['Uskunalar', 'Milliy, zamonaviy yoki DJ boʻlimini tanlab, cholgʻularni chalib koʻrasan.', 'Eng qadimiy topilgan naylar qush suyagidan yasalgan va qirq ming yoshga yaqin!'],
  'uskunalar-milliy': ['Milliy cholgʻular', 'Oʻn toʻrtta oʻzbek cholgʻusidan birini tanlab chalasan.', 'Dutorning kosasi koʻpincha tut yogʻochidan yasaladi. Oʻsha tutning bargini ipak qurti yeydi!'],
  'uskunalar-zamonaviy': ['Zamonaviy cholgʻular', 'Oʻttiz oltita cholgʻudan birini tanlab chalasan.', 'Fortepianoning toʻliq nomi «pianoforte», yaʼni «sekin va baland» degani.'],
  'uskunalar-oyin': ['Qaysi milliy cholgʻu?', 'Ovozni tinglaysan va cholgʻuning rasmini topasan.', 'Koʻzni yumib tinglasak, tovushga koʻproq eʼtibor beramiz.'],
  'uskunalar-oyin-z': ['Qaysi zamonaviy cholgʻu?', 'Ovozni tinglaysan va zamonaviy cholgʻuni topasan.', 'Bir xil notani skripka ham, truba ham chalsa, baribir farqini sezasan.'],
  'uskunalar-farq': ['Milliymi yoki zamonaviymi?', 'Cholgʻuning ovozini eshitib, u milliy yoki zamonaviy ekanini aytasan.', 'Gʻijjak ham, skripka ham kamon bilan chalinadi, lekin gʻijjakni tizzaga tik qoʻyishadi.'],
  'uskunalar-bastakor': ['Bastakor', 'Nota yoʻliga rangli notalar qoʻyib, oʻz kuyingni yozasan va chalib eshitasan.', 'Nota yoʻlida beshta chiziq bor. Nota qancha tepada tursa, ovoz shuncha ingichka.'],
  'uskunalar-loop': ['Loop studiyasi', 'Ritm, bas va kuy qatlamlarini yoqib-oʻchirib, musiqa yasaysan.', '«Loop» inglizcha «halqa» degani: musiqa boʻlagi aylanib qaytaveradi.'],
  'uskunalar-dj': ['DJ uskunalari', 'Oltita uskunadan birini tanlab, haqiqiy DJ kabi ishlatasan.', 'DJ — «disk-jokey» soʻzining qisqartmasi: disk, yaʼni plastinka qoʻyuvchi odam.'],
  'uskunalar-dj-djpult': ['DJ pulti', 'Ikki dekaga trek yuklab, ularni mikser bilan qoʻshasan.', 'DJ bir trek chalinayotganda ikkinchisini naushnikda tayyorlab turadi.'],
  'uskunalar-dj-vinil': ['Vinil pleyer', 'Plastinkani aylantirib, qoʻl bilan surib «skretch» qilasan.', 'Vinil plastinkaning yoʻlchasi bitta uzun spiral boʻlib, chetidan markazga boradi.'],
  'uskunalar-dj-mikser': ['DJ mikser', 'Ovoz, bas va jarangni sozlab, ikki trekni bir-biriga ulaysan.', 'Mikser inglizcha «aralashtirgich» degani.'],
  'uskunalar-dj-sempler': ['Sempler', 'Oʻn oltita padni bosib ritm yaratasan.', 'Sempl — yozib olingan qisqa tovush. Eshik gʻijirlashi ham sempl boʻla oladi!'],
  'uskunalar-dj-drummashina': ['Drum-mashina', 'Oʻn oltita qadamdan keraklisini yoqib, baraban ritmini tuzasan.', 'Mashhur 808 drum-mashinasi 1980-yilda Yaponiyada chiqarilgan.'],
  'uskunalar-dj-launchpad': ['Launchpad', 'Rangli tugmalar bilan qoʻshiq boʻlaklarini yoqasan.', 'Launchpad boʻlaklarni oʻzi bir maromda boshlaydi, shuning uchun ular adashmaydi.'],
  organish: ['Oʻrganish', 'Boʻlim va mavzuni tanlab, tinglaysan, koʻrasan va mashq qilasan.', 'Musiqa oʻrganganda miyaning eshitish, harakat va xotira qismlari birga ishlaydi.'],
  'organish-tinglash': ['Tinglaymiz', '', 'Tovush — havoning titrashi. Tez titrasa ingichka, sekin titrasa yoʻgʻon eshitiladi.'],
  'organish-kuylash': ['Kuylaymiz', '', 'Tomogʻimizda ikkita kichkina ovoz paylari bor. Kuylaganda ular bir soniyada yuzlab marta titraydi.'],
  'organish-ritm': ['Ritm va harakat', '', 'Tinch oʻtirganda yuraging bir daqiqada taxminan toʻqson marta uradi. Bu ham temp!'],
  'organish-cholgu': ['Cholgʻular olami', '', 'Katta cholgʻu yoʻgʻon, kichigi ingichka ovoz beradi: kontrabas bilan skripkani solishtir.'],
  'organish-savod': ['Musiqa savodi', '', 'Notalarning do, re, mi nomlarini ming yilcha oldin italiyalik Gvido oʻylab topgan.'],
  'organish-ijod': ['Ijod qilamiz', '', 'Motsart birinchi kuylarini besh yoshida yozgan.'],
  'organish-madaniyat': ['Musiqa va madaniyat', '', 'Oʻzbek shashmaqomi va Xorazm lazgisi butun dunyo merosi sifatida YUNESKO roʻyxatiga kirgan.'],
  'organish-umumiy': ['Tarbiyachi mavzulari', '', 'Bu boʻlimdagi mavzularni tarbiyachingiz oʻzi tuzadi.'],
  chal: ['Chalishni oʻrganamiz', 'Cholgʻuni tanlab, kuyni avval tinglaysan, keyin qadamma-qadam va oxirida birga chalasan.', 'Har kuni oʻn daqiqa mashq qilish haftada bir marta uzoq mashq qilishdan foydaliroq.'],
  djmaktab: ['DJ maktabi', 'Oʻn uchta darsda DJ pultini ishlatishni oʻrganasan.', 'Musiqa tezligi BPM bilan oʻlchanadi: bir daqiqada nechta zarb borligi.'],
  kuyyarat: ['Yangi kuy yaratish', 'Sakkizta darsda notalarni kataklarga qoʻyib, oʻz kuyingni yaratasan.', 'Beshta notali tovushqator pentatonika deyiladi. Dunyoning juda koʻp xalqlari undan foydalanadi.'],
  ustaxona: ['Ustaxona', 'Kataklarda kuy yasaysan, ovozingni oʻzgartirasan, orkestrni boshqarasan va sehrli zar tashlaysan.', 'Dirijyor oʻzi ovoz chiqarmaydi, lekin qoʻli bilan butun orkestrni boshqaradi.']
};
const RIDDLE = [
  ['Ikki torim bor, yogʻochdan kosam bor. Chertsang kuylayman. Men kimman?', 'Dutor'], ['Oʻrtamga ursang «bum», chetimga ursang «tak». Men kimman?', 'Doira'],
  ['Boʻyim ikki odamcha, ovozim toʻyni chorlaydi. Men kimman?', 'Karnay'], ['Oq va qora tishlarim bor, lekin tishlamayman, kuylayman. Men kimman?', 'Fortepiano'],
  ['Ikki qamish yonma-yon, bitta nafasda kuylaydi. Men kimman?', 'Qoʻshnay'], ['Kamon tegsa kuylayman, tizzada tik turaman. Men kimman?', 'Gʻijjak'],
  ['Qoʻlda toʻrtta tosh, raqsga joʻr boʻladi. Men kimman?', 'Qayroq'], ['Oʻzi ovoz chiqarmaydi, lekin butun orkestr unga qaraydi. U kim?', 'Dirijyor'],
  ['Beshta chiziq ustida yashaymiz, yettita dugonamiz. Biz kimmiz?', 'Notalar'], ['Ichi toʻla donacha, silkitsang shiqirlaydi. Men kimman?', 'Marakas']
];
const TERMS = [
  [/topishmoq/, null], [/\balla/, 'Alla — onalar bolasini uxlatayotganda aytadigan mayin, sokin qoʻshiq. U sekin tebranadi, xuddi beshikdek.'],
  [/lapar/, 'Lapar — ikki kishi navbat bilan aytadigan qoʻshiq. Biri soʻraydi, biri javob beradi.'], [/yalla/, 'Yalla — raqs bilan birga aytiladigan quvnoq qoʻshiq. Unga koʻpincha doira joʻr boʻladi.'],
  [/lazgi/, 'Lazgi — Xorazmning mashhur raqsi. Avval faqat barmoqlar qimirlaydi, keyin butun tana raqsga tushadi.'], [/maqom/, 'Maqom — ustozdan shogirdga oʻtib kelgan qadimiy, salobatli kuylar turkumi.'],
  [/ritm|usul/, 'Ritm — uzun va qisqa tovushlarning tartibi. Yuragingning urishi ham ritm!'], [/\bnota/, 'Nota — tovushning yozuvdagi belgisi. Yettita nota bor: do, re, mi, fa, sol, lya, si.'],
  [/temp\b|tempo|tezlik/, 'Temp — kuyning tezligi. Sekin kuy uxlatadi, tez kuy raqsga chorlaydi.'], [/orkestr/, 'Orkestr — koʻp sozandaning birga chalishi. Ularni dirijyor boshqaradi.'],
  [/bastakor/, 'Bastakor — kuy yaratadigan odam. Sen ham «Bastakor» sahifasida kuy yozishing mumkin.'], [/baxshi|doston/, 'Baxshi — doʻmbira chalib doston aytadigan xalq kuychisi. «Alpomish» dostonini ham baxshilar kuylagan.'],
  [/navro/, 'Navroʻz — bahor bayrami, yigirma birinchi martda nishonlanadi. Sumalak pishiriladi va qoʻshiqlar aytiladi.']
];
const norm = s => String(s || '').toLowerCase().replace(/[ʻʼ'`‘’]/g, '');
const RHY = Object.fromEntries([...RHYTHMS_M, ...RHYTHMS_Z].map(r => [r.id, r]));
const ASK = { do: 'Bu yerda nima qilamiz?', fact: 'Qiziq maʼlumot ayt', riddle: 'Topishmoq ayt', ans: 'Javobini ayt' };

/** {title, about, fact, chips, greet} — h: sahifa (hash), gid: yoʻlboshchi, info: {title, types, about} */
export function placeInfo(h, gid = 'barchin', info = {}) {
  let title, about, fact, extra = null;
  const inst = INST[/^(?:uskuna|chal)-([a-z]+)/.exec(h)?.[1]];
  if (inst) {
    const sid = h.startsWith('chal-') ? h.split('-')[2] : null, s = sid && (inst.hits ? RHY[sid] : SONG[sid]);
    title = s ? `«${s.n}» — ${inst.n} darsi` : h.startsWith('chal-') ? `${inst.n} chalish darslari` : inst.n;
    about = s ? `«${s.n}» kuyini ${inst.n} bilan oʻrganasan: avval «Tingla», keyin «Qadamma-qadam», oxirida «Birga chal».`
      : h.startsWith('chal-') ? `${inst.n} uchun kuyni tanlab, qadamma-qadam chalishni oʻrganasan.` : `${inst.n} rasmidagi yoki pastdagi tugmalarni bosib, uni chalib koʻrasan. ${FAM[inst.fam] || ''}.`;
    fact = inst.fact; extra = `${inst.n} qanday chalinadi?`;
  } else if (h.startsWith('bekat-')) {
    title = info.title || 'Bekat'; about = 'Ertak qahramonini tinglab, uning topshiriqlarini birma-bir bajarasan.'; fact = 'Topshiriqni qayta bajarsang, yulduzlaring koʻpayishi mumkin.';
  } else {
    const k = P[h] ? h : h.startsWith('mukofot') ? 'mukofot' : /^(djmaktab|kuyyarat)/.exec(h)?.[1] || (h.startsWith('mavzu-') ? 'organish' : P[h.replace(/-[^-]+$/, '')] ? h.replace(/-[^-]+$/, '') : 'xarita');
    [title, about, fact] = P[k];
    if (h.startsWith('mavzu-') && info.title) { title = info.title; about = 'Mavzuni tinglab, rasm va kuylarini koʻrib, mashqini bajarasan.'; }
    const s = SECTION[k.slice(9)]; if (!about && s) about = `${s.d} Mavzulardan birini tanlab ochasan.`;
    if (/^xarita-/.test(k)) { const m = MAPS.find(x => x.id === k.slice(7)); if (m) title = m.n; }
  }
  return { title, about, fact, chips: [extra || ASK.do, ASK.fact, ASK.riddle], greet: guideLine(h, gid, info).text };
}
/** AI ga yuboriladigan qisqa taʼrif */
export const pageForAI = p => ({ title: p.title, about: `${p.about} ${p.fact}`.trim() });

/** Tayyor javob. st — suhbat holati ({rid}: aytilgan topishmoq raqami). Mos javob boʻlmasa — null */
export function localAnswer(text, place, st = {}) {
  const q = norm(text), next = c => [ASK.fact, ASK.riddle, ASK.do].filter(x => x !== c);
  if (q.includes('topishmoq')) { st.n = ((st.n ?? (norm(place.title).length % RIDDLE.length) - 1) + 1) % RIDDLE.length; st.rid = st.n; return { text: RIDDLE[st.n][0], chips: [ASK.ans, 'Boshqa topishmoq'] }; }
  if (st.rid != null) {
    const a = RIDDLE[st.rid][1];
    if (q.includes(norm(a))) { st.rid = null; return { text: `Toʻppa-toʻgʻri, bu — ${a}! Zoʻr topding!`, chips: ['Boshqa topishmoq', ASK.fact] }; }
    if (q.includes('javob')) { st.rid = null; return { text: `Javobi — ${a}. Keyingisini oʻzing topasan!`, chips: ['Boshqa topishmoq', ASK.fact] }; }
  }
  if (q === norm(ASK.do) || /nima qilamiz|nima qilaman|nima haqida/.test(q)) return { text: place.about, chips: next(ASK.do) };
  if (q === norm(ASK.fact) || /qiziq/.test(q)) return { text: place.fact, chips: next(ASK.fact) };
  const words = q.split(/[^a-z]+/), x = Object.values(INST).sort((a, b) => b.n.length - a.n.length).find(i => { const n = norm(i.n); return n.includes(' ') ? q.includes(n) : words.some(w => w.startsWith(n) && w.length <= n.length + 7); });
  if (x) return { text: /qanday chal|chalinadi/.test(q) ? `${FAM[x.fam]}. ${x.fact}` : x.fact, chips: [ASK.fact, ASK.riddle] };
  const t = TERMS.find(([re, a]) => a && re.test(q));
  if (t) return { text: t[1], chips: [ASK.fact, ASK.riddle] };
  if (/^(salom|assalom)/.test(q)) return { text: `Salom! Hozir «${place.title}» sahifasidamiz. Nimani bilmoqchisan?`, chips: place.chips };
  return null;
}
/** Tayyor javoblardagi barcha oʻzgarmas matnlar (ovoz paketi uchun) */
export function localTexts() {
  const out = [];
  for (const [, a, f] of Object.values(P)) out.push(a, f);
  for (const [q, a] of RIDDLE) out.push(q, `Toʻppa-toʻgʻri, bu — ${a}! Zoʻr topding!`, `Javobi — ${a}. Keyingisini oʻzing topasan!`);
  for (const [, a] of TERMS) out.push(a);
  return [...new Set(out.filter(Boolean))];
}
