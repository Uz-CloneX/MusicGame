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
  usta: { n: 'Usta', robe: '#d7263d', r2: '#2f5fb3', hat: '#0f8b8d', mus: 1 },
  // Yoʻlboshchi qahramonlar («Alpomish» dostonidan): bola birinchi kirishda birini tanlaydi
  barchin: { n: 'Barchinoy', robe: '#e94f8a', r2: '#ffd23f', hat: '#d7263d', girl: 1, guide: 1,
    p: '«Alpomish» dostonidagi aqlli va jasur qiz Barchinoy — bu yerda 6–7 yoshli quvnoq, mehribon qizcha. Doira chaladi, raqsga tushishni yaxshi koʻradi, koʻpincha «Qani, birga sinab koʻramiz!» deydi' },
  alpomish: { n: 'Alpomish', robe: '#2f5fb3', r2: '#d7263d', hat: '#1b1b1b', guide: 1,
    p: '«Alpomish» dostonidagi botir — bu yerda 6–7 yoshli dadil, hazilkash botirvoy. Baxshilar kabi doʻmbira chalib kuylaydi, koʻpincha «Botirlar qoʻrqmaydi, yana bir urinib koʻramiz!» deydi' }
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
// Har bir mezon boʻyicha 1–3 ball tavsifi (kuzatish bayonnomasi uchun). Tadqiqotchi oʻz dissertatsiyasidagi
// shkalaga moslab oʻzgartirishi mumkin: matn faqat shu yerda.
export const CRIT_HOW = {
  c1: '5 ta milliy cholgʻu (dutor, doira, nay, karnay, chang) ovozi rasmsiz eshittiriladi, bola nomini aytadi yoki rasmini koʻrsatadi.',
  c2: '4 ta qisqa parcha (2 ta xalq kuyi, 2 ta zamonaviy qoʻshiq) eshittiriladi; bola «xalq kuyi»mi yoki «zamonaviy»mi ekanini aytadi.',
  c3: '3 ta kuy (quvnoq, gʻamgin, tantanali yoki osoyishta) eshittiriladi; bola kayfiyatni soʻz, yuz ifodasi yoki harakat bilan koʻrsatadi.',
  c4: 'Pedagog doirada 3 ta ritm chaladi (4, 6 va 8 zarb); bola qarsak yoki doira bilan takrorlaydi.',
  c5: 'Suhbat: «Bu qanday chalindi — tez yoki sekin? baland yoki past?», «Bu cholgʻu qanday chalinadi?», «Kuy nima?» kabi savollar.'
};
export const CRIT_DESC = {
  c1: {
    3: '4–5 ta cholgʻuni ovozidan mustaqil taniydi va nomini toʻgʻri aytadi.',
    2: '2–3 ta cholgʻuni taniydi yoki faqat rasm koʻrsatilganda topadi.',
    1: 'Koʻpi bilan 1 ta cholgʻuni taniydi, javoblari tasodifiy.'
  },
  c2: {
    3: '4 ta parchaning hammasini toʻgʻri ajratadi va sababini aytadi (cholgʻu, ohang, til).',
    2: '3 ta parchani toʻgʻri ajratadi yoki sababini tushuntira olmaydi.',
    1: 'Koʻpi bilan 2 ta parchani ajratadi (tasodif darajasida).'
  },
  c3: {
    3: 'Har uchala kuy kayfiyatini aniqlaydi va soʻz yoki harakat bilan ifodalaydi.',
    2: 'Faqat qarama-qarshi kayfiyatlarni (quvnoq — gʻamgin) ajratadi.',
    1: 'Kayfiyatni aniqlay olmaydi yoki har doim bir xil javob beradi.'
  },
  c4: {
    3: '8 zarbli ritmni xatosiz, tempni saqlab takrorlaydi.',
    2: '4–6 zarbli ritmni takrorlaydi yoki uzunrogʻida 1–2 xato qiladi.',
    1: '4 zarbli ritmni ham takrorlay olmaydi, zarblar tartibsiz.'
  },
  c5: {
    3: '5 va undan ortiq atamani (kuy, ritm, tez/sekin, baland/past, cholgʻu nomlari) oʻzi toʻgʻri ishlatadi.',
    2: 'Atamalarni eshitganda tushunadi, lekin oʻzi 2–4 tasini ishlatadi.',
    1: 'Atamalarni bilmaydi yoki koʻpi bilan bittasini ishlatadi.'
  }
};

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
  tf: 'Toʻgʻri yoki notoʻgʻri',
  inst: 'Qaysi cholgʻu? (11 cholgʻu)',
  echo: 'Kuyni takrorla (aks-sado)',
  note: 'Notani top',
  cmp: 'Qaysi biri? (baland/past, tez/sekin…)',
  beat: 'Zarbni ushla (shart: N ta zarb)',
  play: 'Kuyni chal (shart: xatolar soni)',
  blitz: 'Blits: vaqt bilan cholgʻu topish'
};
// Zamonaviy sayohatlardagi cholgʻular (src/lib/instruments.js INST kalitlari bilan bir xil)
export const INST_ALL = {
  dutor: 'Dutor', rubob: 'Rubob', tanbur: 'Tanbur', gijjak: 'Gʻijjak', chang: 'Chang', nay: 'Nay', qoshnay: 'Qoʻshnay', surnay: 'Surnay',
  karnay: 'Karnay', doira: 'Doira', nogora: 'Nogʻora', sato: 'Sato', changovuz: 'Changʻovuz', qayroq: 'Qayroq',
  fortepiano: 'Fortepiano', sintezator: 'Sintezator', akkordeon: 'Akkordeon', gitara: 'Gitara', elektrogitara: 'Elektrogitara', arfa: 'Arfa',
  skripka: 'Skripka', fleyta: 'Fleyta', klarnet: 'Klarnet', saksofon: 'Saksofon', truba: 'Truba', ksilofon: 'Ksilofon', baraban: 'Baraban qurilmasi',
  alt: 'Alt', violonchel: 'Violonchel', kontrabas: 'Kontrabas', basgitara: 'Bas-gitara', ukulele: 'Ukulele', organ: 'Organ', pikkolo: 'Pikkolo',
  goboy: 'Goboy', fagot: 'Fagot', garmonika: 'Lab garmonikasi', valtorna: 'Valtorna', trombon: 'Trombon', tuba: 'Tuba', marimba: 'Marimba',
  glokenshpil: 'Glokenshpil', qongiroqlar: 'Orkestr qoʻngʻiroqlari', timpani: 'Litavra', uchburchak: 'Uchburchak', tamburin: 'Tamburin',
  konga: 'Konga', marakas: 'Marakas', kastanyet: 'Kastanyet', gong: 'Gong'
};
// «Kuyni chal» va «Qaysi biri?» uchun kuy chala oladigan cholgʻular (src/lib/ranges.js RANGES da bor)
export const PLAY_INST = ['fortepiano', 'sintezator', 'organ', 'akkordeon', 'gitara', 'elektrogitara', 'basgitara', 'ukulele', 'arfa', 'skripka', 'alt',
  'violonchel', 'fleyta', 'klarnet', 'saksofon', 'truba', 'ksilofon', 'marimba', 'dutor', 'rubob', 'tanbur', 'chang', 'nay', 'gijjak'];
