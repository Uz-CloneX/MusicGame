// InstrumentRig: cholgʻu → qahramon uni qanday ushlaydi va chaladi.
// Koordinatalar: qahramon yelkalari oʻrtasi (0,0) ga nisbatan, asl rasm pikselida; ogʻiz ≈ (-5,-49), qoʻl uzunligi ≈ 115.
// Cholgʻu nuqtalari [u, v] — chizmaning oʻz koordinatasida (viewBox, odatda 640 birlik).
//   pose: strum | bowV | bowS | flute | pipe | horn | keys | mallet | drum | frame | pair | squeeze | hang | dj
//   w — ekrandagi kengligi, x/y — markazi, rot — burilishi (daraja); at — shu nuqta ogʻizda turadi; crop — chizmaning qismi
//   h0/h1 — chap/oʻng qoʻl nuqtasi; lane [u1,u2,v] — nota balandligiga qarab qoʻl yuradigan yoʻl; hits — zarb nuqtalari
import { INST, instArt } from '../instruments.js';

const MOUTH = [-5, -47];
const strum = o => ({ pose: 'strum', w: 300, x: 14, y: 84, rot: -15, h0: [150, 110], lane: [330, 520, 108], fx: 'wave', ...o });
const bowV = o => ({ pose: 'bowV', w: 270, x: 36, y: 66, rot: -84, h0: [215, 110], lane: [400, 540, 108], fx: 'wave', ...o });
const bowS = o => ({ pose: 'bowS', w: 200, x: 66, y: 6, rot: 14, h0: [300, 108], h1: [450, 112], fx: 'wave', ...o });
const flute = o => ({ pose: 'flute', w: 210, at: [140, 101], mouth: MOUTH, rot: 5, h0: [330, 104], h1: [470, 104], fx: 'note', ...o });
const pipe = o => ({ pose: 'pipe', w: 200, at: [45, 100], mouth: MOUTH, rot: 66, h0: [250, 104], h1: [390, 104], fx: 'note', ...o });
const horn = o => ({ pose: 'horn', w: 200, at: [25, 105], mouth: MOUTH, rot: 10, h0: [240, 115], h1: [340, 125], fx: 'ring', ...o });
const keys = o => ({ pose: 'keys', w: 270, x: 0, y: 112, rot: 0, lane: [70, 570, 172], fx: 'note', ...o });
const mallet = o => ({ pose: 'mallet', w: 262, x: 0, y: 118, rot: 0, lane: [90, 550, 100], stick: 46, fx: 'spark', ...o });
const drum = o => ({ pose: 'drum', w: 250, x: 0, y: 116, rot: 0, stick: 0, fx: 'ring', ...o });

