// Cholgʻular: milliy (oʻzbek) va zamonaviy — maʼlumot va chizmalar (SVG). DOM'ga bogʻliq emas.
// Chizmadagi faol qismlar:
//   data-str="i"   — tor (pardali cholgʻuda: dastaning qayeri bosilsa, oʻsha parda chalinadi; <svg data-nut data-bridge data-open>)
//   data-midi="m"  — bitta nota: chang/arfa tori, klavish, ksilofon plastinkasi
//   data-deg="i"   — puflama cholgʻu teshigi yoki klapani (Do-majordagi pogʻona)
//   data-k="i"     — karnay tovushi
//   data-drum      — doira (markaz — bum, chekka — tak, halqachalar — shiq)
//   data-hit="k"   — zarb (nogʻora, baraban qurilmasi, qayroq, changʻovuz)
import { degreeMidi, degreeColor } from './instsound.js';

/** Ikki boʻlim: milliy va zamonaviy cholgʻular */
export const SECTIONS = [
  ['milliy', 'Milliy cholgʻular', 'Oʻzbek xalqining qadimiy cholgʻulari: dutor, rubob, doira, karnay va boshqalar.', '#a35d27'],
  ['zamonaviy', 'Zamonaviy cholgʻular', 'Butun dunyoda chalinadigan cholgʻular: fortepiano, gitara, skripka, baraban va boshqalar.', '#1565c0']
];
export const FAMILIES = [
  ['klavishli', 'Klavishli cholgʻular', 'Klavishlarni barmoq bilan bosib chalinadi'],
  ['chertma', 'Torli-chertma cholgʻular', 'Torlarini barmoq yoki mediator bilan chertib chalinadi'],
  ['kamonli', 'Torli-kamonli cholgʻular', 'Kamon bilan chalinadi'],
  ['urma', 'Torli-urma cholgʻu', 'Torlarga choʻpchalar bilan urib chalinadi'],
  ['puflama', 'Puflama cholgʻular', 'Puflab chalinadi'],
  ['zarbli', 'Zarbli cholgʻular', 'Urib chalinadi'],
  ['tilchali', 'Tilchali cholgʻu', 'Metall tilchasini barmoq bilan chertib, ogʻiz bilan ovozini oʻzgartirib chalinadi']
];

// base — «Do» notasining MIDI raqami (cholgʻu registri); sec — boʻlim; sus — nota choʻziladi (klavishli puflama)
export const INSTRUMENTS = [
  { id: 'dutor', n: 'Dutor', fam: 'chertma', base: 48, color: '#a35d27',
    fact: 'Dutor — ikki torli cholgʻu. «Du» — ikki, «tor» — tor degani. Uning kosasi koʻpincha tut yogʻochidan yasaladi, ovozi mayin va yoqimli.' },
  { id: 'rubob', n: 'Rubob', fam: 'chertma', base: 60, color: '#7a3a12',
    fact: 'Rubobning kosasi teri bilan qoplangan, shuning uchun ovozi jarangdor. Uni mediator bilan chertib chalishadi.' },
  { id: 'tanbur', n: 'Tanbur', fam: 'chertma', base: 55, color: '#8a4b20',
    fact: 'Tanburning dastasi juda uzun va pardalari koʻp. Maqomlar koʻpincha tanbur joʻrligida ijro etiladi. Uni barmoqqa kiyiladigan noxun bilan chalishadi.' },
  { id: 'gijjak', n: 'Gʻijjak', fam: 'kamonli', base: 60, color: '#6d4c41',
    fact: 'Gʻijjak kamon bilan chalinadi. Kamon torlarga ishqalanib, cholgʻu xuddi qoʻshiq aytgandek kuylaydi. Uning pastida tayanch oyoqchasi bor.' },
  { id: 'chang', n: 'Chang', fam: 'urma', base: 60, color: '#b5651d',
    fact: 'Chang — koʻp torli cholgʻu. Torlarga ikkita yengil choʻpcha bilan urib chalinadi. Uzun torlar past, kalta torlar baland ovoz beradi.' },
  { id: 'nay', n: 'Nay', fam: 'puflama', base: 72, color: '#c9a063',
    fact: 'Nay — qamish yoki yogʻochdan yasalgan puflama cholgʻu. Uni yon tomondagi teshikdan puflab, barmoqlar bilan teshiklarni yopib chalishadi.' },
  { id: 'qoshnay', n: 'Qoʻshnay', fam: 'puflama', base: 67, color: '#d4b16a',
    fact: 'Qoʻshnay ikkita qamish nayning yonma-yon qoʻshilishidan yasaladi, shuning uchun «qoʻsh nay» deyiladi.' },
  { id: 'surnay', n: 'Surnay', fam: 'puflama', base: 67, color: '#8d5524',
    fact: 'Surnayning ovozi baland va jarangdor. Uni ochiq havoda — bayram va sayillarda, karnay va nogʻora bilan birga chalishadi.' },
  { id: 'karnay', n: 'Karnay', fam: 'puflama', base: 53, color: '#d4a017', keys: [53, 57, 65], keyNames: ['Past', 'Oʻrta', 'Baland'],
    fact: 'Karnay — juda uzun mis cholgʻu, uzunligi ikki metrdan ham oshadi! Uning ovozi uzoqdan eshitiladi va toʻy-bayramlarni xabar qiladi.' },
  { id: 'doira', n: 'Doira', fam: 'zarbli', color: '#c0392b', hits: [['bum', 'Bum', 'oʻrtasiga uring'], ['tak', 'Tak', 'chetiga uring'], ['shiq', 'Shiq', 'halqachalarni silkiting']],
    fact: 'Doira — zarbli cholgʻu. Uning ichki tomoniga metall halqachalar osilgan, ular shiqillab jaranglaydi. Oʻrtasiga ursangiz — «bum», chetiga ursangiz — «tak».' },
  { id: 'nogora', n: 'Nogʻora', fam: 'zarbli', color: '#a1887f', hits: [['dum', 'Dum', 'kattasiga uring'], ['tak', 'Tak', 'kichigiga uring']],
    fact: 'Nogʻora — sopol kosaga teri tortib yasalgan baraban. Ular juft boʻladi: kattasi past, kichigi baland ovoz beradi.' },
  { id: 'sato', n: 'Sato', fam: 'kamonli', base: 48, color: '#7b4a26',
    fact: 'Sato — tanburga oʻxshash uzun dastali cholgʻu, lekin uni kamon bilan chalishadi. Ovozi past va mayin, qadimiy maqom kuylariga juda mos.' },
  { id: 'changovuz', n: 'Changʻovuz', fam: 'tilchali', color: '#78909c', hits: [['ding', 'Ding', 'tilchani chertish'], ['vau', 'Vau', 'ogʻizni ochib-yopish'], ['tez', 'Tez-tez', 'tez chertib chalish']],
    fact: 'Changʻovuz — kichkina metall cholgʻu. Uni lablarga tutib, tilchasini barmoq bilan chertishadi, ogʻiz esa ovozni «vau-vau» qilib oʻzgartiradi.' },
  { id: 'qayroq', n: 'Qayroq', fam: 'zarbli', color: '#607d8b', hits: [['tak', 'Tak', 'toshlarni bir-biriga uring'], ['tir', 'Tirr', 'tez-tez silkiting']],
    fact: 'Qayroq — ikki juft silliq tosh. Raqqoslar ularni barmoqlari orasida ushlab, bir-biriga urib, raqsga ritm berishadi.' },

  // ---------- zamonaviy cholgʻular ----------
  { id: 'fortepiano', sec: 'zamonaviy', n: 'Fortepiano', fam: 'klavishli', base: 60, color: '#37474f',
    fact: 'Fortepiano ichida 200 dan ortiq tor bor! Klavishni bossangiz, kichkina kigiz bolgʻacha torga uriladi. Uning 88 ta klavishi bor — oq va qora.' },
  { id: 'sintezator', sec: 'zamonaviy', n: 'Sintezator', fam: 'klavishli', base: 60, color: '#5e35b1', sus: true,
    fact: 'Sintezator — elektron cholgʻu. Unda tor ham, quvur ham yoʻq: ovozni elektr sxemalar yasaydi. Bitta sintezator yuzlab cholgʻular ovozini chiqara oladi.' },
  { id: 'akkordeon', sec: 'zamonaviy', n: 'Akkordeon', fam: 'klavishli', base: 60, color: '#c62828', sus: true,
    fact: 'Akkordeonni choʻzib-qisganda, uning mehlari havo haydaydi va ichidagi metall tilchalar kuylaydi. Oʻng qoʻl klavishlarni, chap qoʻl tugmachalarni bosadi.' },
  { id: 'gitara', sec: 'zamonaviy', n: 'Gitara', fam: 'chertma', base: 48, color: '#c07a35',
    fact: 'Gitaraning oltita tori bor. Torni chertganda, uning ovozi yogʻoch korpus ichida kuchayadi va oʻrtadagi dumaloq teshikdan chiqadi.' },
  { id: 'elektrogitara', sec: 'zamonaviy', n: 'Elektrogitara', fam: 'chertma', base: 48, color: '#d84315',
    fact: 'Elektrogitaraning korpusi ichi boʻsh emas. Torlarning tebranishini magnitlar «eshitadi» va kuchaytirgich karnayi orqali baland ovozga aylantiradi.' },
  { id: 'arfa', sec: 'zamonaviy', n: 'Arfa', fam: 'chertma', base: 60, color: '#b8860b',
    fact: 'Arfa — juda qadimiy cholgʻu. Katta konsert arfasida 47 ta tor bor. Qizil torlar — «Do», koʻk torlar — «Fa» notasi, shunda sozanda adashmaydi.' },
  { id: 'skripka', sec: 'zamonaviy', n: 'Skripka', fam: 'kamonli', base: 60, color: '#8d3b12',
    fact: 'Skripkaning toʻrtta tori bor. Kamonning qili otning dumidan yasaladi! Skripka orkestrdagi eng baland ovozli torli cholgʻu.' },
  { id: 'fleyta', sec: 'zamonaviy', n: 'Fleyta', fam: 'puflama', base: 72, color: '#78909c',
    fact: 'Fleyta metalldan yasalsa ham, yogʻoch puflama cholgʻular oilasiga kiradi. Uni xuddi nay kabi yon tomondan puflab chalishadi.' },
  { id: 'klarnet', sec: 'zamonaviy', n: 'Klarnet', fam: 'puflama', base: 60, color: '#263238',
    fact: 'Klarnetning ogʻizchasida yupqa qamish tilcha bor. Puflaganda u tebranadi va klarnet mayin, «yumaloq» ovoz beradi.' },
  { id: 'saksofon', sec: 'zamonaviy', n: 'Saksofon', fam: 'puflama', base: 60, color: '#c9a227',
    fact: 'Saksofon misdan yasalgan, lekin klarnet kabi qamish tilcha bilan chalinadi. Uni belgiyalik usta Adolf Saks ixtiro qilgan — nomi ham shundan.' },
  { id: 'truba', sec: 'zamonaviy', n: 'Truba', fam: 'puflama', base: 60, color: '#e0a800',
    fact: 'Trubada atigi uchta klapan bor, lekin lablarni turlicha siqib, koʻplab notalarni chalish mumkin. Uning ovozi jarangdor va tantanali.' },
  { id: 'ksilofon', sec: 'zamonaviy', n: 'Ksilofon', fam: 'zarbli', base: 84, color: '#a1662f',
    fact: 'Ksilofon — yogʻoch plastinkalardan yasalgan cholgʻu. Uzun plastinka past, kalta plastinka baland ovoz beradi. Uni ikkita choʻpcha bilan chalishadi.' },
  { id: 'baraban', sec: 'zamonaviy', n: 'Baraban qurilmasi', fam: 'zarbli', color: '#c62828',
    hits: [['kick', 'Katta baraban', 'pedalni bosing'], ['snare', 'Kichik baraban', 'oʻrtasiga uring'], ['hat', 'Xet', 'yopiq tarelkalar'], ['tom', 'Tom', 'past baraban'], ['crash', 'Tarelka', 'katta tarelka']],
    fact: 'Baraban qurilmasida bir nechta baraban va tarelka bor. Barabanchi ularni ikki qoʻli va ikki oyogʻi bilan bir vaqtda chaladi!' },
  // kamonli
  { id: 'alt', sec: 'zamonaviy', n: 'Alt', fam: 'kamonli', base: 60, color: '#9c4a1a',
    fact: 'Alt skripkadan biroz kattaroq, ovozi esa pastroq va mayinroq. Uning ham toʻrtta tori bor. Orkestrda alt skripka bilan violonchel oʻrtasida kuylaydi.' },
  { id: 'violonchel', sec: 'zamonaviy', n: 'Violonchel', fam: 'kamonli', base: 48, color: '#7a3412',
    fact: 'Violonchel katta boʻlgani uchun uni tik qoʻyib, oʻtirib chalishadi: pastidagi temir oyoqcha polga tiraladi. Uning ovozi odam ovoziga juda oʻxshaydi.' },
  { id: 'kontrabas', sec: 'zamonaviy', n: 'Kontrabas', fam: 'kamonli', base: 36, color: '#5d2a0c',
    fact: 'Kontrabas — kamonli cholgʻularning eng kattasi, u kattalardan ham baland! Ovozi eng past. Jazda uning torlarini barmoq bilan chertib ham chalishadi.' },
  // chertma
  { id: 'basgitara', sec: 'zamonaviy', n: 'Bas-gitara', fam: 'chertma', base: 36, color: '#b23c17',
    fact: 'Bas-gitaraning toʻrtta yoʻgʻon tori bor. U guruhda eng past ovozlarni chaladi va baraban bilan birga musiqaning «yuragi» boʻladi.' },
  { id: 'ukulele', sec: 'zamonaviy', n: 'Ukulele', fam: 'chertma', base: 60, color: '#e0a030',
    fact: 'Ukulele — Gavayi orollaridan kelgan kichkina toʻrt torli gitara. Nomi «sakrayotgan burgacha» degani: barmoqlar torlar ustida tez-tez sakraydi!' },
  // klavishli
  { id: 'organ', sec: 'zamonaviy', n: 'Organ', fam: 'klavishli', base: 60, color: '#6d4c41', sus: true,
    fact: 'Organ — eng katta cholgʻu! Unda yuzlab, hatto minglab quvurlar bor. Klavish bosilganda havo quvurga kiradi va u kuylaydi. Organning oyoq bilan chalinadigan klavishlari ham bor.' },
  // puflama
  { id: 'pikkolo', sec: 'zamonaviy', n: 'Pikkolo', fam: 'puflama', base: 84, color: '#90a4ae',
    fact: 'Pikkolo — kichkina fleyta. U fleytadan ikki baravar kalta, ovozi esa bir oktava baland. Orkestrdagi eng baland ovozli cholgʻu — xuddi qush chugʻurlagandek.' },
  { id: 'goboy', sec: 'zamonaviy', n: 'Goboy', fam: 'puflama', base: 60, color: '#3e2723',
    fact: 'Goboy ogʻizchasida qoʻsh qamish tilcha bor. Konsertdan oldin butun orkestr goboy chalgan «Lya» notasiga qarab cholgʻularini sozlaydi.' },
  { id: 'fagot', sec: 'zamonaviy', n: 'Fagot', fam: 'puflama', base: 48, color: '#5d4037',
    fact: 'Fagotning quvuri ikki marta buklangan, aks holda uning uzunligi 2,5 metr boʻlardi! U yogʻoch puflama cholgʻular ichida eng past ovozli.' },
  { id: 'garmonika', sec: 'zamonaviy', n: 'Lab garmonikasi', fam: 'puflama', base: 60, color: '#607d8b',
    fact: 'Lab garmonikasi kaftga sigʻadi. Ichida kichkina metall tilchalar bor: teshikka puflasangiz bir nota, havoni ichga tortsangiz — boshqa nota chiqadi.' },
  { id: 'valtorna', sec: 'zamonaviy', n: 'Valtorna', fam: 'puflama', base: 48, color: '#d4a017',
    fact: 'Valtornaning quvuri dumaloq qilib oʻralgan — uni toʻgʻrilasangiz, 4 metrdan uzun boʻladi! Sozanda oʻng qoʻlini cholgʻuning keng ogʻziga tutib, ovozini yumshatadi.' },
  { id: 'trombon', sec: 'zamonaviy', n: 'Trombon', fam: 'puflama', base: 48, color: '#e2b32b',
    fact: 'Trombonda klapan oʻrniga sirgʻanuvchi quvur — kulisa bor. Kulisani oldinga sursangiz nota pasayadi, orqaga tortsangiz — koʻtariladi.' },
  { id: 'tuba', sec: 'zamonaviy', n: 'Tuba', fam: 'puflama', base: 36, color: '#c9a227',
    fact: 'Tuba — mis puflama cholgʻularning eng kattasi va eng past ovozlisi. Uning keng ogʻzi tepaga qarab turadi.' },
  // zarbli: notali
  { id: 'marimba', sec: 'zamonaviy', n: 'Marimba', fam: 'zarbli', base: 60, color: '#8d5a2b',
    fact: 'Marimba ksilofonga oʻxshaydi, lekin kattaroq. Har bir yogʻoch plastinka ostida quvur — rezonator bor, shuning uchun ovozi mayin va chuqur.' },
  { id: 'glokenshpil', sec: 'zamonaviy', n: 'Glokenshpil', fam: 'zarbli', base: 84, color: '#90a4ae',
    fact: 'Glokenshpilning plastinkalari metalldan yasalgan. Uni kichkina bolgʻachalar bilan chalishadi, ovozi qoʻngʻiroqchadek jaranglaydi. Nemischa «qoʻngʻiroqlar oʻyini» degani.' },
  { id: 'qongiroqlar', sec: 'zamonaviy', n: 'Orkestr qoʻngʻiroqlari', fam: 'zarbli', base: 60, color: '#a1887f',
    fact: 'Orkestr qoʻngʻiroqlari — ramkaga osilgan uzun metall quvurlar. Ularga bolgʻacha bilan urishadi, ovozi katta minora qoʻngʻirogʻiga oʻxshaydi.' },
  { id: 'timpani', sec: 'zamonaviy', n: 'Litavra', fam: 'zarbli', base: 48, color: '#a0522d', keys: [43, 48, 50, 52, 55], keyNames: ['Sol', 'Do', 'Re', 'Mi', 'Sol²'],
    fact: 'Litavra — katta mis qozonga teri tortilgan baraban. Boshqa barabanlardan farqli, u aniq nota chaladi: pedalni bossangiz, teri tarang tortilib, ovoz balandlashadi.' },
  // zarbli: zarblar
  { id: 'uchburchak', sec: 'zamonaviy', n: 'Uchburchak', fam: 'zarbli', color: '#78909c', hits: [['ding', 'Ding', 'tayoqcha bilan uring'], ['jim', 'Jim', 'barmoq bilan ushlab uring'], ['trel', 'Trel', 'burchak ichida tez uring']],
    fact: 'Uchburchak — egilgan metall tayoqcha. Uni ipga osib, temir tayoqcha bilan urishadi. Ovozi kichkina boʻlsa ham, butun orkestr ichidan eshitiladi!' },
  { id: 'tamburin', sec: 'zamonaviy', n: 'Tamburin', fam: 'zarbli', color: '#b0793a', hits: [['chak', 'Chak', 'kaft bilan uring'], ['shiq', 'Shiq', 'silkiting'], ['trel', 'Trel', 'tez-tez silkiting']],
    fact: 'Tamburin doiraga oʻxshaydi: gardishida metall jarangdoqlar bor. Uni kaft bilan urishadi yoki silkitishadi.' },
  { id: 'konga', sec: 'zamonaviy', n: 'Konga', fam: 'zarbli', color: '#8e3b1f', hits: [['past', 'Past', 'katta konga'], ['orta', 'Oʻrta', 'oʻrtacha konga'], ['baland', 'Baland', 'kichik konga'], ['tap', 'Tap', 'barmoq uchi bilan']],
    fact: 'Konga — Kubadan kelgan baland, ingichka barabanlar. Ularni kaft va barmoqlar bilan chalishadi. Odatda 2–3 tasi birga turadi: kattasi past, kichigi baland ovoz beradi.' },
  { id: 'marakas', sec: 'zamonaviy', n: 'Marakas', fam: 'zarbli', color: '#d4892a', hits: [['shiq', 'Shiq', 'silkiting'], ['chiq', 'Chiq', 'keskin silkiting'], ['tez', 'Tez-tez', 'aylantirib silkiting']],
    fact: 'Marakas — ichi donachalar bilan toʻla ikki dumaloq shaqildoq. Ularni silkitganda donachalar shiqillab, raqsga ritm beradi.' },
  { id: 'kastanyet', sec: 'zamonaviy', n: 'Kastanyet', fam: 'zarbli', color: '#4e342e', hits: [['chak', 'Chak', 'chap qobiqcha'], ['chik', 'Chik', 'oʻng qobiqcha'], ['trel', 'Trel', 'tez-tez chertish']],
    fact: 'Kastanyet — ikkita yogʻoch qobiqcha. Ispan raqqoslari ularni barmoqlariga kiyib, «chak-chak» chalib raqs tushishadi.' },
  { id: 'gong', sec: 'zamonaviy', n: 'Gong', fam: 'zarbli', color: '#b8860b', hits: [['gong', 'Gong', 'oʻrtasiga kuchli uring'], ['yengil', 'Yengil', 'chetiga sekin uring']],
    fact: 'Gong — osib qoʻyilgan katta metall disk. Unga yumshoq bolgʻacha bilan ursangiz, ovozi uzoq vaqt «guvillab» turadi. Gong Sharqiy Osiyodan kelgan.' }
];
for (const x of INSTRUMENTS) x.sec ||= 'milliy';
export const INST = Object.fromEntries(INSTRUMENTS.map(x => [x.id, x]));
export const isMelodic = id => !INST[id]?.hits;
/** Nota choʻziladigan cholgʻu (puflama, kamonli, akkordeon, sintezator) */
export const isSustained = id => !!INST[id] && (INST[id].sus || ['puflama', 'kamonli'].includes(INST[id].fam));
/** Cholgʻuning klavish notalari (MIDI): oddiy cholgʻuda Do…Do² (8 ta), karnayda 3 ta */
export const instKeys = id => (INST[id].keys ? INST[id].keys : Array.from({ length: 8 }, (_, i) => degreeMidi(i, INST[id].base)));