// «Zarbni ushla» uchun zarbli cholgʻular
export const BEAT_INST = ['doira', 'nogora', 'baraban', 'tamburin', 'konga'];
// «Qaysi biri?» savollari: kalit → [nima soʻraladi, tugma yorligʻi]
export const CMP_K = { high: 'balandroq', low: 'pastroq', fast: 'tezroq', slow: 'sekinroq', loud: 'kuchliroq', long: 'uzunroq' };
// Topshiriqdan oʻrganish sahifasiga havola («Avval oʻrganing»): faqat ilova ichidagi oʻrganish boʻlimlari
export const LEARN_RE = /^#(chal|djmaktab|uskuna|uskunalar|organish|mavzu|ustaxona)(-[a-z0-9]+){0,3}$/;
/** «Kuyni chal» topshirigʻi uchun dars havolasi */
export const learnOf = t => t.learn || (t.type === 'play' ? `#chal-${t.inst}-${t.song}` : '');
/** «Zarbni ushla»: shart bajarilishi uchun kerakli zarblar soni (10 × 0,7 = 7, kasr xatosiz) */
export const beatNeed = t => Math.ceil(t.n * t.need - 1e-9);
/** Topshiriq sharti (bolaga koʻrsatiladi) */
export function taskGoal(t) {
  if (!t) return '';
  if (t.type === 'cmp') return `${t.n} ta savoldan kamida ${t.need} tasini toping`;
  if (t.type === 'beat') return `${t.n} ta zarbdan kamida ${beatNeed(t)} tasini oʻz vaqtida bosing`;
  if (t.type === 'play') return t.miss ? `koʻpi bilan ${t.miss} ta xato qiling` : 'birorta ham xatosiz chaling';
  if (t.type === 'blitz') return `har bir savolga ${t.sec} soniya; ${t.items.length} tadan kamida ${t.need} tasini toping`;
  return '';
}
// «Uskunalar» boʻlimidagi 11 ta cholgʻu (src/lib/instruments.js bilan bir xil kalitlar)
export const INST_NAME = {
  dutor: 'Dutor', rubob: 'Rubob', tanbur: 'Tanbur', gijjak: 'Gʻijjak', chang: 'Chang', nay: 'Nay',
  qoshnay: 'Qoʻshnay', surnay: 'Surnay', karnay: 'Karnay', doira: 'Doira', nogora: 'Nogʻora'
};
// «Kuyni takrorla» uchun kuy chala oladigan cholgʻular
export const ECHO_INST = ['dutor', 'rubob', 'tanbur', 'gijjak', 'chang', 'nay', 'qoshnay', 'surnay'];
export const NOTE_NAME = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'Lya', 'Si', 'Do²'];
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
  if (t.type === 'inst') return q + ' ' + (t.opts || []).map((o, i) => `${ORD[i] || i + 1}: ${INST_NAME[o] || o}.`).join(' ');
  if (t.type === 'echo') return q + '. Kuyni tinglang va rangli tugmalar bilan xuddi shunday chaling.';
  if (t.type === 'note') return q + '. Nota yoʻlidagi notaga qarang va uning nomini bosing.';
  if (t.type === 'cmp') return `${q}. Ikkita ovozni tinglang va qaysi biri ${CMP_K[t.k] || ''} ekanini toping. Shart: ${taskGoal(t)}.`;
  if (t.type === 'beat') return `${q}. Avval toʻrtta sanoq yangraydi, soʻng har bir zarbda katta tugmani bosing. Shart: ${taskGoal(t)}.`;
  if (t.type === 'play') return `${q}. Yonib turgan notani toping va bosing. Shart: ${taskGoal(t)}.`;
  if (t.type === 'blitz') return `${q}. Tez boʻling! Shart: ${taskGoal(t)}.`;
  return q + '. Avval naqshni tinglang, soʻng takrorlang.';
}

// Topshiriq qaysi etnomadaniy mezonni (CRIT) rivojlantiradi. Topshiriqda "c" boʻlsa, oʻsha ustun.
const MOOD = ['alla', 'raqs', 'tantana'], STYLE = ['xalq', 'zamonaviy'];
export function taskCrit(t) {
  if (!t) return 'c5';
  if (/^c[1-5]$/.test(t.c || '')) return t.c;
  if (t.type === 'rhythm' || t.type === 'echo' || t.type === 'beat' || t.type === 'play') return 'c4';
  if (t.type === 'inst' || t.type === 'blitz') return 'c1';
  if (t.type === 'cmp') return 'c5';
  if (t.type === 'note') return 'c5';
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
  if (t && typeof x.learn === 'string' && x.learn.length <= 50 && LEARN_RE.test(x.learn)) t.learn = x.learn;
  return t;
}
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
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
  if (type === 'inst') {
    // s — chalinadigan cholgʻu (toʻgʻri javob), opts — 2–4 ta takrorlanmaydigan variant (s ham ichida)
    if (!INST_NAME[x.s]) return null;
    const opts = [...new Set((Array.isArray(x.opts) ? x.opts : []).map(String).filter(k => INST_NAME[k]))].slice(0, 4);
    if (!opts.includes(x.s)) { if (opts.length >= 4) opts.pop(); opts.push(x.s); }
    return opts.length >= 2 ? { type: 'inst', q, s: x.s, opts } : null;
  }
  const degs = (v, max) => (Array.isArray(v) ? v : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 7).slice(0, max);
  if (type === 'echo') {
    const notes = degs(x.notes, 6);
    if (notes.length < 2) return null;
    return { type: 'echo', q, inst: ECHO_INST.includes(x.inst) ? x.inst : 'dutor', notes };
  }
  if (type === 'note') {
    const notes = degs(x.notes, 5);
    return notes.length ? { type: 'note', q, notes } : null;
  }
  if (type === 'cmp') {
    if (!CMP_K[x.k]) return null;
    const n = int(x.n, 3, 6, 4);
    return { type: 'cmp', q, k: x.k, n, need: int(x.need, 1, n, n - 1), inst: PLAY_INST.includes(x.inst) ? x.inst : 'fortepiano' };
  }
  if (type === 'beat') {
    const need = Math.round(Math.max(0.5, Math.min(1, Number(x.need) || 0.75)) * 20) / 20;
    return { type: 'beat', q, bpm: int(x.bpm, 60, 140, 90), n: int(x.n, 4, 16, 8), need, inst: BEAT_INST.includes(x.inst) ? x.inst : 'doira' };
  }
  if (type === 'play') {
    if (!PLAY_INST.includes(x.inst) || !/^[a-z0-9]{2,20}$/.test(String(x.song || ''))) return null;
    return { type: 'play', q, inst: x.inst, song: x.song, len: int(x.len, 3, 12, 6), miss: int(x.miss, 0, 5, 2) };
  }
  if (type === 'blitz') {
    const items = [...new Set((Array.isArray(x.items) ? x.items : []).map(String).filter(k => INST_ALL[k]))].slice(0, 8);
    if (items.length < 3) return null;
    return { type: 'blitz', q, items, sec: int(x.sec, 3, 15, 8), need: int(x.need, 1, items.length, Math.ceil(items.length * 0.6)) };
  }
  return null;
}

