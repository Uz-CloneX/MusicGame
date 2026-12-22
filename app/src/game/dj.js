// «DJ va elektron uskunalar» boʻlimi: DJ pulti, vinil pleyer, DJ mikser, sempler, drum-mashina, launchpad.
// Har biri haqiqiy uskunadagi boshqaruvlar bilan ishlaydi; har birida 3 ta namuna trek/naqsh bor.
// Eski oddiy «loop» pulti (kichkintoylar uchun) — #uskunalar-loop.
import { PHOTO } from '../lib/instphoto.js';
import { initControls, clearCtl } from './dj/controls.js';
import { mountDecks, unmountDecks, deckDown, deckUp, jog, jogMidi, frame, overviewSeek } from './dj/decks.js';
import { initMidi, mountMidi, unmountMidi, midiBarHtml } from './dj/midi.js';
import { mountPads, unmountPads, padDown, padUp, padTick } from './dj/pads.js';
import '../styles/dj.css';

let X = null;
const D = { id: null, raf: 0, iv: 0, tok: 0 };

export const GEAR = [
  { id: 'djpult', n: 'DJ pulti', s: 'Ikki deka, mikser va ekran — bitta korpusda', color: '#7b1fa2',
    fact: 'Bugungi klub DJ’larining koʻpchiligi aynan shunday «hammasi bittada» pultda chaladi: treklar kompyuter yoki fleshkadan, ekranida esa toʻlqin shakli va zarblar koʻrinadi.',
    help: ['<b>▶ ❚❚</b> — chalish va pauza. <b>CUE</b> — boshlash nuqtasi: toʻxtaganda bossangiz — nuqta qoʻyiladi, bosib tursangiz — tinglatadi.', '<b>Jog gʻildiragi</b> — ustidan aylantirsangiz «scratch», chetidan — tempo turtkisi (ikki trekni tekislash uchun).', '<b>TEMPO</b> feyderi — tezlik (pastga — tezroq). <b>SYNC</b> — ikkinchi trek tempi va zarbini avtomatik tenglashtiradi.', '<b>Padlar</b>: HOT CUE (xotira nuqtalari), BEAT LOOP (halqa), ROLL (bosib turilganda halqa), BEAT JUMP (sakrash), SAMPLER (effekt ovozlari). SHIFT + pad — nuqtani oʻchiradi.', '<b>Mikser</b>: TRIM, HI/MID/LOW (eng chapda — toʻliq oʻchadi), FILTER, kanal feyderlari, krossfeyder, BEAT FX, 🎧 CUE va SPLIT (quloqchin), REC — miksingizni yozib oladi.', '<b>KEY LOCK</b> — tempo oʻzgarsa ham ohang oʻzgarmaydi; <b>SLIP</b> — scratch/halqadan keyin trek oʻz joyidan davom etadi; <b>REV</b> — orqaga chalish; <b>Q</b> — hamma narsa zarbga tortiladi.'] },
  { id: 'vinil', n: 'Vinil pleyer', s: 'Plastinka, igna va scratch', color: '#455a64',
    fact: 'DJ’lar 1970-yillardan beri plastinkani qoʻl bilan oldinga-orqaga aylantirib «scratch» ovozini chiqaradi. Hip-hop musiqasi aynan shunday tugʻilgan.',
    help: ['<b>START/STOP</b> — motor plastinkani aylantiradi (toʻxtaganda sekin toʻxtaydi — xuddi haqiqiysidek).', 'Plastinkani <b>ushlab aylantiring</b> — scratch. Qoʻyib yuborsangiz — yana davom etadi.', '<b>33 / 45</b> — aylanish tezligi. <b>PITCH</b> feyderi — ±8% tezlik, <b>RESET</b> — 0%.', 'Pastdagi chiziqni bosing — igna oʻsha joyga tushadi. <b>TORMOZ</b> — plastinkani keskin toʻxtatadi.'] },
  { id: 'mikser', n: 'DJ mikser', s: 'Ikki trekni bir-biriga ulash', color: '#283593',
    fact: 'Krossfeyder — bitta tutqich bilan bir qoʻshiqdan ikkinchisiga sezdirmay oʻtish imkonini beradi. EQ tutqichlari esa basni yoki ingichka ovozlarni alohida pasaytiradi.',
    help: ['Pastdagi <b>namuna</b> tugmasini bosing — ikkita trek bir tempda chalinadi.', '<b>Krossfeyder</b>ni A dan B ga sekin suring — bir trekdan ikkinchisiga oʻtasiz.', '<b>LOW</b> tutqichini chapga buring — bas yoʻqoladi. Haqiqiy DJ’lar ikki trekning basini bir vaqtda chalmaydi.', '<b>FILTER</b> — ovozni boʻgʻiq yoki ingichka qiladi; <b>BEAT FX</b> — aks-sado, reverb, flanger, phaser va «trans» effektlari.'] },
  { id: 'sempler', n: 'Sempler (MPC)', s: '16 pad bilan ritm yaratish', color: '#c62828',
    fact: '1988-yilda chiqqan MPC sempleri bilan hip-hop prodyuserlari ritmlarni barmoqlari bilan padlarda chalib yaratgan. Bugun ham studiyalarda ishlatiladi.',
    help: ['16 ta <b>pad</b>ni bosing — har biri alohida ovoz. <b>BANK A/B/C</b> — baraban, DJ effektlar, milliy cholgʻular.', '<b>● REC</b> — chalganingizni yozib oladi (2 takt halqa), <b>OVER DUB</b> — ustiga qoʻshadi, <b>ERASE</b> — oʻchiradi.', '<b>NOTE REPEAT</b> — padni bosib tursangiz, zarbga mos takrorlanadi. <b>Q 1/16</b> — yozganda zarbga tortadi.', '<b>METRONOM</b>, <b>TEMPO</b> va <b>SWING</b> tutqichlari ham bor.'] },
  { id: 'drummashina', n: 'Drum-mashina (808)', s: '16 qadamli ritm sekvenseri', color: '#e65100',
    fact: '1980-yilda chiqqan TR-808 drum-mashinasi ovozini bugun ham minglab qoʻshiqlarda eshitasiz. U ovozni yozuvdan emas, elektron sxemalar bilan yasaydi — bu yerda ham xuddi shunday.',
    help: ['Yuqoridan <b>cholgʻuni tanlang</b> (BD — katta baraban, SD — kichik baraban, CH — yopiq xet…).', 'Pastdagi <b>16 qadam</b>dan kerakligini bosing — chiroq yonadi. <b>START/STOP</b> — chalish.', 'Har cholgʻuning <b>LEVEL</b>, <b>TUNE</b>, <b>DECAY</b> tutqichlari bor. <b>AC</b> — urgʻuli qadamlar, <b>SHUFFLE</b> — «sakrovchi» ritm.', '<b>M</b> — cholgʻuni vaqtincha oʻchiradi, <b>CLEAR</b> — tozalaydi.'] },
  { id: 'launchpad', n: 'Launchpad', s: 'Qoʻshiq boʻlaklarini jonli yoqish', color: '#00838f',
    fact: 'Launchpad tugmalari bilan musiqachi qoʻshiq boʻlaklarini (kliplarni) jonli yoqib-oʻchiradi — har bir boʻlak keyingi takt boshida aniq qoʻshiladi, shuning uchun hech qachon zarbdan chiqmaydi.',
    help: ['Har <b>ustun</b> — bitta qism: baraban, perkussiya, bas, akkordlar, kuy, arpedjio, fon, effekt. Har qatorda 4 xil variant.', 'Rangli tugmani bosing — klip <b>keyingi taktdan</b> qoʻshiladi (kutayotganda miltillaydi). Yana bossangiz — toʻxtaydi.', 'Oʻngdagi <b>▶</b> — butun qatorni (sahnani) yoqadi. <b>■</b> — ustunni toʻxtatadi, <b>M</b> — oʻchiradi, <b>S</b> — yakka chaladi.', 'Pastdagi feyderlar — har qism ovozi. Yuqorida 3 ta namuna toʻplam.'] }
];
const G = Object.fromEntries(GEAR.map(g => [g.id, g]));
const BASE = () => import.meta.env?.BASE_URL || '/';
const photo = (id, cls = 'uphoto') => { const p = PHOTO[id]; return p ? `<img class="${cls}" src="${BASE()}img/inst/${id}.jpg" width="${p.w}" height="${p.h}" alt="${X.esc(G[id].n)} — fotosurat" loading="lazy" decoding="async">` : ''; };
const credit = id => { const p = PHOTO[id]; return p ? `Rasm: ${X.esc(p.by)}, ${X.esc(p.lic)} — <a href="${X.esc(p.src)}" target="_blank" rel="noopener">Wikimedia Commons</a>` : ''; };

