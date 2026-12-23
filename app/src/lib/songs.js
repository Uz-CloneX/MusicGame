// «Chalishni oʻrganamiz» kuylar kutubxonasi: har bir cholgʻu uchun 30 ta kuy (zarbli cholgʻular uchun — 30 ta ritm),
// milliy kuy chalinadigan cholgʻularda yana 6 ta oʻz uslubidagi kuy (jami 36).
// Kuylar: mualliflik huquqi muddati tugagan (ommaviy mulk) mumtoz asarlar, xalq va bolalar qoʻshiqlari hamda
// shu ilova uchun yozilgan oʻzbekona va zamonaviy kuylar. Har bir cholgʻu oʻz davri/uslubiga mos kuylarni oladi
// va kuy cholgʻuning haqiqiy diapazoniga koʻchiriladi (ranges.js).
//
// Yozuv: «c d e f g a b» — 4-oktava (Do4 = 60); «#» / «b» — diyez / bemol (bb — Si-bemol); «+» / «-» — oktava yuqori / past;
// davomiylik choraklarda: yoʻq — 1, «2» «3» «4» — 2/3/4 chorak, «/» — yarmi, «//» — chorak, «.» — 1,5 barobar; «r» — pauza.
// Ritm: «B» — kuchli zarb (bum), «t» — yengil zarb (tak), «s» — uchinchi zarb (shiq/xet), davomiylik — xuddi shunday.
import { INST, isMelodic } from './instruments.js';
import { RANGES, rangeOf, isBlack } from './ranges.js';