/* ---------- Sayohatlar (xaritalar) ---------- */
// asosiy — pilot tadqiqotidagi birinchi xarita (statistika va murabbiy shu xarita boʻyicha).
// Qolganlari — qoʻshimcha sayohatlar: har birining oʻz bekatlari (stations.map) va manzarasi bor.
export const MAPS = [
  { id: 'asosiy', n: 'Musiqiy ertaklar olami', hero: 'aziza', color: '#0f8b8d', scene: 'saroy',
    d: 'Bekatlarni birma-bir oʻting, topshiriqlarni bajaring va sehrli konvertlarni yigʻing. Har bir konvertda mozaikaning bir boʻlagi bor!' },
  { id: 'maqom', n: 'Maqomlar saroyi', hero: 'bobo', color: '#7b3fa0', scene: 'gumbaz', sky: ['#c9b6f2', '#f3ecff'], hill: ['#b89ad8', '#9a78c4'],
    d: 'Xalqimizning eng qadimiy va ulugʻvor kuylari — maqomlar bilan tanishamiz.',
    w: 'Assalomu alaykum! Men Ali boboman. Maqomlar saroyiga xush kelibsiz! Bu yerda eng qadimiy va goʻzal kuylar yashaydi.' },
  { id: 'qoshiq', n: 'Xalq qoʻshiqlari qishlogʻi', hero: 'zumrad', color: '#3a9d4a', scene: 'qishloq', sky: ['#a8e0f5', '#f0fbff'], hill: ['#9bd66f', '#74bd52'],
    d: 'Alla, mehnat, oʻyin va toʻy qoʻshiqlari — har bir ishning oʻz qoʻshigʻi bor.',
    w: 'Salom! Men Zumradman. Qishlogʻimizda har bir ish va har bir bayramning oʻz qoʻshigʻi bor!' },
  { id: 'cholgu', n: 'Cholgʻular vodiysi', hero: 'usta', color: '#b5651d', scene: 'tog', sky: ['#ffd9a8', '#fff4e3'], hill: ['#d7b27a', '#bf9258'],
    d: 'Torli, kamonli, puflama va zarbli cholgʻular oilasiga mehmonga boramiz.',
    w: 'Assalomu alaykum! Men ustaman. Vodiyimizda har bir cholgʻu oilasi alohida qishloqda yashaydi. Keling, mehmonga boramiz!' },
  { id: 'bayram', n: 'Bayram kuylari', hero: 'dehqon', color: '#d7263d', scene: 'bayroq', sky: ['#ffc9d2', '#fff1f3'], hill: ['#8fce6a', '#6cb84f'],
    d: 'Navroʻz, Mustaqillik, Yangi yil va bolalar bayramining quvnoq kuylari.',
    w: 'Assalomu alaykum, bolajonlar! Men Dehqon boboman. Yil boʻyi bayramlar koʻp — har birining oʻz qoʻshigʻi va kuyi bor!' },
  { id: 'raqs', n: 'Raqs va ritm oroli', hero: 'chol', color: '#e94f8a', scene: 'orol', sky: ['#9fe3e0', '#effffd'], hill: ['#f2d58a', '#e6be62'],
    d: 'Lazgi, qarsaklar va doira usullari: ritmni his qilib, raqsga tushamiz.',
    w: 'Salom, doʻstlar! Raqs va ritm oroliga xush kelibsiz! Bu yerda hamma narsa ritmda yashaydi.' },
  // 5-bosqich (2026-12): zamonaviy sayohatlar — topshiriqlar «Oʻrganish» darslariga bogʻlangan
  { id: 'kosmos', n: 'Kosmik musiqa stansiyasi', hero: 'zumrad', color: '#3949ab', scene: 'kosmos', sky: ['#c5cbf5', '#f1f2ff'], hill: ['#a9b1e6', '#8c95d6'],
    d: 'Sintezator, elektron ovozlar va DJ pulti: kosmosda musiqa qanday yangraydi?',
    w: 'Salom, kosmonavtlar! Men Zumradman. Raketamiz musiqa bilan uchadi — har bir bekatda shartni bajaring!' },
  { id: 'orkestr', n: 'Simfonik orkestr shahri', hero: 'bobo', color: '#8d3b2f', scene: 'zal', sky: ['#f5d6c6', '#fff5ef'], hill: ['#d9b08c', '#c4956c'],
    d: 'Torli, yogʻoch va mis puflama, zarbli cholgʻular — katta orkestrning toʻrt oilasi.',
    w: 'Assalomu alaykum! Men Ali boboman. Orkestr shahrida yuzlab musiqachi yashaydi. Keling, har bir koʻchasiga kiramiz!' },
  { id: 'sahna', n: 'Yulduzlar sahnasi', hero: 'aziza', color: '#c2185b', scene: 'sahna', sky: ['#f8c6dc', '#fff0f7'], hill: ['#e3a3c4', '#cf86ad'],
    d: 'Gitara, baraban, saksofon va pop qoʻshiqlar: zamonaviy sahnada chiqish qilamiz!',
    w: 'Salom, yulduzchalar! Men Azizaman. Bugun katta sahnada konsert beramiz. Har bir bekatda mashq qilamiz!' }
];
export const MAP = Object.fromEntries(MAPS.map(m => [m.id, m]));
export const mapOf = s => (s && MAP[s.map] ? s.map : 'asosiy');

const st = (map, id, ord, title, hero, icon, color, speech, tasks) => ({ id, map, ord, title, hero, icon, color, active: true, speech, tasks });
const Q = (q, opts, a, s, icons) => ({ type: 'quiz', q, opts, a, ...(s ? { s } : {}), ...(icons ? { icons } : {}) });
const I = (q, s, opts) => ({ type: 'inst', q, s, opts });
const E = (q, inst, notes) => ({ type: 'echo', q, inst, notes });
const N = (q, notes) => ({ type: 'note', q, notes });
const R = (q, p) => ({ type: 'rhythm', q, p });
const TF = (q, a, s, c) => ({ type: 'tf', q, a, ...(s ? { s } : {}), ...(c ? { c } : {}) });
const C = (q, k, n, need, inst = 'fortepiano') => ({ type: 'cmp', q, k, n, need, inst });
const B = (q, bpm, n, need, inst) => ({ type: 'beat', q, bpm, n, need, inst });
const P = (q, inst, song, len, miss) => ({ type: 'play', q, inst, song, len, miss });
const BZ = (q, items, sec, need) => ({ type: 'blitz', q, items, sec, need });
const L = (t, learn) => ({ ...t, learn });