// ---------- chizmalar ----------
const wood = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>`;
const bowl = (id, a, b, c) => `<radialGradient id="${id}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const SH = '<filter id="ish" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-opacity=".28"/></filter>';

/** Pardali cholgʻu: dasta, pardalar, torlar (ochiq torlar — base dan oraliqlar) */
function fretted({ id, nut, bridge, ys, open, frets = 12, neck, head, body, extra = '', fretStyle = 'tie', defs = '', hitW = 0, strColor = '#f4f0e6', marks = [], vb = '0 0 640 220' }) {
  const L = nut - bridge, fx = n => nut - L * (1 - 2 ** (-n / 12));
  const fr = Array.from({ length: frets }, (_, k) => fx(k + 1)).filter(x => x > neck.x)
    .map(x => (fretStyle === 'bar' ? `<rect x="${x - 2}" y="${neck.y - 1}" width="4" height="${neck.h + 2}" rx="1" fill="#e8d3a8" stroke="#6d4c2a" stroke-width=".8"/>` : fretStyle === 'metal' ? `<rect x="${x - 1.3}" y="${neck.y}" width="2.6" height="${neck.h}" fill="#d7dde0" stroke="#78909c" stroke-width=".5"/>` : `<path d="M${x} ${neck.y - 1}v${neck.h + 2}" stroke="#2b1a0e" stroke-width="2.2"/><path d="M${x + 1.4} ${neck.y}v${neck.h}" stroke="#d9b98a" stroke-width=".7" opacity=".7"/>`)).join('');
  // pardalar orasidagi nuqta belgilar (gitarada 3, 5, 7, 9, 12)
  const mk = marks.map(n => { const x = (fx(n) + fx(n - 1)) / 2, cy = neck.y + neck.h / 2; return n % 12 ? `<circle cx="${x}" cy="${cy}" r="3.2" fill="#f5f5f0" opacity=".85"/>` : `<circle cx="${x}" cy="${cy - neck.h / 4}" r="3" fill="#f5f5f0" opacity=".85"/><circle cx="${x}" cy="${cy + neck.h / 4}" r="3" fill="#f5f5f0" opacity=".85"/>`; }).join('');
  // bosish zonasi: qoʻshni torlar orasidagi oʻrtagacha (zonalar ustma-ust tushmaydi — yaqin torlarda ham bosilgan tor chalinadi)
  const W = hitW || Math.max(26, 52 / ys.length), yo = [...ys].sort((a, b) => a - b);
  const zone = y => { const k = yo.indexOf(y), a = k > 0 ? Math.max((yo[k - 1] + y) / 2, y - W / 2) : y - W / 2, b = k < yo.length - 1 ? Math.min((y + yo[k + 1]) / 2, y + W / 2) : y + W / 2; return [a, b - a]; };
  const strs = ys.map((y, i) => { const [zy, zh] = zone(y); return `<line class="str" x1="${bridge}" y1="${y}" x2="${nut + 4}" y2="${y}" stroke="${strColor}" stroke-width="${1.1 + (ys.length - i) * 0.25}"/><rect data-str="${i}" x="${bridge}" y="${zy}" width="${nut - bridge}" height="${zh}" fill="transparent" style="cursor:pointer"/>`; }).join('');
  return `<svg class="inst" viewBox="${vb}" data-inst="${id}" data-nut="${nut}" data-bridge="${bridge}" data-neck="${neck.x}" data-open="${open.join(',')}" role="img" aria-label="${INST[id].n}"><defs>${SH}${defs}</defs><g filter="url(#ish)">${body}<rect x="${neck.x}" y="${neck.y}" width="${nut - neck.x}" height="${neck.h}" rx="4" fill="url(#${id}N)"/>${head}</g>${mk}${fr}<rect x="${nut - 3}" y="${neck.y - 2}" width="6" height="${neck.h + 4}" rx="2" fill="#f1e4c8"/>${extra}${strs}</svg>`;
}