export function djStop() {
  D.tok++;
  cancelAnimationFrame(D.raf); clearInterval(D.iv); D.raf = 0; D.iv = 0;
  if (D.id) { unmountMidi(); unmountDecks(); unmountPads(); clearCtl(); }
  D.id = null; const f = D.onStop; D.onStop = null; f?.();
}

/** Boʻlim sahifasi: 6 ta uskuna */
export function vDjSection() {
  djStop();
  const intro = 'Bu yerda haqiqiy DJ va elektron musiqa uskunalari bor. Har birini tanlab, xuddi haqiqiysidek chalib koʻring!';
  X.app.innerHTML = `<div class="wrap usk djsec"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="uskunalar">← Uskunalar</button><h2>DJ va elektron uskunalar</h2><span class="mut small">${GEAR.length} ta uskuna</span></div>
  <div class="ugide"><div class="mini-hero">${X.hero('aziza')}</div><div class="bubble">${X.spk(intro, 'aziza')}${X.esc(intro)}</div></div>
  <div class="ucards djcards">${GEAR.map(g => `<a class="ucard djcard" href="#uskunalar-dj-${g.id}" style="--c:${g.color}"><span class="uimg">${photo(g.id)}</span><b>${g.n}</b><small class="mut">${g.s}</small></a>`).join('')}</div>
  <section><h2>Kichkintoylar uchun</h2><div class="ucards"><a class="ucard scard" href="#uskunalar-loop" style="--c:#6a1b9a"><span class="uthumb">${ICON_LOOP}</span><b>Loop studiyasi</b><small class="mut">Ritm, bas va kuyni tugmalar bilan yoqish</small></a></div></section></div>`;
}
const ICON_LOOP = '<svg viewBox="0 0 200 90" aria-hidden="true"><rect x="6" y="8" width="188" height="76" rx="14" fill="#2d2440"/>' + ['#e53935', '#fdd835', '#43a047', '#1e88e5'].map((c, i) => `<rect x="${22 + i * 42}" y="26" width="32" height="40" rx="8" fill="${c}"/>`).join('') + '</svg>';

