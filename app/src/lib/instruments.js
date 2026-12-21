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
    fact: 'Baraban qurilmasida bir nechta baraban va tarelka bor. Barabanchi ularni ikki qoʻli va ikki oyogʻi bilan bir vaqtda chaladi!' }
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
/** Cholgʻu chizmasi (SVG matni) */
export const instArt = id => (ART[id] ? ART[id]() : '');