export const RIGS = {
  dutor: strum({ w: 324, h0: [125, 110], lane: [300, 540, 108] }), rubob: strum({ h0: [130, 110] }), tanbur: strum({ w: 330, h0: [110, 110], lane: [280, 560, 108] }),
  gitara: strum({ h0: [205, 112] }), elektrogitara: strum({ h0: [205, 112] }), basgitara: strum({ w: 324, h0: [205, 112] }), ukulele: strum({ w: 262, h0: [235, 112] }),
  arfa: strum({ pose: 'strum', w: 290, x: 30, y: 60, rot: -62, h0: [230, 120], lane: [300, 460, 105] }),
  gijjak: bowV({}), sato: bowV({ w: 290, h0: [190, 110] }), violonchel: bowV({ w: 330, x: 34, y: 78, h0: [255, 110] }), kontrabas: bowV({ w: 370, x: 36, y: 74, h0: [265, 110] }),
  skripka: bowS({}), alt: bowS({ w: 216 }),
  nay: flute({}), fleyta: flute({ at: [95, 101] }), pikkolo: flute({ w: 200, at: [170, 101], h0: [300, 104], h1: [430, 104] }),
  surnay: pipe({}), qoshnay: pipe({}), klarnet: pipe({ w: 186 }), goboy: pipe({ w: 180 }), saksofon: pipe({ w: 172, rot: 52, at: [20, 78], h1: [360, 118] }), fagot: pipe({ w: 178, at: [60, 28], rot: 62 }),
  garmonika: { pose: 'squeeze', w: 128, at: [320, 100], mouth: MOUTH, rot: 0, h0: [70, 110], h1: [570, 110], fx: 'note' },
  changovuz: { pose: 'flute', w: 124, at: [180, 104], mouth: [-7, -46], rot: 0, h0: [170, 150], h1: [600, 90], fx: 'wave' },
  karnay: horn({ w: 300, rot: -24, at: [22, 100], h0: [150, 100], h1: [270, 100] }), truba: horn({ h0: [250, 130], h1: [400, 130] }), trombon: horn({ w: 220, rot: 8, h0: [200, 120], h1: [420, 125], slide: 1 }),
  valtorna: horn({ w: 190, rot: 16, at: [25, 100], h0: [230, 120], h1: [380, 140] }), tuba: horn({ w: 215, rot: 16, at: [25, 155], h0: [210, 150], h1: [330, 170] }),
  fortepiano: keys({}), sintezator: keys({}), organ: keys({ w: 276 }), akkordeon: { pose: 'squeeze', w: 214, x: 0, y: 78, rot: 0, h0: [70, 120], h1: [575, 120], bellows: 1, fx: 'note' },
  chang: mallet({}), ksilofon: mallet({}), marimba: mallet({}), glokenshpil: mallet({}), qongiroqlar: mallet({ y: 92, w: 240, lane: [90, 540, 70], fx: 'ring' }), timpani: mallet({ y: 124, w: 280, lane: [80, 580, 95], fx: 'ring' }),
  nogora: drum({ stick: 44, crop: [140, 0, 380, 230], w: 210, hits: { dum: [260, 85], tak: [440, 95] } }), baraban: drum({ w: 300, y: 104, stick: 44, hits: { kick: [320, 100], snare: [170, 90], hat: [60, 45], tom: [470, 85], crash: [555, 25] } }),
  konga: drum({ w: 246, hits: { past: [170, 40], orta: [330, 28], baland: [476, 18], tap: [170, 40] } }),
  doira: { pose: 'frame', w: 118, x: -6, y: 50, rot: -6, crop: [200, 5, 240, 220], h0: [215, 175], hits: { bum: [320, 115], tak: [395, 80], shiq: [410, 130] }, fx: 'ring' },
  tamburin: { pose: 'frame', w: 112, x: -6, y: 50, rot: 6, crop: [200, 5, 240, 220], h0: [215, 175], hits: { chak: [320, 110], shiq: [410, 100], trel: [400, 140] }, fx: 'ring' },
  marakas: { pose: 'pair', crops: [[150, 0, 140, 248], [350, 0, 140, 248]], w: 62, grip: [[238, 215], [402, 215]], fx: 'spark' },
  kastanyet: { pose: 'pair', crops: [[110, 60, 210, 170], [330, 60, 210, 170]], w: 84, grip: [[215, 225], [430, 225]], fx: 'spark' },
  qayroq: { pose: 'pair', crops: [[95, 70, 190, 110], [355, 70, 190, 110]], w: 92, grip: [[190, 176], [450, 176]], fx: 'spark' },
  uchburchak: { pose: 'hang', w: 170, x: -8, y: 52, rot: 0, crop: [130, 30, 380, 210], h0: [250, 45], stick: 36, hits: { ding: [330, 195], jim: [400, 150], trel: [300, 150] }, fx: 'ring' },
  gong: { pose: 'hang', w: 200, x: 34, y: 74, rot: 0, crop: [120, 0, 390, 240], h0: [150, 30], stick: 44, big: 1, hits: { gong: [320, 125], yengil: [400, 150] }, fx: 'ring' },
  djpult: { pose: 'dj', w: 276, y: 106, h: [[0.22, 0.6], [0.78, 0.6]] }, vinil: { pose: 'dj', w: 214, y: 100, h: [[0.35, 0.45], [0.82, 0.55]] }, mikser: { pose: 'dj', w: 190, y: 98, h: [[0.3, 0.55], [0.7, 0.7]] },
  sempler: { pose: 'dj', w: 190, y: 98, h: [[0.35, 0.6], [0.65, 0.6]] }, drummashina: { pose: 'dj', w: 214, y: 100, h: [[0.3, 0.75], [0.7, 0.75]] }, launchpad: { pose: 'dj', w: 180, y: 96, h: [[0.35, 0.5], [0.65, 0.5]] }
};
/** Profili yozilmagan yangi cholgʻu ham sinmaydi: oilasiga qarab tanlanadi */
const FAM = { chertma: strum, kamonli: bowV, urma: mallet, puflama: pipe, klavishli: keys, zarbli: drum, tilchali: flute };
export const rigOf = id => RIGS[id] || (INST[id] ? (FAM[INST[id].fam] || drum)({ hits: {} }) : null);

const cache = {};
/** Cholgʻu rasmi: chizma mustaqil <img> ga aylantiriladi (yozuvlar, soya va kamonsiz) — animatsiyada qayta chizilmaydi, faqat suriladi */
export function artOf(id, crop = null) {
  const key = id + (crop || ''); if (cache[key]) return cache[key];
  const P = RIGS[id];
  if (P?.pose === 'dj') { const B = import.meta.env?.BASE_URL || '/'; return (cache[key] = { src: `${B}img/inst/${id}.jpg`, vb: null, photo: true }); }
  let s = instArt(id); if (!s) return null;
  const vb = crop || /viewBox="([^"]+)"/.exec(s)[1].split(/\s+/).map(Number);
  s = s.replace(/<text[\s\S]*?<\/text>/g, '').replace(/<g class="(?:bow|mallets)">[\s\S]*?<\/g>/g, '').replace(/ filter="url\(#ish\)"/g, '')
    .replace(/viewBox="[^"]+"/, `viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg" width="${vb[2]}" height="${vb[3]}"`);
  return (cache[key] = { src: 'data:image/svg+xml,' + encodeURIComponent(s), vb });
}
/** Nota balandligi → 0..1 (qoʻl cholgʻu boʻylab yuradi) */
export function pitchPos(id, m) { const b = INST[id]?.base ?? 60; return Math.min(1, Math.max(0, (m - b + 2) / 18)); }