/** Bitta uskuna sahifasi */
/** opt (DJ maktabi darsi uchun): { back, backName, title, top (HTML), onStop } */
export async function vGear(id, opt = null) {
  djStop();
  const g = G[id];
  if (!g) { location.hash = 'uskunalar-dj'; return; }
  D.id = id; D.onStop = opt?.onStop || null; const tok = D.tok;
  X.app.innerHTML = `<div class="wrap usk djpage"><div class="bar"><button class="btn ghost sm" data-act="go" data-h="${opt?.back || 'uskunalar-dj'}">← ${opt?.backName || 'DJ uskunalari'}</button><h2>${opt?.title || g.n}</h2><span class="mut small">${g.s}</span>${opt ? '' : '<a class="btn pom sm" href="#djmaktab">🎓 DJ maktabi</a>'}</div>
  ${opt?.top || ''}${midiBarHtml(id, X.esc)}<div class="djhost" id="djhost"><p class="mut">Uskuna yoqilmoqda…</p></div>
  <div class="grid2"><section class="card"><h3>Haqiqiy koʻrinishi</h3><figure class="ufig">${photo(id, 'uphoto big')}<figcaption class="mut small">${credit(id)}</figcaption></figure><p><b>Bilasizmi?</b> ${g.fact}</p></section>
   <section class="card"><h3>Qanday chalinadi?</h3><ul class="djhelp">${g.help.map(h => `<li>${h}</li>`).join('')}</ul><p class="mut small">Tutqich va feyderlarni sichqoncha yoki barmoq bilan suring; klaviaturada — strelkalar. Ikki marta bossangiz — boshlangʻich holatga qaytadi. Asosiy tugmalarni kompyuter klaviaturasidan ham bosish mumkin (yuqoridagi «⌨ Klaviatura va MIDI»). Haqiqiy <b>MIDI kontroller</b>ni USB orqali ulab, «Kontrollerni ulash» tugmasini bosing.</p></section></div></div>`;
  const host = document.getElementById('djhost');
  // MIDI/klaviatura va kadr sikli darhol: uskuna ovozlar yuklanayotganda ham jonli (tugmalar, chiroqlar, «Ulash»)
  mountMidi(id);
  const deck = id === 'djpult' || id === 'mikser' || id === 'vinil';
  if (deck) { const loop = () => { if (D.tok !== tok) return; try { frame(); } catch (err) { console.error(err); } D.raf = requestAnimationFrame(loop); }; D.raf = requestAnimationFrame(loop); }
  else D.iv = setInterval(() => { if (D.tok === tok) { try { padTick(); } catch (err) { console.error(err); } } }, 25);
  try {
    if (id === 'djpult' || id === 'mikser' || id === 'vinil') await mountDecks(id, host);
    else await mountPads(id, host);
  } catch (e) {
    if (D.tok === tok) host.innerHTML = `<p class="err">Uskunani yoqib boʻlmadi: ${X.esc(e?.message || String(e))}. Brauzeringizni yangilang (Chrome, Edge, Firefox yoki Safari).</p>`;
    return;
  }
  if (D.tok !== tok) { unmountDecks(); unmountPads(); return; }
}

export function initDj(ctx) {
  X = ctx;
  const handlers = {
    down: async (act, d, el, e) => { if (!D.id) return; try { if (!(await deckDown(act, d, el, e))) await padDown(act, d, el, e); } catch (err) { console.error(err); } },
    up: (act, d, el) => { if (!D.id) return; deckUp(act, d, el); padUp(act, d, el); },
    jog, jogMidi
  };
  initControls(handlers); initMidi(handlers);
  document.addEventListener('pointerdown', e => { if (D.id && e.target.closest?.('.djdev canvas[data-wo]')) overviewSeek(e); });
}
