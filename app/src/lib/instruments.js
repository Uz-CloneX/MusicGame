// Oʻzbek milliy cholgʻulari: maʼlumot va chizmalar (SVG). DOM'ga bogʻliq emas.
// Chizmadagi faol qismlar:
//   data-str="i"   — tor (pardali cholgʻuda: dastaning qayeri bosilsa, oʻsha parda chalinadi; <svg data-nut data-bridge data-open>)
//   data-midi="m"  — chang tori (har tor — bitta nota)
//   data-deg="i"   — puflama cholgʻu teshigi (Do-majordagi pogʻona)
//   data-k="i"     — karnay tovushi
//   data-drum      — doira (markaz — bum, chekka — tak, halqachalar — shiq)
//   data-hit="k"   — nogʻora zarbi
import { degreeMidi, degreeColor } from './instsound.js';

export const FAMILIES = [
  ['chertma', 'Torli-chertma cholgʻular', 'Torlarini barmoq yoki mediator bilan chertib chalinadi'],
  ['kamonli', 'Torli-kamonli cholgʻu', 'Kamon bilan chalinadi'],
  ['urma', 'Torli-urma cholgʻu', 'Torlarga choʻpchalar bilan urib chalinadi'],
  ['puflama', 'Puflama cholgʻular', 'Puflab chalinadi'],
  ['zarbli', 'Zarbli cholgʻular', 'Urib chalinadi']
];

// base — «Do» notasining MIDI raqami (cholgʻu registri)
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
  { id: 'surnay', n: 'Surnay', fam: 'puflama', base: 72, color: '#8d5524',
    fact: 'Surnayning ovozi baland va jarangdor. Uni ochiq havoda — bayram va sayillarda, karnay va nogʻora bilan birga chalishadi.' },
  { id: 'karnay', n: 'Karnay', fam: 'puflama', base: 46, color: '#d4a017', keys: [46, 53, 58], keyNames: ['Past', 'Oʻrta', 'Baland'],
    fact: 'Karnay — juda uzun mis cholgʻu, uzunligi ikki metrdan ham oshadi! Uning ovozi uzoqdan eshitiladi va toʻy-bayramlarni xabar qiladi.' },
  { id: 'doira', n: 'Doira', fam: 'zarbli', color: '#c0392b', hits: [['bum', 'Bum', 'oʻrtasiga uring'], ['tak', 'Tak', 'chetiga uring'], ['shiq', 'Shiq', 'halqachalarni silkiting']],
    fact: 'Doira — zarbli cholgʻu. Uning ichki tomoniga metall halqachalar osilgan, ular shiqillab jaranglaydi. Oʻrtasiga ursangiz — «bum», chetiga ursangiz — «tak».' },
  { id: 'nogora', n: 'Nogʻora', fam: 'zarbli', color: '#a1887f', hits: [['dum', 'Dum', 'kattasiga uring'], ['tak', 'Tak', 'kichigiga uring']],
    fact: 'Nogʻora — sopol kosaga teri tortib yasalgan baraban. Ular juft boʻladi: kattasi past, kichigi baland ovoz beradi.' }
];
export const INST = Object.fromEntries(INSTRUMENTS.map(x => [x.id, x]));
export const isMelodic = id => !INST[id]?.hits;
/** Cholgʻuning klavish notalari (MIDI): oddiy cholgʻuda Do…Do² (8 ta), karnayda 3 ta */
export const instKeys = id => (INST[id].keys ? INST[id].keys : Array.from({ length: 8 }, (_, i) => degreeMidi(i, INST[id].base)));

// ---------- chizmalar ----------
const wood = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>`;
const bowl = (id, a, b, c) => `<radialGradient id="${id}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const SH = '<filter id="ish" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-opacity=".28"/></filter>';

/** Pardali cholgʻu: dasta, pardalar, torlar (ochiq torlar — base dan oraliqlar) */
function fretted({ id, nut, bridge, ys, open, frets = 12, neck, head, body, extra = '', fretStyle = 'tie', defs = '' }) {
  const L = nut - bridge, fx = n => nut - L * (1 - 2 ** (-n / 12));
  const fr = Array.from({ length: frets }, (_, k) => fx(k + 1)).filter(x => x > neck.x)
    .map(x => (fretStyle === 'bar' ? `<rect x="${x - 2}" y="${neck.y - 1}" width="4" height="${neck.h + 2}" rx="1" fill="#e8d3a8" stroke="#6d4c2a" stroke-width=".8"/>` : `<path d="M${x} ${neck.y - 1}v${neck.h + 2}" stroke="#2b1a0e" stroke-width="2.2"/><path d="M${x + 1.4} ${neck.y}v${neck.h}" stroke="#d9b98a" stroke-width=".7" opacity=".7"/>`)).join('');
  const strs = ys.map((y, i) => `<line class="str" x1="${bridge}" y1="${y}" x2="${nut + 4}" y2="${y}" stroke="#f4f0e6" stroke-width="${1.1 + (ys.length - i) * 0.25}"/><line data-str="${i}" x1="${bridge}" y1="${y}" x2="${nut}" y2="${y}" stroke="transparent" stroke-width="${Math.max(26, 52 / ys.length)}" style="cursor:pointer"/>`).join('');
  return `<svg class="inst" viewBox="0 0 640 220" data-inst="${id}" data-nut="${nut}" data-bridge="${bridge}" data-neck="${neck.x}" data-open="${open.join(',')}" role="img" aria-label="${INST[id].n}"><defs>${SH}${defs}</defs><g filter="url(#ish)">${body}<rect x="${neck.x}" y="${neck.y}" width="${nut - neck.x}" height="${neck.h}" rx="4" fill="url(#${id}N)"/>${head}</g>${fr}<rect x="${nut - 3}" y="${neck.y - 2}" width="6" height="${neck.h + 4}" rx="2" fill="#f1e4c8"/>${extra}${strs}</svg>`;
}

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
  }
};
/** Cholgʻu chizmasi (SVG matni) */
export const instArt = id => (ART[id] ? ART[id]() : '');
