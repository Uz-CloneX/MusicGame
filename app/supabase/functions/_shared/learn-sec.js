// «Oʻrganish» boʻlimlari va mashq havolalari (brauzer uchun yengil qism; tayyor mavzular — learn-std.js).
// Tayanch hujjatlar va yondashuvlar:
//  · NCAS — AQSh milliy sanʼat standartlari (2014), Musiqa, PreK–K: Creating (Cr), Performing (Pr), Responding (Re), Connecting (Cn);
//  · EYFS — Buyuk Britaniya maktabgacha taʼlim standarti, «Expressive arts and design» sohasi;
//  · Kodály (kuylash, sol–mi, nota nomlari), Orff (ritm, tana perkussiyasi), Dalcroze (musiqa va harakat);
//  · «Ilk qadam» — Oʻzbekiston maktabgacha taʼlim davlat oʻquv dasturi (musiqiy-ijodiy rivojlanish).
import { INST_NAME, MAPS } from './content.js';

/** Boʻlimlar (tartibi — oʻyindagi tartib). umumiy — pedagog oʻzi qoʻshgan, boʻlimi tanlanmagan mavzular. */
export const SECTIONS = [
  { id: 'tinglash', n: 'Tinglaymiz', icon: 'qongiroq', color: '#3aa0e0', d: 'Tovushlar dunyosi: baland va past, kuchli va mayin, kuyning kayfiyati.',
    std: 'NCAS MU:Re7 (tinglash va tahlil), MU:Re8 (maʼnoni his qilish) · EYFS: «Expressive arts and design» · Kodály, Dalcroze · «Ilk qadam»: musiqani idrok etish' },
  { id: 'kuylash', n: 'Kuylaymiz', icon: 'qush', color: '#e94f8a', d: 'Ovozimizni asraymiz, alla va qoʻshiqlar kuylaymiz, kuyni takrorlaymiz.',
    std: 'NCAS MU:Pr4–Pr6 (ijro: tanlash, mashq, taqdim etish) · EYFS ELG: «Sing a range of well-known nursery rhymes and songs» · Kodály (sol–mi, ona tilidagi xalq qoʻshiqlari) · «Ilk qadam»: kuylash' },
  { id: 'ritm', n: 'Ritm va harakat', icon: 'doira', color: '#e2574c', d: 'Yurak urishi kabi bir tekis ritm, tez va sekin kuylar, musiqaga mos harakat.',
    std: 'NCAS MU:Pr4 (ritm va puls), MU:Re7 · EYFS ELG: «…try to move in time with music» · Orff (tana perkussiyasi, nutq ritmi), Dalcroze (evritmika) · «Ilk qadam»: musiqiy-ritmik harakatlar' },
  { id: 'cholgu', n: 'Cholgʻular olami', icon: 'dutor', color: '#c0862f', d: 'Torli, puflab va urib chalinadigan cholgʻular: milliy va dunyo cholgʻulari.',
    std: 'NCAS MU:Re7 (tovush tembrini ajratish), MU:Cn11 (madaniy bogʻliqlik) · EYFS: «Exploring and using media and materials» · Orff (cholgʻularda ijro) · «Ilk qadam»: bolalar cholgʻularida chalish' },
  { id: 'savod', n: 'Musiqa savodi', icon: 'nota', color: '#8e5cd9', d: 'Yetti nota, nota yoʻli, uzun va qisqa tovushlar, pauza.',
    std: 'NCAS MU:Cr2 (gʻoyani belgilar yoki nota bilan yozish), MU:Pr4 (musiqiy belgilarni tushunish) · Kodály (solfedjio, ritm hecalari) · «Ilk qadam»: musiqiy tasavvurlar' },
  { id: 'ijod', n: 'Ijod qilamiz', icon: 'quyosh', color: '#f5a623', d: 'Oʻz kuyimizni yaratamiz, ertakni tovushlar bilan aytib beramiz.',
    std: 'NCAS MU:Cr1 (tasavvur qilish), MU:Cr2 (rejalash va yaratish), MU:Cr3 (yaxshilash va taqdim etish) · EYFS ELG: «Being imaginative and expressive» · Orff (improvizatsiya) · «Ilk qadam»: musiqiy ijodkorlik' },
  { id: 'madaniyat', n: 'Musiqa va madaniyat', icon: 'anor', color: '#16a5a5', d: 'Maqomlar, xalq qoʻshiqlari, bayramlar va dunyo bolalari kuylari.',
    std: 'NCAS MU:Cn10 (shaxsiy tajriba bilan bogʻlash), MU:Cn11 (madaniyat va tarix bilan bogʻlash) · EYFS: «Understanding the world — people, culture and communities» · Kodály (milliy merosdan boshlash) · «Ilk qadam»: milliy qadriyatlar' },
  { id: 'umumiy', n: 'Tarbiyachi mavzulari', icon: 'sandiq', color: '#2bb673', d: 'Tarbiyachingiz tayyorlagan mavzular.', std: '' }
];
export const SECTION = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
export const secOf = t => (t && SECTION[t.section] ? t.section : 'umumiy');

/** «Mashq qilamiz» havolalari: faqat oʻyinning ichki sahifalari (#...). */
export const ACTIVITIES = {
  xarita: 'Sayohat: Musiqiy ertaklar olami',
  ...Object.fromEntries(MAPS.filter(m => m.id !== 'asosiy').map(m => ['xarita-' + m.id, 'Sayohat: ' + m.n])),
  uskunalar: 'Cholgʻularni chalib koʻrish',
  ...Object.fromEntries(Object.entries(INST_NAME).map(([k, n]) => ['uskuna-' + k, n + 'ni chalib koʻrish'])),
  'uskunalar-oyin': 'Cholgʻu oʻyinlari',
  'uskunalar-bastakor': 'Bastakor: kuy yozish',
  'uskunalar-dj': 'DJ pulti',
  ustaxona: 'Ustaxona: kuy yasash va cholgʻular sahnasi'
};
/** Havola xavfsizmi: faqat #kichik-harflar (javascript: va tashqi manzillar yoʻq) */
export const validHref = h => typeof h === 'string' && /^#[a-z0-9-]{2,40}$/.test(h);