const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** Klaviatura: lo…hi (MIDI). Oq klavishda — nota rangi (Do-majordagi pogʻona). vertical — akkordeondagidek tik. */
function keyboard({ lo, hi, x, y, w, h, base = 60, vertical = false }) {
  const whites = [], blacks = [];
  for (let m = lo; m <= hi; m++) (WHITE.includes(m % 12) ? whites : blacks).push(m);
  const kw = (vertical ? h : w) / whites.length, len = vertical ? w : h;
  const pos = m => whites.indexOf(m) >= 0 ? whites.indexOf(m) : whites.indexOf(m - 1) + 1; // qora klavish — oq klavishlar chegarasida
  const R = (a, b, la, lb, attrs) => (vertical ? `<rect x="${x + b}" y="${y + a}" width="${lb}" height="${la}" ${attrs}/>` : `<rect x="${x + a}" y="${y + b}" width="${la}" height="${lb}" ${attrs}/>`);
  const wk = whites.map((m, i) => {
    const d = WHITE.indexOf(((m - base) % 12 + 12) % 12) + 7 * Math.floor((m - base) / 12);
    const c = vertical ? [x + len - 12, y + i * kw + kw / 2] : [x + i * kw + kw / 2, y + len - 12];
    return R(i * kw + 0.8, 0, kw - 1.6, len, `rx="3" class="pkey wk" data-midi="${m}" fill="#fdfcf6" stroke="#6b6b6b" stroke-width="1" style="cursor:pointer"`) + `<circle cx="${c[0]}" cy="${c[1]}" r="${Math.min(6, kw / 4)}" fill="${degreeColor(d)}" pointer-events="none"/>`;
  }).join('');
  const bk = blacks.map(m => R(pos(m) * kw - kw * 0.31, 0, kw * 0.62, len * 0.62, `rx="2" class="pkey bk" data-midi="${m}" fill="#1c1c1c" stroke="#000" style="cursor:pointer"`)).join('');
  return wk + bk;
}
const metal = (id, a = '#ffffff', b = '#b0bec5', c = '#607d8b') => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const brassG = id => metal(id, '#fff3a8', '#e2b32b', '#8d6e1a');
/** Puflama cholgʻu teshigi / klapani: data-deg — Do-majordagi pogʻona */
const hole = (x, y, i, r = 11, fill = '#1b0f06', ring = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${degreeColor(i)}" stroke-width="3"/>${ring}<circle cx="${x}" cy="${y}" r="${r / 2}" fill="${fill}"/><circle data-deg="${i}" cx="${x}" cy="${y}" r="${r + 7}" fill="transparent" style="cursor:pointer"/>`;

const ART = {
  dutor: () => fretted({
    id: 'dutor', nut: 560, bridge: 72, ys: [106, 115], open: [0, 7], frets: 14, neck: { x: 196, y: 100, h: 21 },
    defs: wood('dutorN', '#7a4319', '#b06e33') + bowl('dutorB', '#e9ad68', '#a85f25', '#5b2f10'),
    body: `<path d="M206 110C180 66 146 44 104 44C58 44 24 74 24 110s34 66 80 66c42 0 76-22 102-66z" fill="url(#dutorB)"/><path d="M200 110C176 74 146 56 106 56" stroke="#ffffff30" stroke-width="3" fill="none"/>${[[96, 92], [108, 98], [96, 128], [108, 122], [84, 110], [120, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#3b1f0b"/>`).join('')}`,
    head: `<rect x="556" y="97" width="62" height="27" rx="7" fill="#6b3a16"/><g fill="#3b1f0b"><rect x="574" y="82" width="7" height="18" rx="3"/><rect x="598" y="121" width="7" height="18" rx="3"/></g><circle cx="577" cy="80" r="6" fill="#8a4b20"/><circle cx="601" cy="141" r="6" fill="#8a4b20"/>`,
    extra: '<rect x="66" y="100" width="12" height="21" rx="2" fill="#f3e3c3" stroke="#6b3a16"/>'
  }),
  rubob: () => fretted({
    id: 'rubob', nut: 566, bridge: 96, ys: [104, 110, 116], open: [0, 5, 10], frets: 12, neck: { x: 186, y: 99, h: 22 },
    defs: wood('rubobN', '#5d2c0c', '#9a5524') + '<radialGradient id="rubobS" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fbf1dc"/><stop offset="1" stop-color="#d9c29a"/></radialGradient>',
    body: `<ellipse cx="112" cy="110" rx="80" ry="68" fill="#5d2c0c"/><circle cx="110" cy="110" r="58" fill="url(#rubobS)" stroke="#3b1f0b" stroke-width="3"/><path d="M178 70q22 8 30 24M178 150q22-8 30-24" stroke="#5d2c0c" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M196 62l18-18M196 158l18 18" stroke="#3b1f0b" stroke-width="6" stroke-linecap="round"/>`,
    head: `<path d="M562 98h40l14-12v48l-14-12h-40z" fill="#5d2c0c"/><g fill="#2b1407">${[576, 592].map(x => `<rect x="${x}" y="80" width="6" height="18" rx="3"/><rect x="${x}" y="122" width="6" height="18" rx="3"/>`).join('')}</g>`,
    extra: '<rect x="90" y="99" width="12" height="22" rx="2" fill="#e6cf9c" stroke="#5d2c0c"/>'
  }),
  tanbur: () => fretted({
    id: 'tanbur', nut: 600, bridge: 64, ys: [105, 111, 117], open: [0, 5, 7], frets: 17, neck: { x: 150, y: 101, h: 19 }, fretStyle: 'bar',
    defs: wood('tanburN', '#6d3b17', '#a9672f') + bowl('tanburB', '#e2a65f', '#9c5a26', '#552c0e'),
    body: `<path d="M160 110C140 76 116 60 88 60C52 60 26 82 26 110s26 50 62 50c28 0 52-16 72-50z" fill="url(#tanburB)"/>${Array.from({ length: 7 }, (_, k) => `<path d="M${40 + k * 16} ${72 + Math.abs(3 - k) * 4}q8 38 0 76" stroke="#00000022" stroke-width="1.5" fill="none"/>`).join('')}`,
    head: `<rect x="596" y="99" width="34" height="23" rx="5" fill="#5a2f10"/><g fill="#2b1407"><rect x="606" y="84" width="6" height="16" rx="3"/><rect x="618" y="121" width="6" height="16" rx="3"/></g>${[260, 340, 420].map(x => `<circle cx="${x}" cy="110.5" r="3" fill="#f6e7c6"/>`).join('')}`,
    extra: '<rect x="58" y="101" width="11" height="19" rx="2" fill="#f3e3c3" stroke="#5a2f10"/>'
  }),
  gijjak: () => fretted({
    id: 'gijjak', nut: 470, bridge: 120, ys: [104, 110, 116], open: [0, 7, 14], frets: 0, neck: { x: 196, y: 100, h: 20 },
    defs: wood('gijjakN', '#4e2a12', '#8d5a33') + bowl('gijjakB', '#a1765a', '#6d4c41', '#3e2a22') + '<radialGradient id="gijjakS" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff6e3"/><stop offset="1" stop-color="#dcc6a0"/></radialGradient>',
    body: `<path d="M22 110h34" stroke="#8a8a8a" stroke-width="6" stroke-linecap="round"/><circle cx="128" cy="110" r="74" fill="url(#gijjakB)"/>${Array.from({ length: 8 }, (_, k) => `<path d="M${70 + k * 15} ${44 + Math.abs(3.5 - k) * 6}q6 66 0 132" stroke="#ffffff18" stroke-width="2" fill="none"/>`).join('')}<circle cx="128" cy="110" r="50" fill="url(#gijjakS)" stroke="#3e2a22" stroke-width="3"/>`,
    head: `<rect x="466" y="96" width="70" height="28" rx="8" fill="#4e2a12"/><g fill="#2b1407">${[484, 504, 524].map((x, i) => `<rect x="${x}" y="${i % 2 ? 122 : 80}" width="7" height="18" rx="3"/>`).join('')}</g>`,
    extra: `<rect x="114" y="100" width="12" height="20" rx="2" fill="#e6cf9c" stroke="#4e2a12"/><g class="bow"><path d="M110 40q230 -36 430 6" stroke="#5d4037" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M118 46q226 -30 414 4" stroke="#f5f0e1" stroke-width="2" fill="none"/></g>`
  }),
  chang: () => {
    const N = 15, top = 40, bot = 190, ln = y => 60 + (y - top) * 0.5, rn = y => 580 - (y - top) * 0.5;
    const strs = Array.from({ length: N }, (_, i) => {
      const y = top + 8 + i * ((bot - top - 16) / (N - 1)), m = degreeMidi(i, INST.chang.base);
      return `<line class="str" x1="${ln(y) + 14}" y1="${y}" x2="${rn(y) - 14}" y2="${y}" stroke="#ece7da" stroke-width="1.6"/><circle cx="${ln(y) + 8}" cy="${y}" r="3.2" fill="${degreeColor(i)}"/><line data-midi="${m}" x1="${ln(y) + 14}" y1="${y}" x2="${rn(y) - 14}" y2="${y}" stroke="transparent" stroke-width="9" style="cursor:pointer"/>`;
    }).join('');
    return `<svg class="inst" viewBox="0 0 640 230" data-inst="chang" role="img" aria-label="Chang"><defs>${SH}${wood('changW', '#8d5524', '#c98a4b')}</defs><g filter="url(#ish)"><path d="M60 ${top}H580L505 ${bot}H135Z" fill="url(#changW)" stroke="#5a2f10" stroke-width="5" stroke-linejoin="round"/><path d="M84 ${top + 8}H556L493 ${bot - 8}H147Z" fill="#c98a4b" opacity=".55"/>${[[250, 116], [390, 116]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#5a2f10" stroke-width="3"/><circle cx="${x}" cy="${y}" r="10" fill="#5a2f10" opacity=".5"/>`).join('')}</g>${strs}<g class="mallets"><path d="M560 196l60-26M572 206l58-20" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/><ellipse cx="560" cy="197" rx="7" ry="4" fill="#3e2723"/><ellipse cx="572" cy="207" rx="7" ry="4" fill="#3e2723"/></g></svg>`;
  },
  nay: () => {
    const holes = [300, 340, 380, 430, 470, 510];
    return `<svg class="inst" viewBox="0 0 640 200" data-inst="nay" role="img" aria-label="Nay"><defs>${SH}${wood('nayW', '#b8894a', '#e8c98b')}</defs><g filter="url(#ish)"><rect x="40" y="88" width="560" height="26" rx="12" fill="url(#nayW)"/>${[60, 200, 560].map(x => `<rect x="${x}" y="86" width="8" height="30" rx="3" fill="#7a5527"/>`).join('')}</g><ellipse cx="130" cy="101" rx="9" ry="6" fill="#3b2410"/><text x="130" y="76" text-anchor="middle" font-size="13" fill="#6d5a4b">puflash</text>
    ${holes.map((x, i) => `<circle cx="${x}" cy="101" r="12" fill="none" stroke="${degreeColor(i)}" stroke-width="3"/><circle cx="${x}" cy="101" r="6.5" fill="#2b1a0e"/><circle data-deg="${i}" cx="${x}" cy="101" r="18" fill="transparent" style="cursor:pointer"/>`).join('')}</svg>`;
  },
  qoshnay: () => {
    const holes = [250, 290, 330, 370, 410, 450, 490];
    return `<svg class="inst" viewBox="0 0 640 200" data-inst="qoshnay" role="img" aria-label="Qoʻshnay"><defs>${SH}${wood('qoshnayW', '#c19a55', '#efd59a')}</defs><g filter="url(#ish)">${[84, 110].map(y => `<rect x="90" y="${y}" width="470" height="20" rx="9" fill="url(#qoshnayW)"/>`).join('')}<path d="M40 92h52v14H40zM40 118h52v14H40z" fill="#8d6e3c"/>${[150, 330, 540].map(x => `<rect x="${x}" y="80" width="10" height="56" rx="3" fill="#7a5527"/>`).join('')}</g>
    ${holes.map((x, i) => `<g>${[94, 120].map(y => `<circle cx="${x}" cy="${y}" r="5" fill="#2b1a0e"/>`).join('')}<circle cx="${x}" cy="107" r="22" fill="none" stroke="${degreeColor(i)}" stroke-width="2.5" opacity=".9"/><circle data-deg="${i}" cx="${x}" cy="107" r="22" fill="transparent" style="cursor:pointer"/></g>`).join('')}</svg>`;
  },
  surnay: () => {
    const holes = [210, 250, 290, 330, 370, 410, 450];
    return `<svg class="inst" viewBox="0 0 640 200" data-inst="surnay" role="img" aria-label="Surnay"><defs>${SH}${wood('surnayW', '#5d3317', '#a0632f')}<linearGradient id="surnayM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e27a"/><stop offset=".5" stop-color="#c9a227"/><stop offset="1" stop-color="#8d6e1a"/></linearGradient></defs><g filter="url(#ish)"><path d="M70 92L500 84Q560 66 610 34V166Q560 134 500 116L70 108Z" fill="url(#surnayW)"/><ellipse cx="610" cy="100" rx="10" ry="66" fill="#3b1f0b"/><rect x="40" y="94" width="34" height="12" rx="3" fill="url(#surnayM)"/><circle cx="74" cy="100" r="16" fill="url(#surnayM)"/>${[150, 480].map(x => `<rect x="${x}" y="86" width="9" height="28" rx="2" fill="url(#surnayM)"/>`).join('')}</g>
    ${holes.map((x, i) => `<circle cx="${x}" cy="100" r="11" fill="none" stroke="${degreeColor(i)}" stroke-width="3"/><circle cx="${x}" cy="100" r="5.5" fill="#1b0f06"/><circle data-deg="${i}" cx="${x}" cy="100" r="18" fill="transparent" style="cursor:pointer"/>`).join('')}</svg>`;
  },
  karnay: () => `<svg class="inst" viewBox="0 0 640 200" data-inst="karnay" role="img" aria-label="Karnay"><defs>${SH}<linearGradient id="karnayM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".45" stop-color="#e2b32b"/><stop offset="1" stop-color="#8d6e1a"/></linearGradient></defs><g filter="url(#ish)" data-k="1" style="cursor:pointer"><rect x="40" y="94" width="470" height="12" rx="5" fill="url(#karnayM)"/><path d="M506 94L626 40V160L506 106Z" fill="url(#karnayM)"/><ellipse cx="626" cy="100" rx="9" ry="60" fill="#8d6e1a"/>${[150, 270, 390].map(x => `<rect x="${x}" y="88" width="16" height="24" rx="4" fill="url(#karnayM)" stroke="#8d6e1a"/>`).join('')}<path d="M20 92h24v16H20z" fill="#8d6e1a"/></g><text x="300" y="150" text-anchor="middle" font-size="14" fill="#6d5a4b">Karnayning uzunligi — 2–3 metr!</text></svg>`,
  doira: () => {
    const rings = Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * Math.PI * 2, x = 320 + 92 * Math.cos(a), y = 112 + 92 * Math.sin(a); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="none" stroke="#bfc3c7" stroke-width="2.4"/>`; }).join('');
    const tri = Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2, b = a + Math.PI / 24; const P = (r, t) => `${(320 + r * Math.cos(t)).toFixed(1)} ${(112 + r * Math.sin(t)).toFixed(1)}`; return `<path d="M${P(66, a)}L${P(78, b)}L${P(66, a + Math.PI / 12)}Z" fill="#c0392b" opacity=".55"/>`; }).join('');
    return `<svg class="inst" viewBox="0 0 640 230" data-inst="doira" role="img" aria-label="Doira"><defs>${SH}<radialGradient id="doiraS" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff8e6"/><stop offset=".8" stop-color="#ecd7a8"/><stop offset="1" stop-color="#c9a66b"/></radialGradient></defs><g filter="url(#ish)"><circle cx="320" cy="112" r="104" fill="#7b3f16"/><circle cx="320" cy="112" r="84" fill="url(#doiraS)"/></g>${rings}${tri}<circle cx="320" cy="112" r="40" fill="none" stroke="#c0392b" stroke-width="2" stroke-dasharray="5 6" opacity=".6"/><circle class="drumhit" data-drum="doira" cx="320" cy="112" r="106" fill="transparent" style="cursor:pointer"/></svg>`;
  },
  nogora: () => {
    const drum = (x, y, rx, k) => `<g data-hit="${k}" style="cursor:pointer"><path d="M${x - rx} ${y}Q${x - rx * 0.9} ${y + rx * 1.1} ${x} ${y + rx * 1.15}Q${x + rx * 0.9} ${y + rx * 1.1} ${x + rx} ${y}Z" fill="url(#nogoraC)"/>${Array.from({ length: 9 }, (_, i) => { const t = -rx + (i * 2 * rx) / 8; return `<path d="M${x + t} ${y + 4}L${x + t * 0.5} ${y + rx * 1.05}" stroke="#5d4037" stroke-width="1.6"/>`; }).join('')}<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.3}" fill="url(#nogoraS)" stroke="#5d4037" stroke-width="3"/></g>`;
    return `<svg class="inst" viewBox="0 0 640 230" data-inst="nogora" role="img" aria-label="Nogʻora"><defs>${SH}${bowl('nogoraC', '#d7a07a', '#a0623c', '#5e331a')}<radialGradient id="nogoraS" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff6e0"/><stop offset="1" stop-color="#d8bd8a"/></radialGradient></defs><g filter="url(#ish)">${drum(230, 82, 112, 'dum')}${drum(470, 112, 76, 'tak')}</g><path d="M560 30l40 40M590 24l34 34" stroke="#5d4037" stroke-width="5" stroke-linecap="round"/></svg>`;
  },
  sato: () => fretted({
    id: 'sato', nut: 600, bridge: 70, ys: [105, 111, 117], open: [0, 7, 12], frets: 17, neck: { x: 150, y: 101, h: 19 }, fretStyle: 'bar',
    defs: wood('satoN', '#5a2f10', '#8f5427') + bowl('satoB', '#c98a4b', '#8a4b20', '#4a2509'),
    body: `<path d="M158 110C138 80 112 66 86 66C52 66 28 86 28 110s24 44 58 44c26 0 50-14 72-44z" fill="url(#satoB)"/><circle cx="96" cy="110" r="6" fill="#3b1f0b"/>${[[72, 96], [72, 124], [120, 98], [120, 122]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#f1e4c8"/>`).join('')}`,
    head: `<rect x="596" y="99" width="36" height="23" rx="5" fill="#4a2509"/><g fill="#2b1407"><rect x="606" y="84" width="6" height="16" rx="3"/><rect x="618" y="121" width="6" height="16" rx="3"/></g>`,
    extra: `<rect x="64" y="101" width="11" height="19" rx="2" fill="#f3e3c3" stroke="#4a2509"/><g class="bow"><path d="M60 44q250 -34 470 8" stroke="#5d4037" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M68 50q246 -28 454 6" stroke="#f5f0e1" stroke-width="2" fill="none"/></g>`
  }),
  changovuz: () => `<svg class="inst" viewBox="0 0 640 200" data-inst="changovuz" role="img" aria-label="Changʻovuz"><defs>${SH}${metal('chgM', '#eceff1', '#90a4ae', '#455a64')}</defs><g filter="url(#ish)" data-hit="vau" style="cursor:pointer"><path d="M470 84L250 70C170 64 120 76 120 104s50 40 130 34L470 124" fill="none" stroke="url(#chgM)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g data-hit="ding" style="cursor:pointer"><path d="M150 104H540q24 0 30-34" fill="none" stroke="#607d8b" stroke-width="5" stroke-linecap="round"/><path d="M160 104H540q24 0 30-34" fill="none" stroke="transparent" stroke-width="26"/><circle cx="570" cy="66" r="34" fill="transparent"/></g><text x="300" y="176" text-anchor="middle" font-size="14" fill="#6d5a4b">tilchani chertish — «ding», ramka — «vau»</text></svg>`,
  qayroq: () => {
    const stone = (cx, cy, rot, g) => `<ellipse cx="${cx}" cy="${cy}" rx="78" ry="24" transform="rotate(${rot} ${cx} ${cy})" fill="url(#${g})"/>`;
    return `<svg class="inst" viewBox="0 0 640 200" data-inst="qayroq" role="img" aria-label="Qayroq"><defs>${SH}<radialGradient id="qyA" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#9e9e8e"/><stop offset=".6" stop-color="#5d5d52"/><stop offset="1" stop-color="#33332c"/></radialGradient><radialGradient id="qyB" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#8d8778"/><stop offset=".6" stop-color="#4e4a40"/><stop offset="1" stop-color="#2a2822"/></radialGradient></defs>
      <g filter="url(#ish)" data-hit="tak" style="cursor:pointer">${stone(190, 84, -8, 'qyA')}${stone(196, 118, 6, 'qyB')}</g><g filter="url(#ish)" data-hit="tir" style="cursor:pointer">${stone(450, 84, 8, 'qyB')}${stone(444, 118, -6, 'qyA')}</g>
      <text x="193" y="176" text-anchor="middle" font-size="15" fill="#6d5a4b">Tak</text><text x="447" y="176" text-anchor="middle" font-size="15" fill="#6d5a4b">Tirr</text></svg>`;
  },

  // ---------- zamonaviy ----------
  fortepiano: () => `<svg class="inst" viewBox="0 0 640 232" data-inst="fortepiano" role="img" aria-label="Fortepiano"><defs>${SH}<linearGradient id="fpC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d3d3d"/><stop offset=".5" stop-color="#151515"/><stop offset="1" stop-color="#050505"/></linearGradient></defs>
    <g filter="url(#ish)"><rect x="16" y="8" width="608" height="128" rx="10" fill="url(#fpC)"/><rect x="200" y="22" width="240" height="66" rx="4" fill="#202020" stroke="#4a4a4a"/><rect x="262" y="14" width="116" height="70" rx="2" fill="#fbf8ef"/>${[0, 1, 2, 3, 4].map(k => `<line x1="270" x2="370" y1="${30 + k * 6}" y2="${30 + k * 6}" stroke="#777" stroke-width=".8"/><line x1="270" x2="370" y1="${58 + k * 5}" y2="${58 + k * 5}" stroke="#777" stroke-width=".8"/>`).join('')}<path d="M34 118H606" stroke="#c9a227" stroke-width="2"/><rect x="16" y="126" width="608" height="100" rx="6" fill="#0c0c0c"/></g>
    ${keyboard({ lo: 60, hi: 79, x: 28, y: 132, w: 584, h: 88 })}</svg>`,
  sintezator: () => `<svg class="inst" viewBox="0 0 640 232" data-inst="sintezator" role="img" aria-label="Sintezator"><defs>${SH}${metal('snB', '#eceff1', '#b0bec5', '#78909c')}</defs>
    <g filter="url(#ish)"><rect x="10" y="20" width="620" height="206" rx="16" fill="url(#snB)"/><rect x="10" y="20" width="620" height="100" rx="16" fill="#cfd8dc"/>
    ${[60, 580].map(cx => `<circle cx="${cx}" cy="70" r="34" fill="#37474f"/>${Array.from({ length: 19 }, (_, k) => { const a = k / 19 * Math.PI * 2, r = k % 2 ? 20 : 10; return `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(70 + r * Math.sin(a)).toFixed(1)}" r="2.2" fill="#90a4ae"/>`; }).join('')}`).join('')}
    <rect x="236" y="34" width="168" height="48" rx="6" fill="#0d3b1e" stroke="#263238" stroke-width="3"/><text x="320" y="56" text-anchor="middle" font-size="15" font-family="monospace" fill="#69f0ae">SINTEZATOR</text><text x="320" y="74" text-anchor="middle" font-size="12" font-family="monospace" fill="#69f0ae">♪ 001 PIANO</text>
    ${[118, 150, 182].map(x => `<circle cx="${x}" cy="60" r="12" fill="#263238"/><path d="M${x} 60v-10" stroke="#fff" stroke-width="2.5"/>`).join('')}${['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'].map((c, i) => `<rect x="${428 + (i % 3) * 32}" y="${40 + Math.floor(i / 3) * 26}" width="24" height="16" rx="4" fill="${c}"/>`).join('')}</g>
    ${keyboard({ lo: 60, hi: 79, x: 28, y: 128, w: 584, h: 92 })}</svg>`,
  akkordeon: () => {
    const folds = Array.from({ length: 11 }, (_, k) => { const x = 196 + k * 22; return `<path d="M${x} 22L${x + 11} 34V196L${x} 208L${x + 22} 208L${x + 11} 196V34L${x + 22} 22Z" fill="${k % 2 ? '#212121' : '#b71c1c'}"/><path d="M${x} 22V208" stroke="#e0e0e0" stroke-width="1.2"/>`; }).join('');
    return `<svg class="inst" viewBox="0 0 640 230" data-inst="akkordeon" role="img" aria-label="Akkordeon"><defs>${SH}<linearGradient id="akB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e53935"/><stop offset="1" stop-color="#8e1414"/></linearGradient></defs>
      <g filter="url(#ish)"><rect x="24" y="12" width="176" height="206" rx="10" fill="url(#akB)"/>${folds}<rect x="438" y="12" width="178" height="206" rx="10" fill="url(#akB)"/>
      ${Array.from({ length: 24 }, (_, k) => `<circle cx="${470 + (k % 4) * 36}" cy="${40 + Math.floor(k / 4) * 30}" r="10" fill="#f5f5f5" stroke="#9e9e9e"/>`).join('')}<path d="M24 40h20M24 190h20" stroke="#c9a227" stroke-width="4"/></g>
      ${keyboard({ lo: 60, hi: 72, x: 62, y: 18, w: 130, h: 194, vertical: true })}</svg>`;
  },
  gitara: () => fretted({
    id: 'gitara', nut: 600, bridge: 112, ys: [98, 104.8, 111.6, 118.4, 125.2, 132], open: [-8, -3, 2, 7, 11, 16], frets: 12, neck: { x: 262, y: 92, h: 46 }, fretStyle: 'metal', hitW: 7,
    defs: wood('gitaraN', '#2b1a10', '#4e3020') + bowl('gitaraB', '#f6c78a', '#d08c45', '#8a4f1c'),
    body: `<path d="M276 115C276 72 244 52 214 60C190 66 178 48 146 36C104 20 28 32 20 115C28 198 104 210 146 194C178 182 190 164 214 170C244 178 276 158 276 115Z" fill="url(#gitaraB)" stroke="#5d3412" stroke-width="3"/><circle cx="212" cy="115" r="26" fill="#2b1a0e"/><circle cx="212" cy="115" r="31" fill="none" stroke="#8d5a2b" stroke-width="4" stroke-dasharray="3 2"/><rect x="104" y="90" width="18" height="50" rx="4" fill="#3e2415"/>`,
    head: `<path d="M596 90h38l6 6v38l-6 6h-38z" fill="#3e2415"/>${[606, 618, 630].map(x => `<circle cx="${x}" cy="84" r="5" fill="#e0e0e0" stroke="#9e9e9e"/><circle cx="${x}" cy="146" r="5" fill="#e0e0e0" stroke="#9e9e9e"/>`).join('')}`
  }),
  elektrogitara: () => fretted({
    id: 'elektrogitara', nut: 600, bridge: 104, ys: [100, 106, 112, 118, 124, 130], open: [-8, -3, 2, 7, 11, 16], frets: 21, neck: { x: 262, y: 95, h: 40 }, fretStyle: 'metal', hitW: 6.5, marks: [3, 5, 7, 9, 12],
    defs: wood('elektrogitaraN', '#d9a45e', '#f2cc8f') + '<linearGradient id="egB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7043"/><stop offset=".5" stop-color="#d84315"/><stop offset="1" stop-color="#8a2a0b"/></linearGradient>',
    body: `<path d="M282 96C264 72 252 42 224 32C208 27 200 46 212 60C196 68 160 64 140 52C110 32 58 32 34 62C14 86 14 144 34 168C58 198 110 198 140 180C160 170 190 168 206 176C196 192 204 206 222 200C252 190 264 160 282 134Z" fill="url(#egB)" stroke="#5d1a06" stroke-width="2.5"/>
      <path d="M272 98L200 86C152 78 120 86 104 102C96 114 100 130 112 138C140 152 210 148 272 132Z" fill="#fafafa"/>${[150, 186, 222].map(x => `<rect x="${x}" y="96" width="14" height="38" rx="5" fill="#f5f5f5" stroke="#bdbdbd"/>`).join('')}${[[128, 152], [152, 158], [176, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#9e9e9e"/>`).join('')}<rect x="96" y="96" width="16" height="38" rx="3" fill="#cfd8dc" stroke="#78909c"/>`,
    head: `<path d="M596 95h20q24-6 24 10v12q0 10-14 14l-30 6z" fill="#e6b877"/>${[0, 1, 2, 3, 4, 5].map(k => `<circle cx="${604 + k * 6}" cy="88" r="3" fill="#cfd8dc" stroke="#78909c"/>`).join('')}`
  }),
  arfa: () => {
    const N = 12, ny = x => 30 + (x - 60) * 0.05 + 10 * Math.sin(((x - 60) / 540) * 2 * Math.PI), sb = x => 212 - (x - 90) * 0.28;
    const neckPts = Array.from({ length: 28 }, (_, k) => { const x = 60 + k * 20; return `${x},${ny(x).toFixed(1)}`; }).join(' ');
    const strs = Array.from({ length: N }, (_, i) => {
      const x = 118 + i * 38, m = degreeMidi(i, INST.arfa.base), pc = m % 12, col = pc === 0 ? '#d32f2f' : pc === 5 ? '#1a237e' : '#efe6cf';
      return `<line class="str" x1="${x}" y1="${(ny(x) + 6).toFixed(1)}" x2="${x}" y2="${(sb(x) - 4).toFixed(1)}" stroke="${col}" stroke-width="${2.6 - i * 0.1}"/><circle cx="${x}" cy="${(ny(x) + 6).toFixed(1)}" r="2.6" fill="#c9a227"/><line data-midi="${m}" x1="${x}" y1="${(ny(x) + 6).toFixed(1)}" x2="${x}" y2="${(sb(x) - 4).toFixed(1)}" stroke="transparent" stroke-width="30" style="cursor:pointer"/>`;
    }).join('');
    return `<svg class="inst" viewBox="0 0 640 240" data-inst="arfa" role="img" aria-label="Arfa"><defs>${SH}${brassG('arG')}${wood('arW', '#a8742f', '#e0b46a')}</defs><g filter="url(#ish)"><rect x="50" y="22" width="20" height="200" rx="6" fill="url(#arG)"/><polyline points="${neckPts}" fill="none" stroke="url(#arW)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M86 214L600 70" stroke="url(#arW)" stroke-width="22" stroke-linecap="round"/><rect x="36" y="212" width="80" height="20" rx="5" fill="#8d6e1a"/></g>${strs}</svg>`;
  },
  skripka: () => fretted({
    id: 'skripka', nut: 500, bridge: 168, ys: [102, 108, 114, 120], open: [-5, 2, 9, 16], frets: 0, neck: { x: 200, y: 98, h: 26 }, hitW: 8,
    defs: wood('skripkaN', '#0d0d0d', '#2e2e2e') + bowl('skripkaB', '#e98a44', '#b4521c', '#5e2208'),
    body: `<path d="M282 111C282 80 264 62 242 64C228 66 224 76 212 76C202 76 198 56 162 48C112 38 40 44 24 76C16 92 16 130 24 146C40 178 112 184 162 174C198 166 202 146 212 146C224 146 228 156 242 158C264 160 282 142 282 111Z" fill="url(#skripkaB)" stroke="#4a1a05" stroke-width="2.5"/><path d="M28 104h22v14H28z" fill="#1b1b1b" rx="4"/>
      <path d="M176 82c-10 0-8 10-2 10M176 82c8-4 14 2 8 8" stroke="#2b0f03" stroke-width="2.5" fill="none"/><path d="M176 140c-10 0-8-10-2-10M176 140c8 4 14-2 8-8" stroke="#2b0f03" stroke-width="2.5" fill="none"/><path d="M60 98L104 104V118L60 124Z" fill="#1b1b1b"/>`,
    head: `<rect x="496" y="100" width="56" height="22" rx="5" fill="#8a3a12"/><circle cx="566" cy="111" r="16" fill="#8a3a12"/><circle cx="566" cy="111" r="8" fill="none" stroke="#4a1a05" stroke-width="2.5"/>${[510, 532].map(x => `<rect x="${x}" y="86" width="6" height="14" rx="3" fill="#1b1b1b"/><rect x="${x + 8}" y="122" width="6" height="14" rx="3" fill="#1b1b1b"/>`).join('')}`,
    extra: `<rect x="164" y="98" width="8" height="26" rx="2" fill="#f3e3c3" stroke="#4a1a05"/><g class="bow"><path d="M90 40q220 -34 420 8" stroke="#3e2723" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M98 46q216 -28 404 6" stroke="#f5f0e1" stroke-width="2" fill="none"/></g>`
  }),
  fleyta: () => `<svg class="inst" viewBox="0 0 640 200" data-inst="fleyta" role="img" aria-label="Fleyta"><defs>${SH}${metal('flM')}</defs><g filter="url(#ish)"><rect x="24" y="90" width="596" height="22" rx="10" fill="url(#flM)"/>${[150, 470].map(x => `<rect x="${x}" y="88" width="10" height="26" rx="3" fill="#90a4ae"/>`).join('')}<path d="M60 101h500" stroke="#78909c" stroke-width="1.5"/></g><ellipse cx="90" cy="101" rx="10" ry="6" fill="#263238"/><text x="90" y="76" text-anchor="middle" font-size="13" fill="#6d5a4b">puflash</text>
    ${[230, 280, 330, 390, 440, 490, 540].map((x, i) => hole(x, 101, i, 11, '#eceff1', `<circle cx="${x}" cy="101" r="8" fill="url(#flM)" stroke="#78909c"/>`)).join('')}</svg>`,
  klarnet: () => `<svg class="inst" viewBox="0 0 640 200" data-inst="klarnet" role="img" aria-label="Klarnet"><defs>${SH}<linearGradient id="klB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5a5a"/><stop offset=".4" stop-color="#1f1f1f"/><stop offset="1" stop-color="#050505"/></linearGradient>${metal('klM')}</defs>
    <g filter="url(#ish)"><path d="M18 96L66 92V110L18 106Z" fill="url(#klB)"/><rect x="62" y="88" width="14" height="26" rx="3" fill="url(#klM)"/><rect x="74" y="89" width="480" height="24" rx="6" fill="url(#klB)"/><path d="M552 89L620 58V144L552 113Z" fill="url(#klB)"/><ellipse cx="620" cy="101" rx="7" ry="43" fill="#0a0a0a"/>${[180, 360, 552].map(x => `<rect x="${x - 4}" y="87" width="8" height="28" rx="2" fill="url(#klM)"/>`).join('')}<path d="M190 96h350" stroke="#b0bec5" stroke-width="1.5"/></g>
    ${[210, 250, 290, 400, 440, 480, 520].map((x, i) => hole(x, 101, i, 10, '#000', `<circle cx="${x}" cy="101" r="7.5" fill="none" stroke="#cfd8dc" stroke-width="2"/>`)).join('')}</svg>`,
  saksofon: () => `<svg class="inst" viewBox="0 0 640 220" data-inst="saksofon" role="img" aria-label="Saksofon"><defs>${SH}${brassG('sxM')}</defs>
    <g filter="url(#ish)"><path d="M14 98h26v12H14z" fill="#111"/><path d="M40 104C70 104 80 128 104 134" stroke="url(#sxM)" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M100 128L478 116V158L100 142Z" fill="url(#sxM)"/>
    <path d="M478 116C548 116 560 70 500 54L486 86C520 94 516 116 478 116Z" fill="url(#sxM)"/><path d="M478 158C590 158 600 54 500 46" stroke="url(#sxM)" stroke-width="2" fill="none"/><path d="M478 158C584 156 596 62 500 50L486 86C536 96 528 142 478 142Z" fill="url(#sxM)"/>
    <path d="M500 50L380 24V104L486 86Z" fill="url(#sxM)"/><ellipse cx="380" cy="64" rx="14" ry="40" fill="#8d6e1a"/><ellipse cx="380" cy="64" rx="9" ry="33" fill="#3b2a07"/></g>
    ${[150, 196, 242, 288, 334, 380, 426].map((x, i) => hole(x, 136 - (x - 100) * 0.006, i, 10, '#fff8e1', `<circle cx="${x}" cy="${(136 - (x - 100) * 0.006).toFixed(1)}" r="7.5" fill="#fffaf0" stroke="#8d6e1a" stroke-width="1.5"/>`)).join('')}</svg>`,
  truba: () => `<svg class="inst" viewBox="0 0 640 210" data-inst="truba" role="img" aria-label="Truba"><defs>${SH}${brassG('trM')}</defs>
    <g filter="url(#ish)" fill="none" stroke="#d4a72c" stroke-linecap="round"><path d="M20 112H440" stroke-width="10"/><path d="M290 150H440Q470 150 470 131T440 112" stroke-width="10"/><path d="M290 150Q250 150 250 131T290 112" stroke-width="9"/><path d="M290 74H430Q446 74 446 93T430 112" stroke-width="9"/></g>
    <g fill="none" stroke="#fff3a8" stroke-width="2.5" stroke-linecap="round" opacity=".8"><path d="M24 109H440"/><path d="M292 147H440"/><path d="M292 71H430"/></g>
    <g filter="url(#ish)"><path d="M440 102L620 46V176L440 122Z" fill="url(#trM)"/><ellipse cx="620" cy="111" rx="10" ry="65" fill="#8d6e1a"/><ellipse cx="620" cy="111" rx="6" ry="56" fill="#5d4a10"/><path d="M12 106h14v12H12z" fill="#b0bec5"/>
    ${[310, 350, 390].map(x => `<rect x="${x - 13}" y="64" width="26" height="100" rx="8" fill="url(#trM)" stroke="#8d6e1a"/><rect x="${x - 4}" y="38" width="8" height="28" fill="#c9a227"/>`).join('')}</g>
    ${[310, 350, 390].map((x, k) => `<circle cx="${x}" cy="34" r="13" fill="#fffaf0" stroke="${degreeColor(k * 2)}" stroke-width="4"/><circle data-deg="${k * 2}" cx="${x}" cy="40" r="20" fill="transparent" style="cursor:pointer"/>`).join('')}<text x="350" y="196" text-anchor="middle" font-size="13" fill="#6d5a4b">klapanlarni bosing</text></svg>`,
  ksilofon: () => {
    const bars = Array.from({ length: 8 }, (_, i) => {
      const x = 56 + i * 68, h = 176 - i * 10, y = 116 - h / 2, m = degreeMidi(i, INST.ksilofon.base);
      return `<rect class="xbar" data-midi="${m}" x="${x}" y="${y}" width="56" height="${h}" rx="6" fill="url(#ksW)" stroke="#5a3210" stroke-width="2" style="cursor:pointer"/><circle cx="${x + 28}" cy="${y + 14}" r="3" fill="#cfd8dc" pointer-events="none"/><circle cx="${x + 28}" cy="${y + h - 14}" r="3" fill="#cfd8dc" pointer-events="none"/><circle cx="${x + 28}" cy="116" r="7" fill="${degreeColor(i)}" pointer-events="none"/>`;
    }).join('');
    return `<svg class="inst" viewBox="0 0 640 232" data-inst="ksilofon" role="img" aria-label="Ksilofon"><defs>${SH}<linearGradient id="ksW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b06a2c"/><stop offset=".5" stop-color="#d9965a"/><stop offset="1" stop-color="#9a5522"/></linearGradient></defs><g filter="url(#ish)"><path d="M40 40L600 66M40 192L600 166" stroke="#4e342e" stroke-width="10" stroke-linecap="round"/>${bars}</g><g class="mallets"><path d="M540 218l70-30M556 226l66-26" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/><circle cx="538" cy="219" r="8" fill="#e53935"/><circle cx="554" cy="227" r="8" fill="#e53935"/></g></svg>`;
  },
  baraban: () => {
    const shell = (cx, cy, rx, h, k) => `<g data-hit="${k}" style="cursor:pointer"><path d="M${cx - rx} ${cy}v${h}a${rx} ${rx * 0.3} 0 0 0 ${2 * rx} 0v${-h}Z" fill="url(#brR)"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.3}" fill="#f5f5f0" stroke="#9e9e9e" stroke-width="2.5"/></g>`;
    const cym = (cx, cy, rx, k) => `<g data-hit="${k}" style="cursor:pointer"><path d="M${cx} ${cy}V226" stroke="#78909c" stroke-width="4"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.16}" fill="url(#brC)" stroke="#8d6e1a"/><ellipse cx="${cx}" cy="${cy}" rx="${rx + 6}" ry="${rx * 0.4}" fill="transparent"/></g>`;
    return `<svg class="inst" viewBox="0 0 640 240" data-inst="baraban" role="img" aria-label="Baraban qurilmasi"><defs>${SH}<linearGradient id="brR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7f0000"/><stop offset=".45" stop-color="#e53935"/><stop offset="1" stop-color="#7f0000"/></linearGradient>${brassG('brC')}</defs>
      <g filter="url(#ish)">${cym(84, 82, 54, 'hat')}<ellipse cx="84" cy="90" rx="54" ry="8" fill="url(#brC)" pointer-events="none"/>${cym(560, 44, 66, 'crash')}${shell(168, 132, 50, 40, 'snare')}
      <g data-hit="kick" style="cursor:pointer"><circle cx="318" cy="160" r="70" fill="url(#brR)"/><circle cx="318" cy="160" r="60" fill="#1b1b1b"/><circle cx="318" cy="160" r="24" fill="none" stroke="#e53935" stroke-width="5"/><path d="M318 230v8M270 228l-12 10M366 228l12 10" stroke="#78909c" stroke-width="4"/></g>
      ${shell(272, 66, 34, 34, 'tom')}${shell(366, 66, 34, 34, 'tom')}${shell(470, 138, 46, 70, 'tom')}</g></svg>`;
  }
};
// ---------- zamonaviy: orkestr, guruh va zarbli cholgʻular ----------
// skripka shaklidagi korpus (alt, violonchel, kontrabas): kattalashtirilgan, chap tomonda — oyoqcha
const FIDDLE = 'M282 111C282 80 264 62 242 64C228 66 224 76 212 76C202 76 198 56 162 48C112 38 40 44 24 76C16 92 16 130 24 146C40 178 112 184 162 174C198 166 202 146 212 146C224 146 228 156 242 158C264 160 282 142 282 111Z';
function fiddle({ id, s, vb, open, cols, pin = 0 }) {
  const T = `translate(${282 * (1 - s)} ${111 * (1 - s)}) scale(${s})`, L = 282 - 266 * s;
  return fretted({
    id, nut: 500, bridge: 168, ys: [102, 108, 114, 120], open, frets: 0, neck: { x: 200, y: 98, h: 26 }, hitW: 8, vb,
    defs: wood(id + 'N', '#0d0d0d', '#2e2e2e') + bowl(id + 'B', ...cols),
    body: `${pin ? `<path d="M${L - pin} 111H${L + 6}" stroke="#9e9e9e" stroke-width="5" stroke-linecap="round"/>` : ''}<g transform="${T}"><path d="${FIDDLE}" fill="url(#${id}B)" stroke="#3a1404" stroke-width="2.5"/><path d="M176 82c-10 0-8 10-2 10M176 82c8-4 14 2 8 8M176 140c-10 0-8-10-2-10M176 140c8 4 14-2 8-8" stroke="#2b0f03" stroke-width="2.5" fill="none"/><path d="M60 98L104 104V118L60 124Z" fill="#1b1b1b"/></g>`,
    head: `<rect x="496" y="100" width="60" height="22" rx="5" fill="${cols[2]}"/><circle cx="570" cy="111" r="17" fill="${cols[2]}"/><circle cx="570" cy="111" r="8" fill="none" stroke="#2b0f03" stroke-width="2.5"/>${[510, 532].map(x => `<rect x="${x}" y="86" width="6" height="14" rx="3" fill="#1b1b1b"/><rect x="${x + 8}" y="122" width="6" height="14" rx="3" fill="#1b1b1b"/>`).join('')}`,
    extra: `<rect x="164" y="98" width="8" height="26" rx="2" fill="#f3e3c3" stroke="#3a1404"/><g class="bow"><path d="M90 ${40 - (s - 1) * 60}q220 -34 420 8" stroke="#3e2723" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M98 ${46 - (s - 1) * 60}q216 -28 404 6" stroke="#f5f0e1" stroke-width="2" fill="none"/></g>`
  });
}
/** Plastinkali cholgʻu (marimba, glokenshpil): 8 ta plastinka, pastida — rezonator quvurlar (marimba) */
function bars({ id, grad, frame, tubes = false, y0 = 116, w = 56, h0 = 170, dh = 10, vb = '0 0 640 232' }) {
  const b = Array.from({ length: 8 }, (_, i) => {
    const x = 56 + i * 68, h = h0 - i * dh, y = y0 - h / 2, m = degreeMidi(i, INST[id].base);
    return `${tubes ? `<rect x="${x + 16}" y="${y + h - 6}" width="24" height="${44 + (8 - i) * 6}" rx="4" fill="url(#${id}T)" pointer-events="none"/>` : ''}<rect class="xbar" data-midi="${m}" x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="url(#${id}G)" stroke="${frame}" stroke-width="2" style="cursor:pointer"/><circle cx="${x + w / 2}" cy="${y + 12}" r="3" fill="#455a64" pointer-events="none"/><circle cx="${x + w / 2}" cy="${y + h - 12}" r="3" fill="#455a64" pointer-events="none"/><circle cx="${x + w / 2}" cy="${y0}" r="7" fill="${degreeColor(i)}" pointer-events="none"/>`;
  }).join('');
  return `<svg class="inst" viewBox="${vb}" data-inst="${id}" role="img" aria-label="${INST[id].n}"><defs>${SH}${grad}</defs><g filter="url(#ish)">${b}</g><g class="mallets"><path d="M540 218l70-30M556 226l66-26" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/><circle cx="538" cy="219" r="8" fill="#5c6bc0"/><circle cx="554" cy="227" r="8" fill="#5c6bc0"/></g></svg>`;
}
const label = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="14" fill="#6d5a4b" pointer-events="none">${t}</text>`;
Object.assign(ART, {
  alt: () => fiddle({ id: 'alt', s: 1.07, vb: '-20 -4 660 228', open: [-12, -5, 2, 9], cols: ['#e08a4c', '#a8481a', '#5a1f06'] }),
  violonchel: () => fiddle({ id: 'violonchel', s: 1.22, vb: '-70 -14 710 248', open: [-12, -5, 2, 9], cols: ['#d98048', '#9a3f14', '#4e1a04'], pin: 26 }),
  kontrabas: () => fiddle({ id: 'kontrabas', s: 1.36, vb: '-112 -24 752 268', open: [4, 9, 14, 19], cols: ['#c97a44', '#86380f', '#3e1503'], pin: 30 }),
  basgitara: () => fretted({
    id: 'basgitara', nut: 610, bridge: 96, ys: [104, 111, 118, 125], open: [-8, -3, 2, 7], frets: 20, neck: { x: 272, y: 98, h: 33 }, fretStyle: 'metal', hitW: 7, marks: [3, 5, 7, 9, 12],
    defs: wood('basgitaraN', '#c98f4e', '#ecc48a') + '<radialGradient id="bgB" cx=".45" cy=".5" r=".6"><stop offset="0" stop-color="#ffd54f"/><stop offset=".55" stop-color="#e65100"/><stop offset="1" stop-color="#3e1200"/></radialGradient>',
    body: `<path d="M290 100C272 74 258 40 228 30C212 25 204 44 216 58C198 68 162 62 142 50C112 30 58 30 32 62C12 86 12 146 32 170C58 200 112 200 142 182C162 172 192 170 208 178C198 194 206 208 224 202C256 192 272 162 290 136Z" fill="url(#bgB)" stroke="#2b0d00" stroke-width="2.5"/><path d="M262 100L214 92C176 86 140 92 118 104C108 112 110 128 122 134C146 146 214 142 262 132Z" fill="#fafafa" opacity=".92"/><rect x="186" y="99" width="16" height="16" rx="4" fill="#212121"/><rect x="206" y="116" width="16" height="16" rx="4" fill="#212121"/><rect x="86" y="98" width="18" height="34" rx="3" fill="#cfd8dc" stroke="#78909c"/>${[[132, 156], [156, 162]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#e0e0e0" stroke="#9e9e9e"/>`).join('')}`,
    head: `<path d="M606 98h22q12 0 12 8v18q0 8-12 8h-22z" fill="#d9a45e"/>${[0, 1, 2, 3].map(k => `<circle cx="${614 + k * 7}" cy="90" r="4" fill="#cfd8dc" stroke="#78909c"/>`).join('')}`
  }),
  ukulele: () => fretted({
    id: 'ukulele', nut: 590, bridge: 175, ys: [104, 110, 116, 122], open: [7, 0, 4, 9], frets: 12, neck: { x: 300, y: 98, h: 30 }, fretStyle: 'metal', hitW: 7,
    defs: wood('ukuleleN', '#5d3412', '#8a5527') + bowl('ukB', '#ffe08a', '#e8a93a', '#9a5f12'),
    body: `<g transform="translate(85.2 23) scale(.8)"><path d="M276 115C276 72 244 52 214 60C190 66 178 48 146 36C104 20 28 32 20 115C28 198 104 210 146 194C178 182 190 164 214 170C244 178 276 158 276 115Z" fill="url(#ukB)" stroke="#7a4a10" stroke-width="3"/><circle cx="212" cy="115" r="24" fill="#3b2208"/><circle cx="212" cy="115" r="29" fill="none" stroke="#7a4a10" stroke-width="3"/></g><rect x="166" y="100" width="18" height="26" rx="3" fill="#5d3412"/>`,
    head: `<path d="M586 96h40q10 0 12 10v14q-2 10-12 10h-40z" fill="#5d3412"/>${[600, 620].map(x => `<circle cx="${x}" cy="90" r="5" fill="#f5f5f5" stroke="#9e9e9e"/><circle cx="${x}" cy="136" r="5" fill="#f5f5f5" stroke="#9e9e9e"/>`).join('')}`
  }),
  organ: () => {
    const pipes = Array.from({ length: 17 }, (_, k) => { const h = 50 + 40 * Math.cos(((k - 8) / 8) * Math.PI / 2), x = 36 + k * 34; return `<rect x="${x}" y="${108 - h}" width="22" height="${h}" rx="3" fill="url(#orP)" stroke="#78909c" stroke-width=".8"/><path d="M${x + 4} ${100 - Math.min(14, h * 0.15)}h14l-3 6h-8z" fill="#37474f"/>`; }).join('');
    return `<svg class="inst" viewBox="0 0 640 240" data-inst="organ" role="img" aria-label="Organ"><defs>${SH}${metal('orP', '#ffffff', '#cfd8dc', '#78909c')}${wood('orW', '#4e2a12', '#8d5a2b')}</defs>
    <g filter="url(#ish)"><rect x="14" y="4" width="612" height="232" rx="10" fill="url(#orW)"/><rect x="24" y="12" width="592" height="98" rx="6" fill="#2b1708"/>${pipes}<rect x="24" y="112" width="592" height="16" rx="3" fill="#1b1b1b"/>${Array.from({ length: 36 }, (_, k) => `<rect x="${30 + k * 16.3}" y="113" width="14" height="13" rx="1.5" fill="#fafaf0"/>`).join('')}
    ${[40, 600].map(x => [0, 1].map(r => `<circle cx="${x}" cy="${150 + r * 30}" r="8" fill="#fafaf0" stroke="#5d4037" stroke-width="3"/>`).join('')).join('')}</g>
    ${keyboard({ lo: 60, hi: 77, x: 60, y: 134, w: 520, h: 96 })}</svg>`;
  },
  pikkolo: () => `<svg class="inst" viewBox="0 0 640 200" data-inst="pikkolo" role="img" aria-label="Pikkolo"><defs>${SH}${metal('pcM')}</defs><g filter="url(#ish)"><rect x="110" y="91" width="420" height="20" rx="9" fill="url(#pcM)"/><rect x="250" y="89" width="9" height="24" rx="3" fill="#90a4ae"/><path d="M140 101h370" stroke="#78909c" stroke-width="1.2"/></g><ellipse cx="160" cy="101" rx="8" ry="5" fill="#263238"/>${label(160, 78, 'puflash')}
    ${[280, 318, 356, 398, 436, 474, 508].map((x, i) => hole(x, 101, i, 9, '#eceff1', `<circle cx="${x}" cy="101" r="6.5" fill="url(#pcM)" stroke="#78909c"/>`)).join('')}${label(320, 160, 'kichkina fleyta — ovozi juda baland')}</svg>`,
  goboy: () => `<svg class="inst" viewBox="0 0 640 200" data-inst="goboy" role="img" aria-label="Goboy"><defs>${SH}<linearGradient id="gbB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a42"/><stop offset=".4" stop-color="#241812"/><stop offset="1" stop-color="#080503"/></linearGradient>${metal('gbM')}</defs>
    <g filter="url(#ish)"><path d="M22 98L52 96V106L22 104Z" fill="#d7b98a"/><rect x="50" y="94" width="20" height="14" rx="3" fill="url(#gbM)"/><path d="M70 92L560 86V116L70 110Z" fill="url(#gbB)"/><path d="M556 86Q596 82 616 68V134Q596 120 556 116Z" fill="url(#gbB)"/><ellipse cx="616" cy="101" rx="5" ry="33" fill="#050302"/>${[200, 380, 556].map(x => `<rect x="${x - 4}" y="85" width="8" height="32" rx="2" fill="url(#gbM)"/>`).join('')}<path d="M110 97h420" stroke="#cfd8dc" stroke-width="1.5"/></g>
    ${[230, 268, 306, 420, 458, 496, 532].map((x, i) => hole(x, 101, i, 9, '#000', `<circle cx="${x}" cy="101" r="7" fill="none" stroke="#e0e0e0" stroke-width="2"/>`)).join('')}${label(40, 76, 'qamish')}</svg>`,
  fagot: () => `<svg class="inst" viewBox="0 0 640 210" data-inst="fagot" role="img" aria-label="Fagot"><defs>${SH}${wood('fgW', '#5a2d12', '#9a5a2e')}${metal('fgM')}</defs>
    <g filter="url(#ish)"><path d="M150 86C110 60 80 50 52 46" stroke="url(#fgM)" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 40l14 8-4 6-14-8z" fill="#d7b98a"/><rect x="146" y="76" width="430" height="30" rx="8" fill="url(#fgW)"/><path d="M576 76h20q22 0 22 24v18q0 24-22 24h-20z" fill="url(#fgW)"/><path d="M576 112H40V146H576Z" fill="url(#fgW)"/><path d="M40 106L18 98V160L40 152Z" fill="#6d3a18"/><ellipse cx="18" cy="129" rx="5" ry="31" fill="#2b1407"/>${[200, 360, 520].map(x => `<rect x="${x}" y="72" width="10" height="78" rx="3" fill="url(#fgM)"/>`).join('')}</g>
    ${[250, 290, 330, 400, 440, 480, 550].map((x, i) => hole(x, 91, i, 9, '#1b0f06', `<circle cx="${x}" cy="91" r="6.5" fill="none" stroke="#e0c08a" stroke-width="1.6"/>`)).join('')}${label(320, 192, 'quvur ikki marta buklangan')}</svg>`,
  garmonika: () => `<svg class="inst" viewBox="0 0 640 200" data-inst="garmonika" role="img" aria-label="Lab garmonikasi"><defs>${SH}${metal('gmM', '#ffffff', '#cfd8dc', '#607d8b')}</defs>
    <g filter="url(#ish)"><rect x="80" y="56" width="480" height="34" rx="10" fill="url(#gmM)" stroke="#607d8b"/><rect x="80" y="112" width="480" height="34" rx="10" fill="url(#gmM)" stroke="#607d8b"/><rect x="86" y="88" width="468" height="26" fill="#263238"/>${Array.from({ length: 6 }, (_, k) => `<path d="M${110 + k * 80} 66h50" stroke="#90a4ae" stroke-width="2"/>`).join('')}</g>
    ${Array.from({ length: 8 }, (_, i) => hole(130 + i * 54, 101, i, 9, '#0b1013', `<rect x="${121 + i * 54}" y="93" width="18" height="16" rx="3" fill="#0b1013"/>`)).join('')}${label(320, 176, 'teshiklarga puflang')}</svg>`,
  valtorna: () => `<svg class="inst" viewBox="0 0 640 220" data-inst="valtorna" role="img" aria-label="Valtorna"><defs>${SH}${brassG('vtM')}</defs>
    <g filter="url(#ish)" fill="none" stroke="#d4a72c" stroke-linecap="round"><path d="M28 64Q140 52 232 86" stroke-width="7"/><circle cx="300" cy="118" r="76" stroke-width="11"/><circle cx="300" cy="118" r="56" stroke-width="8"/><circle cx="300" cy="118" r="38" stroke-width="7"/><path d="M362 160Q450 200 520 150" stroke-width="14"/></g>
    <g fill="none" stroke="#fff3a8" stroke-width="2" opacity=".75"><circle cx="300" cy="118" r="78"/><circle cx="300" cy="118" r="58"/></g>
    <g filter="url(#ish)"><path d="M510 156L600 70Q630 120 600 210Z" fill="url(#vtM)"/><ellipse cx="600" cy="140" rx="16" ry="70" transform="rotate(-8 600 140)" fill="#8d6e1a"/><path d="M14 60h18v10H14z" fill="#b0bec5"/>${[272, 300, 328].map(x => `<circle cx="${x}" cy="118" r="13" fill="url(#vtM)" stroke="#8d6e1a" stroke-width="2"/>`).join('')}</g>
    ${[272, 300, 328].map((x, k) => `<path d="M${x} 104V44" stroke="#8d6e1a" stroke-width="4"/><circle cx="${x}" cy="34" r="12" fill="#fffaf0" stroke="${degreeColor(k * 2)}" stroke-width="4"/><circle data-deg="${k * 2}" cx="${x}" cy="38" r="17" fill="transparent" style="cursor:pointer"/>`).join('')}${label(470, 30, 'klapanlarni bosing')}</svg>`,
  trombon: () => {
    const pos = Array.from({ length: 7 }, (_, p) => { const x = 250 + p * 48, d = 6 - p; return `<circle cx="${x}" cy="176" r="15" fill="#fffaf0" stroke="${degreeColor(d)}" stroke-width="4"/><text x="${x}" y="181" text-anchor="middle" font-size="13" font-weight="700" fill="#5d4037" pointer-events="none">${p + 1}</text><circle data-deg="${d}" cx="${x}" cy="164" r="24" fill="transparent" style="cursor:pointer"/>`; }).join('');
    return `<svg class="inst" viewBox="0 0 640 210" data-inst="trombon" role="img" aria-label="Trombon"><defs>${SH}${brassG('tbM')}</defs>
    <g filter="url(#ish)" fill="none" stroke="#d4a72c" stroke-linecap="round"><path d="M40 96H560Q600 96 600 115T560 134H230" stroke-width="9"/><path d="M230 134Q200 134 200 112T230 56H330" stroke-width="10"/></g>
    <g fill="none" stroke="#fff3a8" stroke-width="2" opacity=".8"><path d="M44 93H560"/><path d="M232 53H330"/></g>
    <g filter="url(#ish)"><path d="M326 48L470 14V128L326 66Z" fill="url(#tbM)"/><ellipse cx="470" cy="71" rx="10" ry="57" fill="#8d6e1a"/><path d="M24 91h18v10H24z" fill="#b0bec5"/><rect x="420" y="88" width="10" height="54" rx="3" fill="#c9a227"/></g>
    <path d="M240 150H560" stroke="#bcaaa4" stroke-width="2" stroke-dasharray="4 5"/>${label(600, 182, 'kulisa')}${pos}</svg>`;
  },
  tuba: () => `<svg class="inst" viewBox="0 0 640 240" data-inst="tuba" role="img" aria-label="Tuba"><defs>${SH}${brassG('tuM')}</defs>
    <g filter="url(#ish)" fill="none" stroke="#d4a72c" stroke-linecap="round"><path d="M60 120Q150 110 220 140" stroke-width="8"/><path d="M220 140Q300 230 400 200Q470 180 440 110" stroke-width="22"/><path d="M220 140Q240 80 320 86H380" stroke-width="14"/></g>
    <g filter="url(#ish)"><path d="M440 120L380 20H560L470 120Z" fill="url(#tuM)"/><ellipse cx="470" cy="22" rx="92" ry="14" fill="#8d6e1a"/><ellipse cx="470" cy="22" rx="80" ry="9" fill="#5d4a10"/><path d="M40 115h22v10H40z" fill="#b0bec5"/>${[264, 296, 328, 360].map(x => `<rect x="${x - 11}" y="104" width="22" height="86" rx="8" fill="url(#tuM)" stroke="#8d6e1a"/>`).join('')}</g>
    ${[264, 296, 328, 360].map((x, k) => `<rect x="${x - 3}" y="76" width="6" height="30" fill="#c9a227"/><circle cx="${x}" cy="68" r="12" fill="#fffaf0" stroke="${degreeColor([0, 2, 4, 7][k])}" stroke-width="4"/><circle data-deg="${[0, 2, 4, 7][k]}" cx="${x}" cy="72" r="16" fill="transparent" style="cursor:pointer"/>`).join('')}${label(150, 200, 'klapanlarni bosing')}</svg>`,
  marimba: () => bars({ id: 'marimba', frame: '#3e1f0a', tubes: true, y0: 86, h0: 120, dh: 8, vb: '0 0 640 240',
    grad: `<linearGradient id="marimbaG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a3518"/><stop offset=".5" stop-color="#b5622f"/><stop offset="1" stop-color="#6d2c12"/></linearGradient>${metal('marimbaT', '#fff3a8', '#c9a227', '#6d5410')}` }),
  glokenshpil: () => bars({ id: 'glokenshpil', frame: '#546e7a', h0: 150, dh: 9,
    grad: `<linearGradient id="glokenshpilG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b0bec5"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#90a4ae"/></linearGradient>` }),
  qongiroqlar: () => {
    const t = Array.from({ length: 8 }, (_, i) => { const x = 92 + i * 62, h = 190 - i * 14, m = degreeMidi(i, INST.qongiroqlar.base); return `<path d="M${x + 12} 22V30" stroke="#8d6e63" stroke-width="2"/><rect class="xbar" data-midi="${m}" x="${x}" y="30" width="24" height="${h}" rx="6" fill="url(#qgM)" stroke="#8d6e1a" style="cursor:pointer"/><rect x="${x - 2}" y="30" width="28" height="10" rx="4" fill="#8d6e1a" pointer-events="none"/><circle cx="${x + 12}" cy="56" r="6" fill="${degreeColor(i)}" pointer-events="none"/>`; }).join('');
    return `<svg class="inst" viewBox="0 0 640 240" data-inst="qongiroqlar" role="img" aria-label="Orkestr qoʻngʻiroqlari"><defs>${SH}${brassG('qgM')}</defs><g filter="url(#ish)"><rect x="60" y="12" width="520" height="12" rx="5" fill="#5d4037"/><path d="M66 24V236M574 24V236" stroke="#5d4037" stroke-width="8"/>${t}</g><g class="mallets"><path d="M560 200l60-40" stroke="#5d4037" stroke-width="5" stroke-linecap="round"/><rect x="546" y="192" width="26" height="16" rx="6" fill="#8d6e63" transform="rotate(-34 559 200)"/></g></svg>`;
  },
  timpani: () => {
    const x = INST.timpani, k = [[90, 150, 76], [214, 150, 68], [330, 150, 62], [438, 150, 56], [538, 150, 50]];
    return `<svg class="inst" viewBox="0 0 640 240" data-inst="timpani" role="img" aria-label="Litavra"><defs>${SH}${bowl('tmC', '#ffcc80', '#c66a28', '#6d2c0a')}<radialGradient id="tmS" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6dccb"/></radialGradient></defs>
    <g filter="url(#ish)">${k.map(([cx, cy, r], i) => `<g data-k="${i}" style="cursor:pointer"><path d="M${cx - r} ${cy - 36}Q${cx - r} ${cy + r * 0.9} ${cx} ${cy + r * 0.9}Q${cx + r} ${cy + r * 0.9} ${cx + r} ${cy - 36}Z" fill="url(#tmC)"/><path d="M${cx - 8} ${cy + r * 0.85}v${46 - r * 0.5}h16v${-(46 - r * 0.5)}" fill="#455a64"/><ellipse cx="${cx}" cy="${cy - 36}" rx="${r}" ry="${r * 0.28}" fill="url(#tmS)" stroke="#8d6e63" stroke-width="3"/><text x="${cx}" y="${cy - 31}" text-anchor="middle" font-size="13" font-weight="700" fill="#5d4037" pointer-events="none">${x.keyNames[i]}</text></g>`).join('')}</g></svg>`;
  },
  uchburchak: () => `<svg class="inst" viewBox="0 0 640 220" data-inst="uchburchak" role="img" aria-label="Uchburchak"><defs>${SH}${metal('ucM', '#ffffff', '#b0bec5', '#546e7a')}</defs>
    <path d="M320 8V40" stroke="#8d6e63" stroke-width="2"/><g data-hit="jim" style="cursor:pointer"><circle cx="320" cy="34" r="16" fill="#ffe0b2" stroke="#8d6e63" stroke-width="2"/><circle cx="320" cy="34" r="26" fill="transparent"/></g>
    <g data-hit="ding" style="cursor:pointer" filter="url(#ish)"><path d="M304 58L200 196H440L338 58" fill="none" stroke="url(#ucM)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M304 58L200 196H440L338 58" fill="none" stroke="transparent" stroke-width="30"/></g>
    <g data-hit="trel" style="cursor:pointer"><path d="M320 96L262 172H378Z" fill="#eceff1" opacity=".6"/>${label(320, 160, 'trel')}</g>
    <path d="M500 60l-56 110" stroke="url(#ucM)" stroke-width="5" stroke-linecap="round"/>${label(150, 40, 'ushlash — «jim»')}</svg>`,
  tamburin: () => {
    const J = Array.from({ length: 5 }, (_, k) => { const a = -Math.PI / 2 + (k / 5) * Math.PI * 2 + 0.3, x = 320 + 98 * Math.cos(a), y = 116 + 98 * Math.sin(a); return `<rect x="${(x - 16).toFixed(1)}" y="${(y - 9).toFixed(1)}" width="32" height="18" rx="4" fill="#3e2a14" transform="rotate(${(a * 180 / Math.PI + 90).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>${[-7, 7].map(d => `<circle cx="${(x + d * Math.cos(a + Math.PI / 2)).toFixed(1)}" cy="${(y + d * Math.sin(a + Math.PI / 2)).toFixed(1)}" r="8" fill="url(#tbJ)" stroke="#78909c"/>`).join('')}`; }).join('');
    return `<svg class="inst" viewBox="0 0 640 232" data-inst="tamburin" role="img" aria-label="Tamburin"><defs>${SH}${metal('tbJ', '#ffffff', '#cfd8dc', '#78909c')}<radialGradient id="tbS" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e8d5b0"/></radialGradient></defs>
    <g filter="url(#ish)"><g data-hit="shiq" style="cursor:pointer"><circle cx="320" cy="116" r="110" fill="#b0793a"/>${J}</g><g data-hit="chak" style="cursor:pointer"><circle cx="320" cy="116" r="80" fill="url(#tbS)" stroke="#8d5a2b" stroke-width="3"/></g></g>${label(320, 121, 'Chak')}</svg>`;
  },
  konga: () => {
    const d = (cx, w, top, k, n) => `<g data-hit="${k}" style="cursor:pointer"><path d="M${cx - w * 0.42} 226L${cx - w * 0.5} ${top + 60}Q${cx - w * 0.55} ${top + 20} ${cx - w * 0.44} ${top}H${cx + w * 0.44}Q${cx + w * 0.55} ${top + 20} ${cx + w * 0.5} ${top + 60}L${cx + w * 0.42} 226Z" fill="url(#kgW)"/>${[-0.3, 0, 0.3].map(f => `<path d="M${cx + f * w} ${top + 4}V226" stroke="#00000030" stroke-width="2"/>`).join('')}<path d="M${cx - w * 0.5} ${top + 60}H${cx + w * 0.5}" stroke="#cfd8dc" stroke-width="4"/><ellipse cx="${cx}" cy="${top}" rx="${w * 0.46}" ry="${w * 0.14}" fill="#f3e6cc" stroke="#9e9e9e" stroke-width="4"/><text x="${cx}" y="${top + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#5d4037" pointer-events="none">${n}</text></g>`;
    return `<svg class="inst" viewBox="0 0 640 240" data-inst="konga" role="img" aria-label="Konga"><defs>${SH}${wood('kgW', '#5e1f0a', '#a0461e')}</defs><g filter="url(#ish)">${d(170, 150, 60, 'past', 'Past')}${d(330, 130, 40, 'orta', 'Oʻrta')}${d(476, 112, 26, 'baland', 'Baland')}</g></svg>`;
  },
  marakas: () => {
    const m = (cx, rot, k, n) => `<g data-hit="${k}" style="cursor:pointer" transform="rotate(${rot} ${cx} 120)"><rect x="${cx - 9}" y="140" width="18" height="86" rx="7" fill="#8d5a2b"/><ellipse cx="${cx}" cy="96" rx="62" ry="70" fill="url(#mkB)"/>${[0, 1, 2].map(i => `<path d="M${cx - 50 + i * 12} ${70 + i * 8}q50 -24 100 0" stroke="#fff3" stroke-width="5" fill="none"/>`).join('')}<path d="M${cx - 54} 108q54 30 108 0" stroke="#7a3518" stroke-width="5" fill="none"/></g>${label(cx, 236, n)}`;
    return `<svg class="inst" viewBox="0 0 640 248" data-inst="marakas" role="img" aria-label="Marakas"><defs>${SH}<radialGradient id="mkB" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffe082"/><stop offset=".6" stop-color="#ef8a2a"/><stop offset="1" stop-color="#9a3f0a"/></radialGradient></defs><g filter="url(#ish)">${m(220, -14, 'shiq', 'Shiq')}${m(420, 14, 'chiq', 'Chiq')}</g></svg>`;
  },
  kastanyet: () => {
    const c = (cx, k, n) => `<g data-hit="${k}" style="cursor:pointer"><ellipse cx="${cx}" cy="128" rx="92" ry="82" fill="url(#ksB)"/><ellipse cx="${cx}" cy="128" rx="70" ry="60" fill="none" stroke="#ffffff22" stroke-width="6"/><ellipse cx="${cx - 18}" cy="100" rx="22" ry="12" fill="#ffffff2a"/></g>${label(cx, 232, n)}`;
    return `<svg class="inst" viewBox="0 0 640 240" data-inst="kastanyet" role="img" aria-label="Kastanyet"><defs>${SH}<radialGradient id="ksB" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#8d5a3b"/><stop offset=".6" stop-color="#4e2a17"/><stop offset="1" stop-color="#22110a"/></radialGradient></defs><path d="M210 48Q320 0 430 48" stroke="#c62828" stroke-width="5" fill="none"/><g filter="url(#ish)">${c(210, 'chak', 'Chak')}${c(430, 'chik', 'Chik')}</g></svg>`;
  },
  gong: () => `<svg class="inst" viewBox="0 0 640 240" data-inst="gong" role="img" aria-label="Gong"><defs>${SH}<radialGradient id="gnB" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#c9952a"/><stop offset="1" stop-color="#6d4a0e"/></radialGradient></defs>
    <g filter="url(#ish)"><path d="M150 236V20H490V236" fill="none" stroke="#5d2a0c" stroke-width="16" stroke-linejoin="round"/><path d="M134 236h48M458 236h48" stroke="#3e1a06" stroke-width="10"/></g><path d="M250 28L270 36M390 28L370 36" stroke="#8d6e63" stroke-width="3"/>
    <g filter="url(#ish)"><g data-hit="yengil" style="cursor:pointer"><circle cx="320" cy="128" r="96" fill="url(#gnB)" stroke="#6d4a0e" stroke-width="4"/>${[78, 60].map(r => `<circle cx="320" cy="128" r="${r}" fill="none" stroke="#6d4a0e55" stroke-width="2"/>`).join('')}</g><g data-hit="gong" style="cursor:pointer"><circle cx="320" cy="128" r="34" fill="url(#gnB)" stroke="#6d4a0e" stroke-width="3"/><circle cx="320" cy="128" r="44" fill="transparent"/></g></g>
    <g class="mallets"><path d="M560 210l50-70" stroke="#5d4037" stroke-width="6" stroke-linecap="round"/><circle cx="556" cy="214" r="14" fill="#c62828"/></g></svg>`
});
/** Cholgʻu chizmasi (SVG matni) */
export const instArt = id => (ART[id] ? ART[id]() : '');