// Qoʻshimcha sayohatlarning namunaviy bekatlari (seed: 20261217000000_maps.sql, scripts/gen-maps.mjs)
export const DEF_MAPS = [
  // ---------- Maqomlar saroyi ----------
  st('maqom', 'maqom-darvoza', 1, 'Saroy darvozasi', 'bobo', 'nota', '#7b3fa0',
    ['Maqom — xalqimizning eng qadimiy va murakkab kuylari.', 'Maqomni hofiz kuylaydi, sozandalar esa tanbur, dutor, gʻijjak, nay va doira chaladi.', 'Keling, saroy darvozasini birga ochamiz!'],
    [Q('Maqomni kim kuylaydi?', ['Hofiz', 'Oshpaz', 'Duradgor'], 0),
      I('Maqomlarda koʻp chalinadigan uzun dastali cholgʻu qaysi? Tinglang!', 'tanbur', ['tanbur', 'karnay', 'nogora']),
      TF('«Shashmaqom» — oltita maqom degani.', true, null, 'c5'),
      Q('«Shash» soʻzi nechani bildiradi?', ['Uch', 'Olti', 'Oʻn'], 1)]),
  st('maqom', 'maqom-sozanda', 2, 'Sozandalar xonasi', 'usta', 'dutor', '#2f5fb3',
    ['Bu xonada sozandalar mashq qilyapti.', 'Har bir cholgʻuning oʻz ovozi bor. Ularni tinglab taniymiz!'],
    [I('Qaysi cholgʻu chalyapti?', 'gijjak', ['gijjak', 'doira', 'surnay']),
      I('Bu qaysi cholgʻu?', 'dutor', ['chang', 'dutor', 'nay']),
      I('Tinglang, bu-chi?', 'nay', ['tanbur', 'doira', 'nay']),
      { type: 'match', q: 'Ovozi bir xil kartochkalarni top', items: ['dutor', 'doira', 'nay', 'rubob'] },
      { type: 'seq', q: 'Sozandalar qaysi tartibda chaldi?', items: ['dutor', 'nay', 'doira'] }]),
  st('maqom', 'maqom-usul', 3, 'Doira usullari', 'bobo', 'doira', '#d7263d',
    ['Maqom ijrosida doirachi usul chaladi. Usul — bu takrorlanib turadigan ritm.', 'Doirachi «bum» va «tak» zarblarini navbatma-navbat uradi. Keling, biz ham qarsak bilan usul chalamiz!'],
    [R('Usulni qarsak bilan takrorlang', 'q q Q'),
      R('Endi uzunroq usul', 'Q q q Q'),
      R('Qarsak va depsinish bilan', 'q d q d Q'),
      TF('Usul — bu takrorlanib turadigan ritm.', true, null, 'c4'),
      Q('Doira qanday chalinadi?', ['Puflab', 'Urib', 'Kamon bilan'], 1, 'doira')]),
  st('maqom', 'maqom-hofiz', 4, 'Hofizlar bazmi', 'aziza', 'qongiroq', '#e0a419',
    ['Hofiz maqomni baland va chiroyli ovozda kuylaydi, sozandalar unga joʻr boʻladi.', 'Kuyni diqqat bilan tinglang va xuddi shunday chalib koʻring!'],
    [E('Dutor kuyini takrorlang', 'dutor', [0, 2, 4, 2]),
      E('Gʻijjak kuyini takrorlang', 'gijjak', [4, 3, 2, 1, 0]),
      N('Notalarni toping', [2, 4, 7]),
      Q('Bu kuy qanday yangrayapti?', ['Tantanali, ulugʻvor', 'Quvnoq oʻyin kuyi', 'Sokin alla'], 0, 'tantana')]),
  st('maqom', 'maqom-oltita', 5, 'Olti maqom', 'bobo', 'sandiq', '#7b3fa0',
    ['Shashmaqomda oltita maqom bor: Buzruk, Rost, Navo, Dugoh, Segoh va Iroq.', 'Bu buyuk merosni butun dunyo qadrlaydi — u YUNESKO roʻyxatiga kiritilgan.'],
    [Q('Qaysi biri maqom nomi?', ['Rost', 'Lazgi', 'Alla'], 0),
      Q('Shashmaqomda nechta maqom bor?', ['Ikkita', 'Oltita', 'Oʻnta'], 1),
      E('Tanbur kuyini takrorlang', 'tanbur', [0, 2, 4]),
      N('Bu qaysi nota?', [0, 4, 2]),
      TF('Maqomlarni faqat karnayda chalishadi.', false, null, 'c5')]),

  // ---------- Xalq qoʻshiqlari qishlogʻi ----------
  st('qoshiq', 'qoshiq-beshik', 1, 'Beshik yonida', 'zumrad', 'qongiroq', '#e94f8a',
    ['Onajon chaqaloqni beshikda tebratib, mayin qoʻshiq aytadi. Bu — alla.', 'Alla — biz eng birinchi eshitadigan qoʻshiq.'],
    [Q('Bu qanday kuy?', ['Alla', 'Marsh', 'Raqs kuyi'], 0, 'alla'),
      Q('Alla qachon aytiladi?', ['Bolani uxlatayotganda', 'Bayram saylida', 'Sport musobaqasida'], 0),
      TF('Tinglang! Bu kuy alla kabi sokin.', false, 'raqs', 'c3'),
      E('Alla kuyini takrorlang', 'dutor', [4, 4, 3, 2])]),
  st('qoshiq', 'qoshiq-dala', 2, 'Dala qoʻshiqlari', 'dehqon', 'ketmon', '#8a4b20',
    ['Dehqonlar yer haydaganda va hosil yigʻganda qoʻshiq aytgan. Qoʻshiq ishni yengillashtiradi!', 'Bunday qoʻshiqlar mehnat qoʻshiqlari deyiladi.'],
    [Q('Ish paytida aytiladigan qoʻshiqlar nima deyiladi?', ['Mehnat qoʻshiqlari', 'Allalar', 'Marshlar'], 0),
      { type: 'sort', q: 'Faqat cholgʻu tovushlarini tanla', items: [{ s: 'dutor', l: 'Dutor', ok: true }, { s: 'ketmon', l: 'Ketmon', ok: false }, { s: 'nay', l: 'Nay', ok: true }, { s: 'eshak', l: 'Eshak', ok: false }, { s: 'doira', l: 'Doira', ok: true }, { s: 'yomgir', l: 'Yomgʻir', ok: false }] },
      R('Ketmon ritmida qarsak chaling', 'Q Q q q Q'),
      TF('«Sust xotin» — yomgʻir chaqiradigan xalq qoʻshigʻi.', true, null, 'c5')]),
  st('qoshiq', 'qoshiq-oyin', 3, 'Bolalar oʻyinlari', 'aziza', 'tarvuz', '#0f8b8d',
    ['Bolalar oʻynayotganda ham qoʻshiq aytadi: «Oq terakmi, koʻk terak, bizdan sizga kim kerak?»', 'Oʻyin qoʻshiqlarida ritm juda muhim. Qani, birga chalamiz!'],
    [R('«Oq terakmi, koʻk terak» ritmini chaling', 'q q q q Q'),
      Q('«Oq terakmi, koʻk terak» — bu qanday qoʻshiq?', ['Oʻyin qoʻshigʻi', 'Alla', 'Maqom'], 0),
      Q('Bu kuyga nima qilish mumkin?', ['Oʻynab, raqsga tushish', 'Uxlash', 'Jim oʻtirish'], 0, 'raqs'),
      { type: 'match', q: 'Ovozi bir xil kartochkalarni top', items: ['qongiroq', 'doira', 'nay'] }]),
  st('qoshiq', 'qoshiq-bahor', 4, 'Boychechak', 'zumrad', 'nota', '#3a9d4a',
    ['Erta bahorda birinchi boʻlib boychechak gullaydi.', 'Bolalar boychechak terib, uyma-uy yurib «Boychechak» qoʻshigʻini aytadi va bahor kelganini xabar qiladi.'],
    [Q('Boychechak qachon gullaydi?', ['Erta bahorda', 'Yozda', 'Kuzda'], 0),
      R('Bahor qoʻshigʻi ritmini chaling', 'q q Q q q Q'),
      E('Nay kuyini takrorlang', 'nay', [4, 5, 4, 2]),
      TF('«Boychechak» — qishki qoʻshiq.', false, null, 'c5')]),
  st('qoshiq', 'qoshiq-toy', 5, 'Toʻy qoʻshiqlari', 'zumrad', 'karnay', '#d7263d',
    ['Qishloqda toʻy! Kelinni kuzatishda «Yor-yor» qoʻshigʻi aytiladi.', 'Toʻy karnay-surnay sadosi bilan boshlanadi.'],
    [Q('Kelinni kuzatishda qaysi qoʻshiq aytiladi?', ['Yor-yor', 'Alla', 'Boychechak'], 0),
      I('Toʻyda chalinadigan baland ovozli cholgʻuni toping', 'surnay', ['gijjak', 'surnay', 'chang']),
      Q('Bu kuy qanday?', ['Tantanali, bayramona', 'Gʻamgin', 'Sokin alla'], 0, 'tantana'),
      Q('Bu xalq kuyimi yoki zamonaviy?', ['Xalq kuyi', 'Zamonaviy kuy'], 0, 'xalq'),
      { type: 'seq', q: 'Toʻyda cholgʻular qaysi tartibda chaldi?', items: ['karnay', 'doira', 'nay'] }]),

  // ---------- Cholgʻular vodiysi ----------
  st('cholgu', 'cholgu-tor', 1, 'Torlar qishlogʻi', 'usta', 'dutor', '#a35d27',
    ['Bu qishloqda torli cholgʻular yashaydi: dutor, rubob, tanbur.', 'Ularning torlarini barmoq, noxun yoki mediator bilan chertib chalishadi.'],
    [I('Qaysi cholgʻu chalyapti?', 'rubob', ['rubob', 'nay', 'nogora']),
      I('Bu-chi?', 'tanbur', ['surnay', 'tanbur', 'doira']),
      Q('Dutorning nechta tori bor?', ['Ikkita', 'Beshta', 'Oʻnta'], 0),
      E('Dutorda chalib koʻring', 'dutor', [0, 2, 4]),
      TF('Rubob torlari chertib chalinadi.', true, null, 'c5')]),
  st('cholgu', 'cholgu-kamon', 2, 'Kamon va choʻpcha', 'zumrad', 'rubob', '#6d4c41',
    ['Gʻijjak kamon bilan chalinadi — u xuddi qoʻshiq aytayotgandek kuylaydi.', 'Changning torlariga esa ikkita yengil choʻpcha bilan urib chalishadi.'],
    [I('Qaysi cholgʻu chalyapti?', 'gijjak', ['karnay', 'doira', 'gijjak']),
      I('Bu qaysi cholgʻu?', 'chang', ['chang', 'nogora', 'qoshnay']),
      Q('Gʻijjak nima bilan chalinadi?', ['Kamon bilan', 'Puflab', 'Qoʻl bilan urib'], 0),
      Q('Chang torlariga nima bilan urishadi?', ['Choʻpchalar bilan', 'Kamon bilan', 'Oyoq bilan'], 0),
      E('Changda chalib koʻring', 'chang', [0, 1, 2, 3])]),
  st('cholgu', 'cholgu-puf', 3, 'Shamol qishlogʻi', 'bobo', 'nay', '#c9a063',
    ['Bu qishloqda puflama cholgʻular yashaydi: nay, qoʻshnay, surnay va karnay.', 'Ular havo puflanganda kuylaydi!'],
    [I('Qaysi cholgʻu chalyapti?', 'karnay', ['rubob', 'karnay', 'chang']),
      I('Bu-chi?', 'qoshnay', ['qoshnay', 'dutor', 'doira']),
      Q('Qaysi cholgʻu eng uzun — ikki metrdan ham uzun?', ['Karnay', 'Nay', 'Qoʻshnay'], 0),
      Q('Qoʻshnay nega shunday ataladi?', ['Ikkita nay qoʻshilgan', 'Juda qisqa', 'Qoʻshiq aytadi'], 0),
      E('Nayda chalib koʻring', 'nay', [2, 3, 4, 2])]),
  st('cholgu', 'cholgu-zarb', 4, 'Zarb qishlogʻi', 'dehqon', 'doira', '#c0392b',
    ['Zarbli cholgʻular — doira va nogʻora. Ular ritmni ushlab turadi.', 'Doiraning oʻrtasiga ursangiz «bum», chetiga ursangiz «tak» eshitiladi.'],
    [I('Qaysi cholgʻu chalyapti?', 'nogora', ['nogora', 'nay', 'gijjak']),
      I('Bu-chi?', 'doira', ['tanbur', 'surnay', 'doira']),
      R('Doira usulini qarsak bilan chaling', 'Q q q Q'),
      Q('Nogʻora qanday boʻladi?', ['Juft — kattasi va kichigi', 'Faqat bitta', 'Oʻnta'], 0),
      TF('Doira — puflama cholgʻu.', false, null, 'c5')]),
  st('cholgu', 'cholgu-ansambl', 5, 'Katta ansambl', 'usta', 'karnay', '#2f5fb3',
    ['Hamma cholgʻular birga chalsa — ansambl boʻladi!', 'Ularni ovozidan va oilasidan taniy olasizmi?'],
    [{ type: 'match', q: 'Ovozi bir xil kartochkalarni top', items: ['dutor', 'rubob', 'doira', 'nay', 'karnay'] },
      { type: 'seq', q: 'Cholgʻular qaysi tartibda chaldi?', items: ['rubob', 'karnay', 'qongiroq', 'doira'] },
      Q('Nay qaysi oilaga kiradi?', ['Puflama', 'Torli', 'Zarbli'], 0),
      Q('Rubob qaysi oilaga kiradi?', ['Puflama', 'Torli', 'Zarbli'], 1),
      Q('Doira qaysi oilaga kiradi?', ['Puflama', 'Torli', 'Zarbli'], 2)]),

  // ---------- Bayram kuylari ----------
  st('bayram', 'bayram-navroz', 1, 'Navroʻz sayli', 'dehqon', 'tarvuz', '#3a9d4a',
    ['Navroʻz — bahor bayrami. U 21-martda nishonlanadi.', 'Navroʻzda qozonda tun boʻyi sumalak pishiriladi, odamlar sayilga chiqadi!'],
    [Q('Navroʻz qaysi fasl bayrami?', ['Bahor', 'Qish', 'Kuz'], 0),
      Q('Navroʻzda qaysi taom pishiriladi?', ['Sumalak', 'Muzqaymoq', 'Tort'], 0),
      TF('Navroʻz 21-martda nishonlanadi.', true, null, 'c5'),
      R('Sayil ritmini chaling', 'q q Q q q Q')]),
  st('bayram', 'bayram-sayil', 2, 'Karnay-surnay', 'usta', 'karnay', '#d4a017',
    ['Bayram sayli karnay-surnay sadosi bilan boshlanadi!', 'Nogʻora va doira ham joʻr boʻladi. Ovozlarni tinglang!'],
    [Q('Sayilni qaysi cholgʻu boshlab berdi?', ['Karnay', 'Nay', 'Dutor'], 0, 'karnay', ['karnay', 'nay', 'dutor']),
      I('Karnayga joʻr boʻladigan cholgʻuni toping', 'surnay', ['dutor', 'surnay', 'chang']),
      { type: 'seq', q: 'Sayilda cholgʻular qaysi tartibda chaldi?', items: ['karnay', 'doira', 'qongiroq'] },
      Q('Bayram kuyi qanday yangraydi?', ['Tantanali, quvnoq', 'Gʻamgin', 'Sokin'], 0, 'tantana')]),
  st('bayram', 'bayram-mustaqillik', 3, 'Mustaqillik bayrami', 'aziza', 'qongiroq', '#2f5fb3',
    ['1-sentabr — Mustaqillik kuni. Bu kuni butun yurt bayram qiladi.', 'Bayramda xalq kuylari ham, zamonaviy qoʻshiqlar ham yangraydi.'],
    [Q('Mustaqillik kuni qachon nishonlanadi?', ['1-sentabr', '1-yanvar', '1-iyun'], 0),
      Q('Bu kuy xalq kuyimi yoki zamonaviy?', ['Xalq kuyi', 'Zamonaviy kuy'], 1, 'zamonaviy'),
      Q('Bu-chi?', ['Xalq kuyi', 'Zamonaviy kuy'], 0, 'xalq'),
      TF('Tinglang! Bu kuy tantanali.', true, 'tantana', 'c3')]),
  st('bayram', 'bayram-yangiyil', 4, 'Yangi yil archasi', 'zumrad', 'qongiroq', '#0f8b8d',
    ['Qishda Yangi yil keladi. Archa yonida qoʻngʻiroqchalar jiringlaydi!', 'Keling, archa atrofida kuy chalamiz.'],
    [Q('Qaysi tovush jiringlayapti?', ['Qoʻngʻiroqcha', 'Doira', 'Karnay'], 0, 'qongiroq', ['qongiroq', 'doira', 'karnay']),
      E('Archa kuyini chang bilan takrorlang', 'chang', [4, 2, 4, 2]),
      N('Archa notalarini toping', [0, 2, 4]),
      { type: 'match', q: 'Ovozi bir xil kartochkalarni top', items: ['qongiroq', 'karnay', 'doira'] }]),
  st('bayram', 'bayram-bolalar', 5, 'Bolalar bayrami', 'chol', 'nota', '#e94f8a',
    ['1-iyun — Xalqaro bolalarni himoya qilish kuni. Bu kuni bolalar qoʻshiq aytib, oʻynab-kuladi!', 'Keling, oʻz kuyimizni chalamiz!'],
    [E('Rubobda bayram kuyini chaling', 'rubob', [0, 2, 4]),
      N('Notalarni toping', [0, 1, 2, 3]),
      R('Quvnoq ritmni chaling', 'q q q q Q'),
      Q('Bu kuy bayramga mosmi?', ['Ha, quvnoq', 'Yoʻq, juda gʻamgin'], 0, 'raqs')]),

  // ---------- Raqs va ritm oroli ----------
  st('raqs', 'raqs-lazgi', 1, 'Lazgi', 'zumrad', 'doira', '#e94f8a',
    ['Lazgi — Xorazmning quvnoq raqsi. U sekin boshlanib, borgan sari tezlashadi!', 'Lazgi ham YUNESKO roʻyxatiga kiritilgan.'],
    [Q('Lazgi qaysi viloyatning raqsi?', ['Xorazm', 'Toshkent', 'Samarqand'], 0),
      TF('Lazgi sekin boshlanib, tezlashib boradi.', true, null, 'c5'),
      R('Lazgi ritmini chaling', 'q q Q q q Q'),
      Q('Bu kuyga qanday harakat qilamiz?', ['Raqsga tushamiz', 'Uxlaymiz', 'Jim turamiz'], 0, 'raqs')]),
  st('raqs', 'raqs-qarsak', 2, 'Qarsaklar sohili', 'chol', 'nota', '#0f8b8d',
    ['Ritm — bu musiqaning yurak urishi. Qarsak va depsinish bilan uni his qilamiz.', 'Qisqa va uzun zarblarni farqlang!'],
    [R('Qarsak chaling', 'q q Q'),
      R('Endi oyoqlar bilan', 'd d D'),
      R('Qarsak va depsinish navbatma-navbat', 'q d q d'),
      R('Uzunroq ritm', 'Q Q q q Q'),
      TF('Uzun qarsak qisqa qarsakdan uzoqroq yangraydi.', true, null, 'c4')]),
  st('raqs', 'raqs-doira', 3, 'Doirachi chodiri', 'bobo', 'doira', '#d7263d',
    ['Raqs doirasiz boʻlmaydi! Doirachi usul chaladi, raqqosa esa shu usulga raqs tushadi.', 'Avval tinglang, keyin takrorlang!'],
    [Q('Bu qaysi cholgʻu?', ['Doira', 'Dutor', 'Nay'], 0, 'doira', ['doira', 'dutor', 'nay']),
      R('Doira usulini takrorlang', 'Q q q Q'),
      I('Doiraga oʻxshash yana bir zarbli cholgʻuni toping', 'nogora', ['nogora', 'tanbur', 'nay']),
      Q('Raqsga kim tushadi?', ['Raqqosa', 'Hofiz', 'Dirijyor'], 0),
      { type: 'seq', q: 'Cholgʻular qaysi tartibda chaldi?', items: ['doira', 'qongiroq', 'karnay'] }]),
  st('raqs', 'raqs-tez', 4, 'Tez va sekin', 'aziza', 'ari', '#e0a419',
    ['Kuy tez ham, sekin ham boʻladi. Tez kuyga sakrab, sekin kuyga silliq harakat qilamiz.', 'Tinglang va kuyning xarakterini toping!'],
    [Q('Bu kuy tezmi yoki sekinmi?', ['Tez, quvnoq', 'Sekin, mayin'], 0, 'raqs'),
      Q('Bu-chi?', ['Tez, quvnoq', 'Sekin, mayin'], 1, 'alla'),
      E('Rubob kuyini takrorlang', 'rubob', [0, 2, 4, 2, 0]),
      N('Raqs kuyi notalarini toping', [4, 2]),
      TF('Bu kuy alla kabi sekin va mayin.', false, 'tantana', 'c3')]),
  st('raqs', 'raqs-konsert', 5, 'Katta konsert', 'aziza', 'karnay', '#7b3fa0',
    ['Mana, orolning katta konserti! Hamma raqs tushadi va qoʻshiq aytadi.', 'Oxirgi sinovlarni bajaring!'],
    [{ type: 'seq', q: 'Cholgʻular qaysi tartibda chaldi?', items: ['doira', 'nay', 'dutor', 'karnay'] },
      R('Konsert ritmini chaling', 'q q d d Q D'),
      I('Qaysi cholgʻu chalyapti?', 'surnay', ['surnay', 'dutor', 'chang']),
      TF('Tinglang! Bu zamonaviy kuy.', true, 'zamonaviy', 'c2')]),

  // ---------- Kosmik musiqa stansiyasi ----------
  st('kosmos', 'kosmos-raketa', 1, 'Raketa uchirish', 'zumrad', 'nota', '#3949ab',
    ['Raketa uchishi uchun dvigatel baland ovozda guvillashi kerak!', 'Baland va past ovozlarni farqlang, ortga sanash ritmini ushlang — shunda raketa uchadi.'],
    [C('Qaysi ovoz balandroq?', 'high', 4, 3, 'sintezator'),
      B('Ortga sanash ritmini ushlang', 80, 8, 0.75, 'baraban'),
      L(Q('Sintezator qanday cholgʻu?', ['Elektron klavishli cholgʻu', 'Puflama cholgʻu', 'Zarbli cholgʻu'], 0), '#uskuna-sintezator'),
      C('Qaysi ovoz pastroq?', 'low', 4, 3, 'sintezator')]),
  st('kosmos', 'kosmos-yulduz', 2, 'Yulduzlar qoʻshigʻi', 'zumrad', 'qongiroq', '#5c6bc0',
    ['Kosmosda yulduzlar miltillab qoʻshiq aytadi.', 'Avval «Chalishni oʻrganish» boʻlimida «Yulduzcha» kuyini mashq qiling, keyin bu yerda chalib bering!'],
    [P('Sintezatorda «Yulduzcha»ni chaling', 'sintezator', 'yulduzcha', 7, 2),
      C('Qaysi kuy tezroq?', 'fast', 4, 3, 'ksilofon'),
      BZ('Qaysi cholgʻu chalyapti? Tez toping!', ['sintezator', 'elektrogitara', 'baraban', 'fortepiano'], 10, 3)]),
  st('kosmos', 'kosmos-robot', 3, 'Robotlar raqsi', 'usta', 'mashina', '#455a64',
    ['Robotlar faqat aniq ritmda raqsga tushadi. Bitta zarbni oʻtkazib yuborsangiz — robot qotib qoladi!', 'Diqqat bilan tinglang va zarbni ushlang.'],
    [B('Robot ritmini ushlang', 100, 12, 0.7, 'baraban'),
      C('Qaysi ovoz uzunroq?', 'long', 4, 3, 'fleyta'),
      C('Qaysi ovoz kuchliroq?', 'loud', 4, 3, 'sintezator'),
      L(TF('Barabanchi ritmni ushlab turadi.', true, null, 'c4'), '#uskuna-baraban')]),
  st('kosmos', 'kosmos-dj', 4, 'Yulduz DJ', 'zumrad', 'nota', '#7e57c2',
    ['DJ — bu treklarni bir-biriga ulab, toʻxtovsiz musiqa yaratadigan musiqachi.', 'DJ maktabida pultni oʻrganing, keyin bu savollarga javob bering!'],
    [L(Q('Krossfeyder nima qiladi?', ['Bir trekdan ikkinchisiga oʻtkazadi', 'Musiqani yozib oladi', 'Mikrofonni yoqadi'], 0), '#djmaktab-5'),
      L(TF('BPM — bir daqiqadagi zarblar soni, yaʼni tempo.', true, null, 'c5'), '#djmaktab-6'),
      C('Qaysi trek tezroq?', 'fast', 5, 4, 'sintezator'),
      L(B('DJ bilan birga zarbni ushlang', 120, 16, 0.6, 'baraban'), '#djmaktab-1')]),
  st('kosmos', 'kosmos-galaktika', 5, 'Galaktika konserti', 'aziza', 'karnay', '#283593',
    ['Butun galaktika konsertga yigʻildi!', 'Oxirgi sinov: tez boʻling va kuyni xatosiz chaling.'],
    [BZ('Galaktika blitsi: cholgʻuni toping!', ['sintezator', 'elektrogitara', 'basgitara', 'baraban', 'organ', 'ksilofon'], 7, 4),
      P('Fortepianoda «Shodlik qoʻshigʻi»ni chaling', 'fortepiano', 'shodlik', 8, 1),
      C('Qaysi ovoz balandroq?', 'high', 5, 4, 'fortepiano')]),

  // ---------- Simfonik orkestr shahri ----------
  st('orkestr', 'orkestr-torli', 1, 'Torli cholgʻular koʻchasi', 'bobo', 'rubob', '#8d3b2f',
    ['Orkestrning eng katta oilasi — kamonli torli cholgʻular: skripka, alt, violonchel va kontrabas.', 'Kattasining ovozi past, kichigining ovozi baland boʻladi.'],
    [L(BZ('Torli cholgʻuni toping!', ['skripka', 'alt', 'violonchel', 'kontrabas', 'arfa'], 10, 3), '#uskunalar-zamonaviy'),
      Q('Qaysi cholgʻu eng katta va eng past ovozli?', ['Kontrabas', 'Skripka', 'Alt'], 0),
      C('Skripkaning qaysi ovozi balandroq?', 'high', 4, 3, 'skripka'),
      P('Skripkada «Uxlayapsanmi, aka?»ni chaling', 'skripka', 'aka', 8, 2)]),
  st('orkestr', 'orkestr-yogoch', 2, 'Yogʻoch puflamalar bogʻi', 'zumrad', 'nay', '#6d8b3a',
    ['Fleyta, klarnet, goboy va fagot — yogʻoch puflama cholgʻular.', 'Fleyta qushdek sayraydi, fagot esa bobodek pastdan gapiradi!'],
    [BZ('Puflama cholgʻuni toping!', ['fleyta', 'klarnet', 'goboy', 'fagot', 'pikkolo'], 10, 3),
      C('Qaysi ovoz uzunroq?', 'long', 4, 3, 'klarnet'),
      P('Fleytada «Oʻrdakchalar»ni chaling', 'fleyta', 'ordak', 7, 2),
      TF('Fagot — eng baland ovozli puflama cholgʻu.', false, null, 'c5')]),
  st('orkestr', 'orkestr-mis', 3, 'Mis karnaylar maydoni', 'usta', 'karnay', '#d4a017',
    ['Truba, valtorna, trombon va tuba — mis puflama cholgʻular. Ularning ovozi kuchli va yorqin!', 'Marsh kuylarida ular birinchi boʻlib yangraydi.'],
    [BZ('Mis cholgʻuni toping!', ['truba', 'valtorna', 'trombon', 'tuba'], 9, 3),
      C('Qaysi ovoz kuchliroq?', 'loud', 4, 3, 'truba'),
      B('Marsh zarbini ushlang', 100, 8, 0.75, 'baraban'),
      P('Trubada «Avliyolar yurishi»ni chaling', 'truba', 'avliyolar', 8, 2)]),
  st('orkestr', 'orkestr-zarb', 4, 'Zarbli cholgʻular sahnasi', 'dehqon', 'doira', '#c0392b',
    ['Orkestrda litavra, ksilofon, uchburchak va tarelkalar bor.', 'Zarbli cholgʻular butun orkestrga ritm beradi.'],
    [BZ('Zarbli cholgʻuni toping!', ['timpani', 'ksilofon', 'uchburchak', 'glokenshpil', 'gong'], 9, 3),
      B('Tamburin bilan zarbni ushlang', 90, 10, 0.7, 'tamburin'),
      C('Qaysi kuy sekinroq?', 'slow', 4, 3, 'ksilofon')]),
  st('orkestr', 'orkestr-dirijyor', 5, 'Dirijyor tayoqchasi', 'bobo', 'nota', '#5d4037',
    ['Dirijyor tayoqchasi bilan butun orkestrni boshqaradi: qachon boshlash, qanchalik tez va qanchalik baland chalishni koʻrsatadi.', 'Ustaxonadagi «Orkestr dirijyori»da ham mashq qilishingiz mumkin!'],
    [L(Q('Dirijyor nima qiladi?', ['Orkestrni boshqaradi', 'Chipta sotadi', 'Sahnani yoritadi'], 0), '#ustaxona'),
      C('Qaysi kuy tezroq?', 'fast', 5, 4, 'fortepiano'),
      B('Dirijyor zarbini ushlang', 72, 8, 0.8, 'konga'),
      P('Fortepianoda «Yulduzcha»ni chaling', 'fortepiano', 'yulduzcha', 10, 2)]),

  // ---------- Yulduzlar sahnasi ----------
  st('sahna', 'sahna-gitara', 1, 'Gitara xonasi', 'aziza', 'dutor', '#c2185b',
    ['Sahnada eng koʻp chalinadigan cholgʻu — gitara!', 'Oddiy gitara, elektrogitara, bas-gitara va ukulele — ularni ovozidan taniy olasizmi?'],
    [BZ('Gitarani toping!', ['gitara', 'elektrogitara', 'basgitara', 'ukulele'], 9, 3),
      Q('Elektrogitara ovozi qayerdan chiqadi?', ['Kuchaytirgich (kolonka)dan', 'Ichidagi suvdan', 'Uning oyogʻidan'], 0),
      P('Gitarada «Yulduzcha»ni chaling', 'gitara', 'yulduzcha', 7, 2),
      C('Qaysi ovoz pastroq?', 'low', 4, 3, 'basgitara')]),
  st('sahna', 'sahna-baraban', 2, 'Barabanchi', 'usta', 'doira', '#ad1457',
    ['Barabanchi — guruhning yuragi! U ritmni bir zum ham toʻxtatmaydi.', 'Avval sekin, keyin tezroq ritmni ushlang.'],
    [B('Sekin ritmni ushlang', 76, 8, 0.75, 'baraban'),
      B('Endi tezroq!', 112, 12, 0.7, 'baraban'),
      L(TF('Baraban qurilmasini qoʻl va oyoq bilan chalishadi.', true, null, 'c5'), '#uskuna-baraban'),
      C('Qaysi ritm tezroq?', 'fast', 4, 3, 'marimba')]),
  st('sahna', 'sahna-jaz', 3, 'Jaz klubi', 'chol', 'karnay', '#6a1b9a',
    ['Jaz — erkin va quvnoq musiqa. Saksofon, truba, kontrabas va fortepiano birga chaladi.', 'Jazchilar kuyni har safar biroz boshqacha chaladi!'],
    [BZ('Jaz cholgʻusini toping!', ['saksofon', 'truba', 'kontrabas', 'fortepiano', 'klarnet'], 9, 3),
      P('Saksofonda «Avliyolar yurishi»ni chaling', 'saksofon', 'avliyolar', 8, 2),
      C('Qaysi ovoz uzunroq?', 'long', 4, 3, 'saksofon')]),
  st('sahna', 'sahna-studiya', 4, 'Ovoz yozish studiyasi', 'zumrad', 'nota', '#00838f',
    ['Studiyada qoʻshiq yoziladi: avval baraban, keyin bas, gitara va ovoz.', 'Ovoz muhandisi qaysi ovoz baland, qaysi biri kuchli ekanini aniq eshitadi.'],
    [C('Qaysi ovoz kuchliroq?', 'loud', 5, 4, 'elektrogitara'),
      C('Qaysi ovoz balandroq?', 'high', 5, 4, 'fortepiano'),
      L(Q('Ustaxonadagi «Ovoz laboratoriyasi»da nima qilish mumkin?', ['Ovozni yozib, effekt berish', 'Rasm chizish', 'Ovqat pishirish'], 0), '#ustaxona'),
      P('Ksilofonda «Yulduzcha»ni chaling', 'ksilofon', 'yulduzcha', 7, 2)]),
  st('sahna', 'sahna-konsert', 5, 'Katta konsert', 'aziza', 'qongiroq', '#880e4f',
    ['Zal tomoshabinlarga toʻla! Chiroqlar yondi — konsert boshlanadi!', 'Barcha shartlarni bajaring va sahna yulduzi boʻling!'],
    [B('Konsert ritmini ushlang', 96, 16, 0.75, 'konga'),
      BZ('Sahna blitsi!', ['gitara', 'baraban', 'saksofon', 'sintezator', 'skripka', 'truba'], 6, 4),
      P('Fortepianoda «Shodlik qoʻshigʻi»ni chaling', 'fortepiano', 'shodlik', 10, 1),
      C('Qaysi kuy sekinroq?', 'slow', 4, 3, 'fortepiano')])
];