const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const durOf = (n, sl, dot) => (n ? +n : 1) / 2 ** sl.length * (dot ? 1.5 : 1);
/** «c d e2 r/ g+.» → [[midi|null, chorak], …] */
export function parseMel(s) {
  return s.trim().split(/\s+/).filter(t => t !== '|').map(t => {
    const m = /^(r|[a-g])(#|b)?([+-]*)(\d*)(\/*)(\.?)$/.exec(t);
    if (!m) throw new Error('nota yozuvi xato: ' + t);
    const d = durOf(m[4], m[5], m[6]);
    if (m[1] === 'r') return [null, d];
    const oct = [...m[3]].reduce((a, c) => a + (c === '+' ? 12 : -12), 0);
    return [60 + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + oct, d];
  });
}
/** «B t/ t/ s2 r» → [[zarb (0|1|2)|null, chorak], …] */
export function parseRhy(s) {
  return s.trim().split(/\s+/).filter(t => t !== '|').map(t => {
    const m = /^(r|[Bts])(\d*)(\/*)(\.?)$/.exec(t);
    if (!m) throw new Error('ritm yozuvi xato: ' + t);
    return [m[1] === 'r' ? null : 'Bts'.indexOf(m[1]), durOf(m[2], m[3], m[4])];
  });
}

// janrlar: bolalar, xalq (jahon xalq kuylari), barokko, klassik, romantik, marsh, jazz, bas (bas yoʻllari), zamon (zamonaviy), uzbek
export const GENRES = { bolalar: 'Bolalar qoʻshigʻi', xalq: 'Xalq kuyi', barokko: 'Barokko (XVII–XVIII asr)', klassik: 'Mumtoz musiqa (XVIII asr)', romantik: 'Romantik davr (XIX asr)', marsh: 'Marsh', jazz: 'Jaz va regtaym', bas: 'Bas yoʻli', zamon: 'Zamonaviy uslub', uzbek: 'Oʻzbekona kuy',
  torli: 'Torli cholgʻular uslubi', nafas: 'Puflama cholgʻular uslubi', kamon: 'Kamonli cholgʻular uslubi' };
const ORIG = 'ushbu ilova uchun yozilgan';
// [id, nomi, kelib chiqishi, janrlar, daraja (1–3), temp, yozuv, oʻlchov (3 — vals)]
const MEL = [
  // ---- bolalar va xalq qoʻshiqlari (ommaviy mulk) ----
  ['yulduzcha', 'Yulduzcha', 'Fransuz xalq kuyi («Twinkle, twinkle, little star»)', 'bolalar xalq', 1, 100, 'c c g g a a g2 f f e e d d c2 g g f f e e d2 g g f f e e d2 c c g g a a g2 f f e e d d c2'],
  ['qozichoq', 'Qoʻzichoq', 'Amerika xalq qoʻshigʻi («Mary had a little lamb»)', 'bolalar xalq', 1, 112, 'e d c d e e e2 d d d2 e g g2 e d c d e e e e d d e d c4'],
  ['aka', 'Uxlayapsanmi, aka?', 'Fransuz xalq qoʻshigʻi («Frère Jacques»)', 'bolalar xalq', 1, 108, 'c d e c c d e c e f g2 e f g2 g/ a/ g/ f/ e c g/ a/ g/ f/ e c c g- c2 c g- c2'],
  ['shodlik', 'Shodlik qoʻshigʻi', 'L. van Betxoven, 9-simfoniyadan (1824)', 'klassik bolalar', 1, 108, 'e e f g g f e d c c d e e. d/ d2 e e f g g f e d c c d e d. c/ c2'],
  ['kulcha', 'Issiq kulchalar', 'Ingliz xalq qoʻshigʻi («Hot cross buns»)', 'bolalar', 1, 100, 'e d c2 e d c2 c/ c/ c/ c/ d/ d/ d/ d/ e d c2'],
  ['ordak', 'Oʻrdakchalar', 'Nemis xalq qoʻshigʻi («Alle meine Entchen»)', 'bolalar xalq', 1, 112, 'c d e f g2 g2 a a a a g4 a a a a g4 f f f f e2 e2 d d d d c4'],
  ['qayiqcha', 'Yengil qayiqcha', 'Nemis xalq qoʻshigʻi («Hänschen klein»)', 'bolalar xalq', 1, 112, 'g e e2 f d d2 c d e f g g g2 g e e2 f d d2 c e g g c4 d d d d d e f2 e e e e e f g2 g e e2 f d d2 c e g g c4'],
  ['oynuri', 'Oy nurida', 'Fransuz xalq qoʻshigʻi («Au clair de la lune»)', 'bolalar xalq', 1, 100, 'c c c d e2 d2 c e d d c4 c c c d e2 d2 c e d d c4 d d d d a-2 a-2 d c b- a- g-4 c c c d e2 d2 c e d d c4'],
  ['yomgir', 'Yomgʻir, yomgʻir', 'Ingliz bolalar qoʻshigʻi («Rain, rain, go away»)', 'bolalar', 1, 100, 'g e2 r g g e2 r g g e e a g g e2 g e2 r g g e2 r g g e e a g e c2'],
  ['koprik', 'Koʻprik', 'Ingliz xalq qoʻshigʻi («London Bridge»)', 'bolalar xalq', 1, 108, 'g. a/ g f e f g2 d e f2 e f g2 g. a/ g f e f g2 d2 g2 e c3'],
  ['eshkak', 'Eshkak esh', 'Ingliz xalq qoʻshigʻi («Row, row, row your boat»)', 'bolalar xalq', 1, 92, 'c. c. c d/ e. e d/ e f/ g3 c+/ c+/ c+/ g/ g/ g/ e/ e/ e/ c/ c/ c/ g f/ e d/ c3'],
  ['fermer', 'Fermer bobo', 'Amerika xalq qoʻshigʻi («Old MacDonald»)', 'bolalar xalq', 1, 116, 'g g g d e e d2 b b a a g3 d g g g d e e d2 b b a a g3 d/ d/ g g g d/ d/ g g g2 g/ g/ g g/ g/ g g/ g/ g g g g g g d e e d2 b b a a g4'],
  ['qongiroqcha', 'Qoʻngʻiroqchalar', 'Dj. Pyerpont (1857), «Jingle Bells»', 'bolalar xalq', 2, 120, 'e e e2 e e e2 e g c. d/ e4 f f f. f/ f e e e/ e/ e d d e d2 g2 e e e2 e e e2 e g c. d/ e4 f f f. f/ f e e e/ e/ g g f d c4'],
  ['tugilgan', 'Tugʻilgan kun', 'Xill opa-singillari (1893), «Happy birthday»', 'bolalar', 2, 96, 'g-/. g-// a- g- c b-2 g-/. g-// a- g- d c2 g-/. g-// g e c b- a-2 f/. f// e c d c2', 3],
  ['bobojon', 'Bobojon', 'Ingliz xalq qoʻshigʻi («This old man»)', 'bolalar xalq', 1, 112, 'g e g2 g e g2 a g f e d e f2 e f g c c c/ c/ c d e f g2 g d d f e d c4'],
  ['yanki', 'Yanki-Dudl', 'Amerika xalq qoʻshigʻi («Yankee Doodle»)', 'bolalar xalq marsh', 1, 120, 'c c d e c e d g- c c d e c2 b-2 c c d e f e d c b- g- a- b- c2 c2'],
  ['susanna', 'Oh, Suzanna', 'S. Foster (1848)', 'xalq bolalar', 2, 116, 'c/ d/ e g g. a/ g e c. d/ e e d c d3 c/ d/ e g g. a/ g e c. d/ e e d d c3 r f2 f a a2 a g g e c d3 c/ d/ e g g. a/ g e c. d/ e e d d c3'],
  ['klementina', 'Klementina', 'Amerika xalq qoʻshigʻi («Clementine»)', 'xalq', 2, 100, 'c. c/ c g-2 e. e/ e c2 c. e/ g g2 f/ e/ d2 d/ e/ f f e d e2 c c. e/ d g-2 b-/ d/ c2', 3],
  ['avliyolar', 'Avliyolar yurishi', 'Amerika xalq kuyi («When the Saints»)', 'jazz marsh xalq', 1, 112, 'c e f g4 c e f g4 c e f g2 e2 c2 e2 d4 e e d c3 c e g2 g f3 e f g2 e2 c2 d2 c4'],
  ['savdogar', 'Savdogar', 'Rus xalq qoʻshigʻi («Korobeyniki»)', 'xalq', 2, 132, 'e b- c d c b- a- a- c e d c b-. c/ d e c a- a-2 r d f a g f e. c/ e d c b- b- c d e c a- a-2'],
  ['sakura', 'Sakura', 'Yapon xalq qoʻshigʻi', 'xalq', 2, 80, 'a a b2 a a b2 a b c+ b a b/ a/ f2 e c e f e e/ c/ b-2 a b c+ b a b/ a/ f2 e c e f e e/ c/ b-2 a a b2 a a b2 e f b/ a/ f e4'],
  ['kukaracha', 'Kukaracha', 'Meksika xalq qoʻshigʻi («La Cucaracha»)', 'xalq', 2, 132, 'c c c f2 a2 c c c f2 a3 r f f e e d d c3 r c c c e2 g2 c c c e2 g3 r c+ d+ c+ bb a g f3'],
  ['yashilyeng', 'Yashil yeng', 'Ingliz xalq kuyi («Greensleeves», XVI asr)', 'xalq barokko', 3, 96, 'a c+2 d+ e+. f+/ e+ d+2 b g. a/ b c+2 a a. g#/ a b2 g# e2 a c+2 d+ e+. f+/ e+ d+2 b g. a/ b c+. b/ a g#. f#/ g# a3', 3],
  ['dostlik', 'Eski doʻstlik', 'Shotland xalq qoʻshigʻi («Auld Lang Syne»)', 'xalq', 2, 88, 'g- c. c/ c e d. c/ d e c. c/ e g a3 a g. e/ e c d. c/ d e c. a-/ a- g- c3'],
  // ---- mumtoz musiqa (ommaviy mulk) ----
  ['eliza', 'Eliza uchun', 'L. van Betxoven (1810)', 'klassik romantik', 3, 72, 'e+/ d#+/ e+/ d#+/ e+/ b/ d+/ c+/ a r/ c/ e/ a/ b r/ e/ g#/ b/ c+ r/ e/ e+/ d#+/ e+/ d#+/ e+/ b/ d+/ c+/ a r/ c/ e/ a/ b r/ e/ c+/ b/ a2'],
  ['menuet', 'Menuet (Sol-major)', 'K. Petsold, «Anna Magdalena Bax daftari»dan (1725)', 'barokko', 3, 100, 'd+ g/ a/ b/ c+/ d+ g g e+ c+/ d+/ e+/ f#+/ g+ g g c+ d+/ c+/ b/ a/ b c+/ b/ a/ g/ f# g/ a/ b/ g/ a3', 3],
  ['serenada', 'Kichik tungi serenada', 'V. A. Motsart (1787)', 'klassik', 3, 112, 'g r/ d/ g r/ d/ g/ d/ g/ b/ d+2 c+ r/ a/ c+ r/ a/ c+/ a/ f#/ a/ d2'],
  ['turkmarsh', 'Turk marshi', 'V. A. Motsart (1783)', 'klassik', 3, 104, 'b// a// g#// a// c+/ r/ d+// c+// b// c+// e+/ r/ f+// e+// d#+// e+// b+// a+// g#+// a+// b+// a+// g#+// a+// c++2'],
  ['taqdir', 'Taqdir', 'L. van Betxoven, 5-simfoniyadan (1808)', 'klassik', 1, 108, 'r/ g/ g/ g/ eb3 r/ f/ f/ f/ d3 r/ g/ g/ g/ eb/ ab/ ab/ ab/ g/ eb+/ eb+/ eb+/ c+2'],
  ['syurpriz', 'Syurpriz', 'J. Gaydn, 94-simfoniyadan (1791)', 'klassik', 1, 100, 'c c e e g g e2 f f d d b- b- g-2 c c e e g g e2 f d b- d c4'],
  ['prelyud', 'Prelyudiya (Do-major)', 'I. S. Bax (1722)', 'barokko', 2, 84, 'c/ e/ g/ c+/ e+/ g/ c+/ e+/ c/ d/ a/ d+/ f+/ a/ d+/ f+/ b-/ d/ g/ d+/ f+/ g/ d+/ f+/ c/ e/ g/ c+/ e+/ g/ c+/ e+/'],
  ['kanon', 'Kanon', 'I. Pahelbel (XVII asr)', 'barokko', 1, 72, 'f#+2 e+2 d+2 c#+2 b2 a2 b2 c#+2 d+2 c#+2 b2 a2 g2 f#2 g2 e2'],
  ['vivaldi', 'Bahor (Vivaldi)', 'A. Vivaldi, «Fasllar»dan (1725)', 'barokko', 2, 104, 'e g# g# g# f#/ e/ b3 b/ a/ g# g# g# f#/ e/ b3 b/ a/ g# a b a g#2 f#2'],
  ['burre', 'Burre', 'I. S. Bax (XVIII asr)', 'barokko', 3, 92, 'e/ f#/ g f#/ e/ d# e/ f#/ b- c#/ d#/ e d/ c/ b- a-/ g-/ f#- g-/ a-/ b- a-/ g-/ f#- e-2'],
  ['oqqush', 'Oqqushlar koʻli', 'P. I. Chaykovskiy (1876)', 'romantik', 2, 72, 'e2 a-/ b-/ c/ d/ e2. c/ e2. c/ e2. a-/ c/ a-/ f-/ c/ a-3'],
  ['gnom', 'Togʻ qiroli gʻorida', 'E. Grig (1875)', 'romantik', 2, 112, 'a- b- c d e c e2 d# b- d#2 d bb- d2 a- b- c d e c e a g e c e g2'],
  ['tong', 'Tong', 'E. Grig, «Per Gyunt»dan (1875)', 'romantik', 2, 66, 'g/ e/ d/ c/ d/ e/ g/ e/ d/ c/ d// e// d/ e/ g/ e/ g/ a/ e/ a/ g/ e/ d/ c3'],
  ['uyga', 'Uyga qaytish', 'A. Dvorjak, «Yangi dunyo» simfoniyasidan (1893)', 'romantik', 1, 60, 'e. g/ g2 e. d/ c2 d e g e d4 e. g/ g2 e. d/ c2 d e d c c4'],
  ['allalay', 'Alla (Brams)', 'I. Brams (1868)', 'romantik bolalar', 2, 84, 'e/ e/ g3 e/ e/ g3 e/ g/ c+2 b. a/ a2 g d/ e/ f2 d d/ e/ f3 d/ f/ b/ a/ g2 b c+3', 3],
  ['dunay', 'Moviy Dunay', 'I. Shtraus (1866)', 'romantik', 2, 132, 'c c e g g2 r g+ g+ r e+ e+ r c c e g g3 g+ g+ r f+ f+ r b- b- d a a3 a+ a+ r f+ f+ r b- b- d a a3 a+ a+ r g+ g+ r', 3],
  ['regtaym', 'Ermakchi', 'S. Joplin (1902), «The Entertainer»', 'jazz klassik', 3, 92, 'd/ d#/ e c+/ e c+/ e c+3 c+/ d+/ d#+/ e+/ c+/ d+/ e+ b/ d+ c+3'],
  // ---- marshlar (ilova uchun yozilgan) ----
  ['dinozavr', 'Dinozavrlar marshi', ORIG, 'marsh bolalar bas', 1, 100, 'c c g- g- c e g2 a a g e f d c2 c c g- g- c e g2 f d b- d c4'],
  ['askarcha', 'Oʻyinchoq askarlar', ORIG, 'marsh bolalar', 1, 112, 'g g/ g/ c+ g e e/ e/ g e c c/ c/ e d g- g-/ g-/ b- d g g/ g/ c+ g e e/ e/ g e d d/ d/ e f e d c2'],
  ['bayrammarsh', 'Bayram marshi', ORIG, 'marsh', 2, 116, 'c e g c+2 g e c2 d f a d+2 a f d2 e g c+ e+2 d+ c+ b a g f e d c2 g-2 c2'],
  ['parad', 'Shahar paradi', ORIG, 'marsh', 2, 120, 'g c+/ c+/ c+ g e. f/ g2 a f/ f/ f d b-. c/ d2 e g c+ e+ d+ b g d c+ b a b c+2 r2'],
  // ---- jaz va bas yoʻllari (ilova uchun yozilgan) ----
  ['blyuz', 'Koʻk blyuz', ORIG, 'jazz', 2, 92, 'c eb f f# g2 eb c bb- c3 r f ab bb b c+2 ab f eb f3 r g bb c+ g f eb c eb c4'],
  ['sving', 'Mushukcha svingi', ORIG, 'jazz zamon', 2, 126, 'e/ g/ a c+ a/ g/ e g2 r e/ g/ a c+ d+/ c+/ a g2 r a/ c+/ d+ e+ d+/ c+/ a g e d c2'],
  ['bugi', 'Bugi-vugi', ORIG, 'jazz bas', 3, 132, 'c e g a bb a g e f a c+ d+ eb+ d+ c+ a c e g a bb a g e g b d+ e+ f+ e+ d+ b c e g a bb a g e c4'],
  ['kichikrag', 'Kichik regtaym', ORIG, 'jazz', 3, 100, 'e/ f/ f#/ g a/ g e2 e/ f/ f#/ g c+/ a g2 a/ b/ c+ d+ c+/ a g e d c2'],
  ['qadam', 'Qadam', ORIG, 'bas', 1, 100, 'c g- c g- f c f c g d g d c g- c2'],
  ['funkbas', 'Fank-bas', ORIG, 'bas zamon', 2, 104, 'c r/ c/ eb f r/ f/ g bb- c r/ c/ eb f/ g/ f eb c2'],
  ['valsbas', 'Vals qadamlari', ORIG, 'bas', 1, 120, 'c g- g- c g- g- f c c f c c g d d g d d c g- g- c3', 3],
  ['reggibas', 'Reggi-bas', ORIG, 'bas zamon', 2, 84, 'c r/ c/ e g a g e c f r/ f/ a c+ a/ g/ f e g r/ g/ b d+ b/ a/ g f e2 c2'],
  // ---- zamonaviy uslub (ilova uchun yozilgan) ----
  ['raketa', 'Raketa', ORIG, 'zamon bolalar', 1, 120, 'c e g c+2 g e c d f a d+2 a f d e g b e+2 d+ c+ b c+4'],
  ['neon', 'Neon shahar', ORIG, 'zamon', 2, 118, 'a- c e a g e c d e2 r e d c a- c e a g e c b- a-2 r a- c e a b c+ b a g e d e a-4'],
  ['robot', 'Robot raqsi', ORIG, 'zamon bolalar', 1, 112, 'c c g g c c g2 e e b- b- e e b-2 f f c c f f a2 g f e d c4'],
  ['kosmos', 'Kosmik sayohat', ORIG, 'zamon', 2, 96, 'e2 b- e g2 f# e d# e2 b- e a2 g f# g2 e2 b e+2 d+ c+ b a g f# e4'],
  ['tolqin', 'Dengiz toʻlqini', ORIG, 'zamon', 2, 100, 'g a/ b/ c+2 b a g2 e d e g2 g a/ b/ c+2 d+ e+ d+2 c+ b c+4'],
  ['velosiped', 'Velosiped', ORIG, 'zamon bolalar', 1, 128, 'c d e g e d c2 c d e g a2 g2 a g e d c d e2 d e d c c4'],
  ['qahramon', 'Superqahramon', ORIG, 'zamon', 2, 132, 'c c/ c/ g2 f/ e/ d c2 g-2 c c/ c/ g2 a/ g/ f g3 r c+ b g e f g a g e c d c2'],
  ['piksel', 'Piksel oʻyini', ORIG, 'zamon bolalar', 2, 140, 'c/ e/ g/ c+/ g/ e/ c/ e/ d/ f/ a/ d+/ a/ f/ d/ f/ e/ g/ b/ e+/ b/ g/ e/ g/ c+2 r2'],
  ['poyezd', 'Tez poyezd', ORIG, 'zamon bolalar', 1, 132, 'c c e e g g e2 c c e e g g e2 f f a a g g e2 d d f f e d c2'],
  ['lofi', 'Yomgʻirli kun', ORIG, 'zamon', 2, 76, 'e g b- d c2 a- g- c e g a g2 e d f a c+ b g e d e2 c4'],
  ['shokolad', 'Shokolad fank', ORIG, 'zamon jazz', 3, 104, 'c/ r/ eb/ f/ r/ g/ bb/ g/ f/ eb/ c/ r/ eb/ f/ g2 c+/ r/ bb/ g/ r/ f/ eb/ f/ g/ f/ eb/ c/ r/ eb/ c2'],
  ['disko', 'Disko yulduz', ORIG, 'zamon', 2, 120, 'e e r e d c d e g e r e d c d e a a g e g g e c d e d c c4'],
  ['reggi', 'Quyoshli reggi', ORIG, 'zamon xalq', 2, 84, 'g/ a/ c+ c+ a/ g/ e g2 r e/ g/ a a g/ e/ d c2 r g/ a/ c+ d+ e+/ d+/ c+ a g2 e d c2'],
  ['rok', 'Rok gitara', ORIG, 'zamon', 2, 120, 'e e g a e e bb a e e g a g e2 r e e g a e e bb a b a g e3'],
  ['chaqmoq', 'Elektro chaqmoq', ORIG, 'zamon', 3, 128, 'a/ a/ c+/ a/ e+/ a/ d+/ c+/ g/ g/ b/ g/ d+/ g/ c+/ b/ f/ f/ a/ f/ c+/ f/ b/ a/ e/ g#/ b/ e+/ d+/ b/ g#/ e/'],
  ['kamalak', 'Kamalak', ORIG, 'zamon bolalar', 1, 104, 'c d e f g a b c+2 b a g f e d c2 e g c+ g e c g-2 c4'],
  ['kosmonavt', 'Kosmonavt', ORIG, 'zamon', 2, 90, 'c g c+2 b g a2 g e f2 e c d3 r c g c+2 d+ e+ d+2 c+ g a g e d c4'],
  ['bossa', 'Bossa-nova sayri', ORIG, 'zamon jazz', 3, 120, 'e/ e/ d/ e. g d c a- c2 r e/ e/ d/ e. a g f e2 r f/ f/ e/ f. a g f e d c2 r'],
  ['guruh', 'Yulduz guruh', ORIG, 'zamon', 2, 124, 'a c+ b a e2 e/ g/ a c+ b g e2 r f a g f e d c d e2 e/ e/ a c+ e+ d+ c+ b a4'],
  ['kuzgi', 'Kuzgi barg', ORIG, 'zamon', 1, 88, 'e d c d e2 g2 a g e d c2 r2 e d c d e2 g2 a g e d c3'],
  // ---- oʻzbekona kuylar (ilova uchun yozilgan, milliy cholgʻular uchun) ----
  ['bahor', 'Bahor raqsi', 'Oʻzbekona raqs kuyi, ' + ORIG, 'uzbek', 2, 132, 'g/ a/ g/ f/ e e/ f/ g g a/ b/ c+/ b/ a g f/ g/ f/ e/ d d/ e/ f e/ d/ c2 g/ a/ g/ f/ e e/ f/ g c+ b/ a/ g/ f/ e d c2'],
  ['karvon', 'Karvon', 'Oʻzbekona sokin kuy, ' + ORIG, 'uzbek', 1, 80, 'c d/ e/ f. e/ d e c2 g f/ e/ f g a. g/ f e d2 e d/ c/ d b- c3'],
  ['lola', 'Lolaqizgʻaldoq', 'Oʻzbekona quvnoq kuy, ' + ORIG, 'uzbek', 2, 120, 'c/ e/ g g/ a/ g f/ e/ f d2 d/ f/ a a/ b/ a g/ f/ e c2 g/ g/ a/ b/ c+ b/ a/ g e f/ e/ d c2'],
  ['bogsayri', 'Bogʻ sayri', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 1, 104, 'c d e e d c d e f e d2 e f g g f e f e d c d2 c d e g f e d c d e c2'],
  ['qaldirgoch', 'Qaldirgʻoch', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 1, 116, 'd f g a a g f g a2 r a c+ a g f e f g2 r f e d e f e d c d3'],
  ['beshik', 'Beshik allasi', 'Oʻzbekona alla, ' + ORIG, 'uzbek', 1, 72, 'a- c d e2 d c d c b- a-2 r c e f e2 d c b- c a-2 a-3', 3],
  ['ipakyoli', 'Ipak yoʻli', 'Oʻzbekona kuy (hijoz tuzilmasida), ' + ORIG, 'uzbek', 2, 96, 'd eb f# g a2 g f# g a bb a g f# eb d2 r a bb c+ bb a g f# g a2 g f# eb d3'],
  ['samarqand', 'Samarqand tongi', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 2, 88, 'e. f/ g a b2 a g a. g/ f e f2 e d e. f/ g a b c+ b a g. a/ f g e3'],
  ['paxtaoy', 'Paxtaoy', 'Oʻzbekona raqs kuyi, ' + ORIG, 'uzbek', 1, 120, 'g/ g/ e g a/ a/ g e g/ g/ e g a2 g2 f/ f/ d f g/ g/ f d e/ f/ g f e d2 c2'],
  ['lolalar', 'Lolalar', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 1, 108, 'e g a g e d c2 e g a c+ b a g2 a g e g a g e d e d c d c4'],
  ['navroz', 'Navroʻz', 'Oʻzbekona bayram kuyi, ' + ORIG, 'uzbek', 2, 126, 'c/ e/ g g/ a/ g e/ g/ a2 a/ c+/ b a/ g/ a f/ a/ g2 g/ e/ f e/ d/ e c/ e/ d2 c/ e/ g g/ a/ g e d/ e/ c2'],
  ['bulbul', 'Bulbul', 'Oʻzbekona kuy (bezakli), ' + ORIG, 'uzbek', 2, 100, 'd/ e/ d/ c/ b- d g2 a/ b/ a/ g/ f# a d2 b/ c+/ b/ a/ g b d+2 c+/ b/ a/ g/ a f# g2'],
  ['kapalak', 'Kapalak', 'Oʻzbekona bolalar kuyi, ' + ORIG, 'uzbek', 1, 120, 'c e d f e g f a g2 g2 a g f e d c d e c2 c2'],
  ['tandir', 'Tandir non', 'Oʻzbekona quvnoq kuy, ' + ORIG, 'uzbek', 1, 112, 'g g e g g e a g f e d2 f f d f f d g f e d c2'],
  ['chopon', 'Choʻpon nayi', 'Oʻzbekona sokin kuy, ' + ORIG, 'uzbek', 2, 80, 'a2 g a b c+2 b a g2 e2 g a b2 a g e d e2 r g a2 b c+ b a g e d e3'],
  ['gilos', 'Gilos', 'Oʻzbekona bolalar kuyi, ' + ORIG, 'uzbek', 1, 116, 'c c d e2 e d c d e c2 e e f g2 g f e f g e2 g f e d c d e c4'],
  ['orik', 'Oʻrik gullaganda', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 2, 92, 'e g a c+2 b a g a g e d2 e g a c+2 d+ e+ d+ c+ b a2 g e g a3'],
  ['laylak', 'Laylak', 'Oʻzbekona bolalar kuyi, ' + ORIG, 'uzbek', 1, 100, 'g e g e f d f d e c e g a g2 r g e g e f d f d e c d b- c4'],
  ['toymuborak', 'Toʻy muborak', 'Oʻzbekona toʻy kuyi, ' + ORIG, 'uzbek', 2, 132, 'c/ d/ e/ f/ g g g/ a/ g/ f/ e e e/ f/ e/ d/ c c d/ e/ d/ c/ b- d g-2 c/ d/ e/ f/ g g a/ b/ c+/ b/ a g f/ e/ d/ e/ c2'],
  ['vodiy', 'Vodiy navosi', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 3, 96, 'd f a d+2 c+ bb a g a2 f2 g bb a g f e f d e c d2 r a c+ d+ e+ f+ e+ d+ c+ bb a g f e d3'],
  ['xiva', 'Xiva darvozasi', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 2, 104, 'e f g f e2 d e f a g f e2 r e f g a b a g f g f e d e3'],
  ['bozor', 'Buxoro bozori', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 2, 120, 'a/ b/ c+/ b/ a e a/ b/ c+/ d+/ e+2 d+/ c+/ b/ a/ g/ a/ b/ g/ e2 a/ b/ c+/ b/ a e f/ e/ d/ c/ b- c/ b-/ a-2'],
  ['registon', 'Registon', 'Oʻzbekona tantanali kuy, ' + ORIG, 'uzbek', 3, 84, 'c2 g. f/ e d c2 e. f/ g a g2 r a c+. b/ a g a. g/ f e d2 r e g. a/ g f e d c b- c3'],
  ['tulpor', 'Tulpor', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 2, 140, 'c/ c/ e g c/ c/ e g d/ d/ f a d/ d/ f a e/ e/ g c+ b/ a/ g/ f/ e d c2'],
  ['oynur', 'Oy nuri', 'Oʻzbekona sokin kuy, ' + ORIG, 'uzbek', 1, 76, 'e2 g a g2 e d e2 c d e3 r e2 g a c+2 a g a2 g e d3'],
  ['sumalak', 'Sumalak', 'Oʻzbekona bayram kuyi, ' + ORIG, 'uzbek', 1, 108, 'c d e c d e f2 e d e c d2 r2 c d e c d e f2 g f e d c2'],
  ['davra', 'Doʻstlar davrasi', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 2, 112, 'c e g g2 e f a a2 f e g c+ b a g f e d c3 c e g g2 e f a c+2 a g f e d e c3', 3],
  ['choqqi', 'Choʻqqi', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 3, 100, 'a- c e a2 g f e d e2 c d e f g a b c+2 b a g a e f d e3 r a- c e a c+ b a g f e d c b- a-3'],
  ['shalola', 'Sharshara', 'Oʻzbekona kuy, ' + ORIG, 'uzbek', 2, 112, 'e+ d+ c+ b a g a b c+ b a g f e f g a g f e d c d e c4'],
  ['boglar', 'Vodiy bogʻlari', 'Oʻzbekona raqs kuyi, ' + ORIG, 'uzbek', 2, 116, 'g/ g/ c+ g e g/ g/ c+ g e a/ a/ g f e d e f g2 g/ g/ c+ g e g/ g/ c+ g e a f d b- c2'],
  // ---- cholgʻu uslubidagi kuylar (ilova uchun yozilgan): har bir milliy cholgʻu oilasiga 6 tadan ----
  // torli (rubob, dutor, tanbur, chang): chertib takrorlanadigan notalar, ochiq tor sadosi, arpejio
  ['chertim', 'Rubob chertimi', 'Chertib chalinadigan quvnoq kuy, ' + ORIG, 'torli uzbek', 1, 116, 'c/ c/ e c/ c/ g c/ c/ e d2 d/ d/ f d/ d/ a g/ f/ e/ d/ c2'],
  ['dutornavo', 'Dutor navosi', 'Ikki tor sadosidagi sokin kuy, ' + ORIG, 'torli uzbek', 1, 88, 'g- c d e d c g-2 c d e f e d c2 e f g a g f e d c d e d c2 r2'],
  ['tanburyoli', 'Tanbur yoʻli', 'Maqom uslubidagi salobatli kuy, ' + ORIG, 'torli uzbek', 2, 84, 'e2 f g a. g/ f e f2 e d e2 r2 a2 b c+ b. a/ g a f2 e d e4'],
  ['changsado', 'Chang sadosi', 'Choʻpchalar bilan urib chalinadigan kuy, ' + ORIG, 'torli uzbek', 2, 108, 'c/ e/ g/ c+/ g/ e/ c/ e/ d/ f/ a/ d+/ a/ f/ d/ f/ e/ g/ c+/ e+/ d+/ c+/ b/ a/ g/ f/ e/ d/ c2'],
  ['qishloqtoy', 'Qishloq toʻyi', 'Torli cholgʻular uchun raqs kuyi, ' + ORIG, 'torli uzbek', 2, 132, 'g g/ a/ g f e e/ f/ e d c c/ d/ e g f e d2 g g/ a/ g f e e/ f/ g a g f e d c2 r2'],
  ['bulogim', 'Togʻ bulogʻi', 'Tez chertimli kuy, ' + ORIG, 'torli uzbek', 3, 120, 'e/ g/ a/ b/ a/ g/ e e/ g/ a/ c+/ b/ a/ g a/ b/ c+/ d+/ e+ d+/ c+/ b/ a/ g/ b/ a2 e/ d/ c/ b-/ a-2 e/ g/ a/ b/ a2'],
  // puflama (nay, qoʻshnay, surnay): choʻziluvchi notalar, bezaklar, chorlov — tor diapazonda (qoʻshnay — Fa⁴…Do⁶)
  ['qoshnaysado', 'Qoʻshnay sadosi', 'Puflab chalinadigan sokin kuy, ' + ORIG, 'nafas uzbek', 1, 100, 'g2 a g f e f2 g a b c+ b2 a2 g a g f e f g2 f e d e c4'],
  ['xorazmoyin', 'Xorazmcha oʻyin', 'Xorazm uslubidagi tez raqs kuyi, ' + ORIG, 'nafas uzbek', 2, 138, 'a/ a/ g/ a/ c+ a g/ g/ f/ g/ a g f/ g/ a/ f/ g/ f/ e/ d/ e2 d2 a/ a/ g/ a/ c+ d+ c+/ b/ a/ g/ a2 g/ f/ e/ f/ g/ f/ e/ d/ d2 r2'],
  ['yaylov', 'Yaylov qoʻshigʻi', 'Nay uchun choʻpon kuyi, ' + ORIG, 'nafas uzbek', 1, 84, 'e2 g a b2 a2 g a g e d2 e2 g2 a b d+2 b2 a g e d e4'],
  ['surnaysado', 'Surnay chorlovi', 'Bayram chorlovi, ' + ORIG, 'nafas uzbek', 2, 112, 'c2 g2 g/ a/ g/ f/ e c d2 a2 a/ bb/ a/ g/ f d e/ f/ g/ a/ bb a g/ a/ g/ f/ e2 f/ e/ d/ e/ f/ e/ d/ bb-/ c4'],
  ['bayramsayil', 'Bayram sayli', 'Quvnoq sayil kuyi, ' + ORIG, 'nafas uzbek', 2, 126, 'g/ g/ a/ b/ c+ g a/ a/ g/ f/ e c d/ e/ f/ g/ a f g2 r2 g/ g/ a/ b/ c+ e+ d+/ c+/ b/ a/ g2 a/ g/ f/ e/ d g c2 r2'],
  ['vodiyshamol', 'Vodiy shamoli', 'Bezakli kuy (hijoz tuzilmasida), ' + ORIG, 'nafas uzbek', 3, 96, 'd2 e// f#// g. a2 g f# g/ a/ bb a/ g/ f# g2 r2 a2 bb// a// g. f# g a2 g/ f#/ eb/ f#/ g f# d4'],
  // kamonli (sato, gʻijjak): sekin, kuychan, nola va bezaklar bilan
  ['kamonnavo', 'Kamon navosi', 'Kamon bilan chalinadigan sokin kuy, ' + ORIG, 'kamon uzbek', 1, 72, 'a-2 c d e2 d2 c d e g e3 r a2 g e d e c2 d c b- c a-4'],
  ['oqshom', 'Oqshom navosi', 'Salobatli kuy, ' + ORIG, 'kamon uzbek', 2, 66, 'e2 f. e/ d e f g a2 g. f/ e3 r a b c+ b a g a f g f e d e4'],
  ['sokintun', 'Sokin tun', 'Kamonli cholgʻu uchun alla, ' + ORIG, 'kamon uzbek', 2, 76, 'g-2 c e2 d c2 d e3 g2 a g2 e d2 c d3 g-2 c e2 g f2 e d2 b- c3', 3],
  ['kuzyaprogi', 'Kuz yaprogʻi', 'Pastga tushib boruvchi sokin kuy, ' + ORIG, 'kamon uzbek', 1, 80, 'c+2 b a g2 e2 a g e d e2 r2 g2 a g e d c2 d e d b- c4'],
  ['togohangi', 'Togʻ ohangi', 'Nola va bezakli kuy, ' + ORIG, 'kamon uzbek', 3, 84, 'd2 f// e// d. a2 g// f// e. f/ g/ a bb a g2 f e d+2 c+// bb// a. g/ a/ bb a g f/ e/ f/ g/ e/ d/ c#/ e/ d4'],
  ['bobohikoya', 'Bobomning hikoyasi', 'Hikoya qiluvchi kuy, ' + ORIG, 'kamon uzbek', 2, 92, 'e g a b a2 g e d e g a e3 r b d+ e+ d+ b2 a g a g e d e4']
];
// cholgʻu oilasi → uslub kuylari belgisi
const FAM_TAG = { chertma: 'torli', urma: 'torli', puflama: 'nafas', kamonli: 'kamon' };
const FAM_TAGS = Object.values(FAM_TAG);
// [id, nomi, tavsif, daraja, temp, yozuv, oʻlchov]
const RHY_M = [ // milliy zarbli cholgʻular (doira, nogʻora, changovuz, qayroq, karnay) — usullar, ilova uchun yozilgan
  ['qadam', 'Qadam usuli', 'bir tekis «bum — tak»', 1, 96, 'B t B t B t B t B t B t B2 r2'],
  ['yurak', 'Yurak urishi', '«bum-bum — tak»', 1, 90, 'B B r t B B r t B B r t B B t2'],
  ['bumtak', 'Bum-tak-tak', 'uch zarbli aylana', 1, 104, 'B t t B t t B t t B2 r'],
  ['lapar', 'Lapar', 'qoʻshiq-oʻyin usuli', 1, 108, 'B t/ t/ B t B t/ t/ B t'],
  ['salom', 'Doira salomi', 'davra boshidagi salom', 1, 100, 'B2 t t B2 t t B t t t B2 s2'],
  ['qarsak', 'Qarsak', 'qarsak bilan birga', 1, 110, 't t B r t t B r t t t t B2 r2'],
  ['qongiroq', 'Karvon qoʻngʻirogʻi', 'sekin, ogʻir qadam', 1, 80, 's2 B2 s2 B2 s s B2'],
  ['chorlov', 'Chorlov', 'karnay-surnay chorlovi', 1, 100, 'B r B r t t B r B r t t s2 r2'],
  ['karnaysadosi', 'Karnay sadosi', 'uzun bayram sadolari', 1, 80, 'B2 t2 s4 B2 t2 s4'],
  ['ohista', 'Ohista', 'sokin usul', 1, 72, 'B2 t t B2 t2 B2 t t s4'],
  ['bahorusul', 'Bahor', 'yengil, quvnoq', 1, 104, 't t B t t B t t t t B2'],
  ['otchopar', 'Ot choptirish', 'tez yurish', 1, 120, 'B/ t/ t B/ t/ t B/ t/ t B/ t/ t'],
  ['yalla', 'Yalla', 'raqsga chorlovchi', 2, 116, 'B t/ t/ t B/ B/ t B t/ t/ t B2'],
  ['xorazm', 'Xorazmcha', 'tez raqs usuli', 2, 132, 'B/ t/ t/ B/ t/ t/ B/ t/ B/ t/ t/ B/ t/ t/ B t'],
  ['olti', 'Olti sanoq', '6/8 — «bum — tak-tak»', 2, 112, 'B. t/ t B t/ t B. t/ t B t/ t'],
  ['sokin', 'Sokin davra', 'ogʻir va salobatli', 2, 84, 'B t r t B/ B/ t r t B t r t B2 s2'],
  ['navrozusul', 'Navroʻz', 'bayram usuli', 2, 120, 'B t s t B t s t B/ B/ t s t B2 s2'],
  ['teztez', 'Tez-tez', 'chaqqon zarblar', 2, 132, 'B/ t/ B/ t/ B/ t/ s B/ t/ B/ t/ B/ t/ s'],
  ['raqqosa', 'Raqqosa', 'raqs uchun', 2, 120, 'B t/ t/ s t B t/ t/ s t B t s s B2'],
  ['sayil', 'Sayil', 'bayram sayili', 2, 124, 'B/ B/ t s t B/ B/ t s t B/ B/ t B/ B/ t s2'],
  ['momaqaldiroq', 'Momaqaldiroq', 'gumburlagan zarblar', 2, 108, 'B// B// B// B// t B// B// B// B// t B// B// B// B// B// B// B// B// s2'],
  ['tulporusul', 'Tulpor', 'chopayotgan ot', 2, 132, 'B. t/ s B. t/ s B. t/ B. t/ s2'],
  ['tomchi', 'Yomgʻir tomchilari', 'mayda zarblar', 2, 110, 't/ t/ t/ t/ B t/ t/ t/ t/ B t/ t/ B t/ t/ B s2'],
  ['tantana', 'Tantana', 'tantanali usul', 2, 96, 'B B t2 B B t2 B/ B/ B/ B/ t t s4'],
  ['bayramusul', 'Bayram', 'quvnoq davra', 2, 120, 'B t B/ B/ t B t B/ B/ s B t B/ B/ t s s B2'],
  ['toy', 'Toʻy', 'toʻy raqsi', 3, 140, 'B/ t/ t/ B/ t/ s/ B/ t/ B/ t/ t/ B/ t/ s/ B s'],
  ['aylanma', 'Aylanma', 'beshlik oʻlchov', 3, 120, 'B/ t/ B/ t/ t/ B/ t/ B/ t/ t/ B/ t/ B/ t/ t/ s2'],
  ['shodiyona', 'Shodiyona', 'murakkab raqs usuli', 3, 136, 'B/ t// t// B/ t/ B/ t// t// s/ t/ B/ t// t// B/ t/ s s'],
  ['maqom', 'Maqom uslubida', 'sekin va murakkab', 3, 76, 'B2 t/ t/ B t B/ t/ s2 B t/ t/ t B/ B/ t s3'],
  ['yakun', 'Yakun', 'katta yakuniy usul', 3, 128, 'B/ t/ t/ B/ t/ t/ B/ t/ B/ t/ t/ B/ t/ t/ s/ s/ B t/ t/ B t/ t/ B2 s2']
];
const RHY_Z = [ // zamonaviy zarbli cholgʻular — dunyo ritmlari (baraban: B — katta baraban, t — kichik baraban, s — xet)
  ['rok', 'Rok', 'klassik rok ritmi', 1, 100, 'B s t s B B t s B s t s B B t2'],
  ['pop', 'Pop', 'raqsbop pop', 1, 104, 'B t B t B t B t B t B t B/ B/ t2'],
  ['vals', 'Vals', 'uch chorakli raqs', 1, 132, 'B t t B t t B t t B t t B s s B3'],
  ['marsh', 'Marsh', 'qadamli marsh', 1, 112, 'B t B t B/ B/ t B t B/ B/ B/ B/ t2'],
  ['polka', 'Polka', 'quvnoq polka', 1, 132, 'B s t s B s t s B/ B/ t B/ B/ t B2'],
  ['xaus', 'Xaus', 'elektron raqs', 1, 124, 'B s B s B s B s B t B t B t B t'],
  ['tvist', 'Tvist', '1960-yillar raqsi', 1, 132, 'B t B t s s t2 B t B t s s t2'],
  ['lofi', 'Lo-fi', 'sokin, xayolchan', 1, 76, 'B r t r B/ B/ r t r B r t r B/ B/ t s'],
  ['disko', 'Disko', 'disko raqsi', 1, 116, 'B/ s/ t/ s/ B/ s/ t/ s/ B/ s/ t/ s/ B/ s/ t/ s/'],
  ['reggi', 'Reggi', 'Yamayka ritmi', 2, 80, 's s B s s s B s s s B s s s B2'],
  ['fank', 'Fank', 'sinkopali fank', 2, 100, 'B/ s/ s/ B/ t/ s/ B/ s/ s/ B/ s/ B/ t/ s/ s/ t/'],
  ['sving', 'Sving', 'jaz svingi', 2, 120, 's s. s/ s s. s/ s s. s/ t s. s/'],
  ['bossa', 'Bossa-nova', 'Braziliya ritmi', 2, 120, 't. t. t t. t. t B. s/ B. s/ B. s/ B. s/'],
  ['klave', 'Salsa (klave)', 'Kuba ritmi', 2, 104, 't. t. t r t t r B/ s/ t/ s/ B/ B/ t/ s/ B/ s/ t/ s/ B/ B/ t/ s/'],
  ['tango', 'Tango', 'Argentina raqsi', 2, 112, 'B. B/ r t B. B/ r t B/ B/ B/ B/ t2'],
  ['kontri', 'Kantri', 'Amerika qishloq ritmi', 2, 116, 'B s t s B B t s B s t s B B t s'],
  ['xiphop', 'Xip-xop', 'shahar ritmi', 2, 90, 'B. B/ t r/ B/ r B t r B. B/ t r/ B/ B/ B/ t s'],
  ['rumba', 'Rumba', 'Kuba raqsi', 2, 104, 't. t. r/ t/ r t t r B s t s B s t s'],
  ['chacha', 'Cha-cha-cha', 'Lotin Amerikasi raqsi', 2, 120, 'B t B/ B/ t B t B/ B/ t B t B/ B/ t B2'],
  ['kumbiya', 'Kumbiya', 'Kolumbiya ritmi', 2, 100, 'B s/ t/ B s/ t/ B s/ t/ B s/ t/'],
  ['shaffl', 'Shaffl', 'sakrab-sakrab', 2, 112, 'B/. s// t/. s// B/. s// t/. s// B/. s// t/. s// B/. s// t'],
  ['roknroll', 'Rok-n-roll', 'tez rok-n-roll', 2, 152, 'B/ s/ t/ s/ B/ B/ t/ s/ B/ s/ t/ s/ B/ B/ t/ s/'],
  ['ska', 'Ska', 'zarbsiz chorakka urgʻu', 2, 140, 'r/ s/ B/ s/ r/ s/ t/ s/ r/ s/ B/ s/ r/ s/ t/ s/'],
  ['kalipso', 'Kalipso', 'orol ritmi', 2, 112, 'B/ s/ s/ t/ s/ s/ B/ t/ B/ s/ s/ t/ s/ s/ B/ t/'],
  ['afropop', 'Afro-pop', 'Afrika uslubidagi pop', 2, 108, 'B/ s/ s/ t/ s/ B/ s/ t/ B/ s/ s/ t/ s/ B/ t/ s/'],
  ['samba', 'Samba', 'Braziliya karnavali', 3, 132, 'B/ s// s// t/ s// s// B/ s// s// t/ s// s// B/ s// s// t/ s// s// B/ s// s// t/ s/'],
  ['dnb', 'Dram-n-bas', 'juda tez elektron', 3, 172, 'B/ s/ t/ s/ s/ B/ t/ s/ B/ s/ t/ s/ s/ B/ t/ s/'],
  ['flamenko', 'Flamenko', 'Ispaniya raqsi, 12 sanoq', 3, 120, 't t B t t B t B t B t B'],
  ['mambo', 'Mambo', 'Kuba raqsi', 3, 128, 'B/ t/ r/ t/ B/ t/ s/ t/ B/ t/ r/ t/ B/ B/ t/ s/'],
  ['shou', 'Barabanchi shousi', 'katta yakuniy ritm', 3, 140, 'B/ B/ t/ s/ B/ t/ t/ s/ B// B// B// B// t/ t/ s/ s/ t// t// t// t// B// B// B// B// s2']
];

/* ---- cholgʻular uchun tanlov ---- */
const PROF = {
  fortepiano: 'bolalar klassik romantik barokko jazz xalq', sintezator: 'zamon bolalar klassik', organ: 'barokko klassik romantik xalq bolalar',
  akkordeon: 'xalq bolalar marsh romantik', gitara: 'xalq bolalar zamon jazz klassik', elektrogitara: 'zamon jazz xalq bolalar',
  basgitara: 'bas zamon jazz marsh bolalar', ukulele: 'xalq bolalar zamon', arfa: 'klassik romantik bolalar xalq barokko',
  skripka: 'barokko klassik romantik xalq bolalar', alt: 'barokko klassik romantik xalq bolalar', violonchel: 'barokko romantik klassik bas xalq bolalar',
  kontrabas: 'bas jazz marsh klassik romantik bolalar', fleyta: 'barokko klassik xalq bolalar romantik', pikkolo: 'marsh bolalar klassik xalq',
  klarnet: 'klassik jazz xalq bolalar romantik', goboy: 'romantik klassik barokko xalq bolalar', fagot: 'romantik klassik marsh bas bolalar',
  saksofon: 'jazz zamon xalq bolalar', truba: 'marsh jazz klassik bolalar zamon', valtorna: 'romantik klassik marsh xalq bolalar',
  trombon: 'jazz marsh bas klassik bolalar', tuba: 'bas marsh jazz bolalar klassik', garmonika: 'xalq jazz bolalar zamon',
  ksilofon: 'bolalar klassik xalq zamon', marimba: 'xalq zamon bolalar klassik', glokenshpil: 'bolalar klassik zamon xalq',
  qongiroqlar: 'bolalar klassik xalq', timpani: 'marsh bas klassik bolalar'
};
export const PER = 30;
/** Milliy kuy chalinadigan cholgʻularda 30 ta umumiy oʻzbekona kuydan tashqari oʻz uslubidagi 6 ta kuy bor */
export const EXTRA = 6;
const mk = ([id, n, d, g, lvl, bpm, s, ts]) => ({ id, n, d, g: g.split(' '), lvl, bpm, ts: ts || 4, notes: parseMel(s) });
export const SONGS = MEL.map(mk);
export const SONG = Object.fromEntries(SONGS.map(s => [s.id, s]));
const mkR = sec => ([id, n, d, lvl, bpm, s]) => ({ id, n, d, lvl, bpm, sec, steps: parseRhy(s) });
export const RHYTHMS_M = RHY_M.map(mkR('milliy'));
export const RHYTHMS_Z = RHY_Z.map(mkR('zamonaviy'));
export const LEVELS = ['', 'Boshlangʻich', 'Oʻrta', 'Mohir'];

const span = notes => { const ms = notes.map(n => n[0]).filter(m => m != null); return [Math.min(...ms), Math.max(...ms)]; };
/** Kuyni cholgʻu diapazoniga koʻchirish: avval oktavaga (tonallik saqlanadi), boʻlmasa yarim tonlarga. null — sigʻmaydi */
export function fitShift(id, notes) {
  const r = rangeOf(id); if (!r) return null;
  const [lo, hi] = span(notes), want = (r.lo + r.hi) / 2 - (lo + hi) / 2;
  const ok = s => lo + s >= r.lo && hi + s <= r.hi && (!r.diat || notes.every(n => n[0] == null || !isBlack(n[0] + s)));
  const oct = []; for (let s = -48; s <= 48; s += 12) if (ok(s)) oct.push(s);
  if (oct.length) return oct.sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
  const any = []; for (let s = -48; s <= 48; s++) if (ok(s)) any.push(s);
  return any.length ? any.sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0] : null;
}
const kindOf = id => (RANGES[id] ? 'mel' : INST[id]?.keys || !isMelodic(id) ? 'hit' : null);
/** Cholgʻu darslari: 30 ta { id, n, d, lvl, bpm, ts, kind: 'mel'|'hit', notes|steps, shift? } — darajasi boʻyicha tartiblangan */
export function lessonsFor(id) {
  const x = INST[id]; if (!x) return [];
  const kind = kindOf(id);
  if (kind === 'hit') return (x.sec === 'milliy' ? RHYTHMS_M : RHYTHMS_Z).map(r => ({ ...r, kind }));
  if (kind !== 'mel') return [];
  const fits = s => { const sh = fitShift(id, s.notes); return sh == null ? null : { ...s, kind, shift: sh, g0: s.g[0] === 'uzbek' || s.d.includes(GENRES[s.g[0]]) ? '' : GENRES[s.g[0]] }; };
  let out;
  if (x.sec === 'milliy') {
    // oʻz oilasining uslub kuylari + 30 ta umumiy oʻzbekona kuy
    const tag = FAM_TAG[x.fam], own = SONGS.filter(s => tag && s.g.includes(tag)).map(fits).filter(Boolean);
    const gen = SONGS.filter(s => s.g.includes('uzbek') && !FAM_TAGS.some(t => s.g.includes(t))).map(fits).filter(Boolean).slice(0, PER);
    return [...own.slice(0, EXTRA), ...gen].sort((a, b) => a.lvl - b.lvl);
  }
  {
    const prof = (PROF[id] || 'bolalar xalq klassik').split(' '), pools = prof.map(g => SONGS.filter(s => s.g.includes(g) && !s.g.includes('uzbek')));
    const seen = new Set(); out = [];
    // har bir janrdan navbat bilan (birinchi janrlar koʻproq) — xilma-xillik uchun
    for (let round = 0; out.length < PER && round < 40; round++) {
      pools.forEach((p, gi) => {
        const take = gi === 0 ? 2 : 1;
        for (let k = 0; k < take && out.length < PER;) { const s = p.shift(); if (!s) break; if (seen.has(s.id)) continue; seen.add(s.id); const f = fits(s); if (f) { out.push(f); k++; } }
      });
      if (pools.every(p => !p.length)) break;
    }
    // yetmasa — boshqa (oʻzbekona boʻlmagan) kuylardan
    for (const s of SONGS) { if (out.length >= PER) break; if (seen.has(s.id) || s.g.includes('uzbek')) continue; seen.add(s.id); const f = fits(s); if (f) out.push(f); }
  }
  return out.slice(0, PER).sort((a, b) => a.lvl - b.lvl);
}
export const lessonOf = (id, sid) => lessonsFor(id).find(s => s.id === sid) || null;
/** Kuyning notalari (cholgʻuga koʻchirilgan) */
export const lessonNotes = L => (L.kind === 'mel' ? L.notes.map(([m, d]) => [m == null ? null : m + L.shift, d]) : L.steps);
export const lessonSec = L => (L.notes || L.steps).reduce((s, n) => s + n[1], 0) * 60 / L.bpm;
