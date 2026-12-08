// Claude uchun promptlar. Maʼlumotlar serverda bazadan olinadi; brauzerdan faqat bolaning javobi
// (tanlangan variant, rasm yoki ritm) keladi va u ham shu yerda tekshiriladi. Bolalarning ismlari
// hech qachon promptga qoʻshilmaydi.
import { SND, HER, RTOK, CRIT, LV, toks, cleanTask } from './content.js';

const nm = k => RTOK[k]?.[2] || k;
const pct = v => Math.round((Number(v) || 0) * 100);

// Bolaning javobini topshiriq bilan solishtiradi. answer: {ans} | {sel: number[]} | {seq: string[]}
export function evalAnswer(t, answer = {}) {
  if (t.type === 'quiz') {
    const o = t.opts || [], ans = Number.isInteger(answer.ans) && answer.ans >= 0 && answer.ans < o.length ? answer.ans : null;
    const ok = ans === +t.a;
    return {
      score: ok ? 1 : 0,
      text: `Savol: «${t.q}»\n${t.s ? `Savol oldidan «${SND[t.s] || t.s}» ovozi yangradi.\n` : ''}Variantlar: ${o.map((x, i) => `${i + 1}) ${x}`).join('; ')}\nToʻgʻri javob: ${o[+t.a]}\nBola tanlagan javob: ${ans == null ? 'tanlanmagan' : o[ans]}\nNatija: ${ok ? 'toʻgʻri' : 'notoʻgʻri'}`
    };
  }
  if (t.type === 'sort') {
    const it = t.items || [];
    const sel = new Set((Array.isArray(answer.sel) ? answer.sel : []).filter(i => Number.isInteger(i) && i >= 0 && i < it.length));
    const ok = it.filter((x, i) => !!x.ok === sel.has(i)).length, score = it.length ? ok / it.length : 1;
    return {
      score,
      text: `Topshiriq: «${t.q}»\nRasmlar: ${it.map(x => `${x.l} (${x.ok ? 'tanlanishi kerak' : 'tanlanmasligi kerak'})`).join(', ')}\nBola tanlagan rasmlar: ${[...sel].map(i => it[i].l).join(', ') || 'hech biri'}\nToʻgʻrilik: ${pct(score)}%`
    };
  }
  const P = toks(t.p), seq = (Array.isArray(answer.seq) ? answer.seq : []).filter(k => RTOK[k]).slice(0, 12);
  const ok = seq.join() === P.join();
  return {
    score: ok ? 1 : 0,
    text: `Topshiriq: ritmni takrorlash.\nNaqsh: ${P.map(nm).join(', ')}\nBola bajargani: ${seq.map(nm).join(', ') || 'hech narsa'}\nNatija: ${ok ? 'toʻgʻri' : 'biroz farq bor'}`
  };
}

// Ertakchi: qahramon nomidan bolaga qisqa izoh
export function tipPrompt(st, t, answer) {
  const h = HER[st.hero]?.n || 'Ertakchi';
  return {
    system: `Sen «Musiqiy ertaklar olamiga sayohat» oʻyinidagi ertak qahramoni — ${h}san. 5–7 yoshli bolalar bilan gaplashasan: mehribon, quvnoq va sodda tilda. Bolani hech qachon uyaltirma va qoʻrqitma. Faqat oʻzbek tilida, lotin yozuvida yoz.`,
    user: `«${st.title}» bekatida bola topshiriqni bajardi.\n\n${evalAnswer(t, answer).text}\n\nBolaga ${h} nomidan 2–3 ta qisqa, iliq va sodda gap ayt: natijasini mehr bilan baholab ber, toʻgʻri javob nega toʻgʻriligini bolaga tushunarli qilib tushuntir (masalan, cholgʻu qanday yangrashi yoki kuy kayfiyati nimadan bilinishi), oxirida bitta qiziqarli fakt yoki ragʻbat qoʻsh. Faqat gaplarning oʻzini yoz: sarlavha, roʻyxat, emoji va qoʻshtirnoqsiz.`
  };
}

const METHODIST = 'Sen maktabgacha musiqiy taʼlim boʻyicha metodist-maslahatchisan. Tadqiqot mavzusi: maktabgacha taʼlimda xalq va zamonaviy qoʻshiqlar vositasida 5–7 yoshli bolalarning etnomadaniy komponentlarini rivojlantirish. Oʻzbek tilida, lotin yozuvida, markdown belgilarisiz (yulduzcha, panjara ishlatma) oddiy matn va raqamli bandlar bilan yoz. Maʼlumot kam boʻlsa, xulosa dastlabki ekanini ochiq ayt.';

const best = r => r.best ?? r.score;
const avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);

// Bitta bola tahlili. results: [{station, score, best, tries, ts}]
export function kidPrompt(stations, results, assess = {}) {
  const by = Object.fromEntries(results.map(r => [r.station, r]));
  const lines = stations.map(x => {
    const r = by[x.id];
    if (!r) return `- «${x.title}»: hali oʻtilmagan`;
    const ts = Array.isArray(r.ts) ? r.ts : [];
    const tasks = (x.tasks || []).map((t, i) => (i < ts.length ? `«${t.q || 'topshiriq'}» ${pct(ts[i])}%` : null)).filter(Boolean);
    return `- «${x.title}»: eng yaxshi natija ${best(r)}%, ${r.tries || 1} marta urinish${tasks.length ? `; topshiriqlar: ${tasks.join('; ')}` : ''}`;
  }).join('\n');
  const mean = avg(stations.map(x => (by[x.id] ? best(by[x.id]) : 0)));
  const cr = CRIT.map(([k, n]) => `- ${n}: ${LV[assess[k]] || 'baholanmagan'}`).join('\n');
  return {
    system: METHODIST,
    user: `Pedagog «Musiqiy ertaklar olamiga sayohat» kvest-oʻyinida bir bolaning natijalarini koʻrib chiqyapti. Bolaning ismi yuborilmagan.\n\nOʻyin natijalari:\n${lines}\nOʻrtacha natija: ${mean}%\n\nPedagogning etnomadaniy mezonlar boʻyicha bahosi:\n${cr}\n\nQisqa tahlil yoz:\n1) Kuchli tomonlari — 1–2 gap.\n2) Rivojlantirish kerak boʻlgan jihatlar — 1–2 gap, qaysi topshiriqlarga tayanib aytayotganingni koʻrsat.\n3) Mashgʻulotlar uchun 3 ta aniq tavsiya (xalq qoʻshiqlari, milliy cholgʻular, ritmik oʻyinlar orqali).\nJami 120 soʻzdan oshmasin.`
  };
}

// Guruh (yoki barcha guruhlar) boʻyicha umumlashtirilgan xulosa. students: [{id, assess}]
export function groupPrompt({ stations, students, results, label }) {
  const ids = new Set(students.map(s => s.id)), L = new Set(stations.map(s => s.id));
  const RS = results.filter(r => ids.has(r.student) && L.has(r.station));
  const played = students.filter(s => RS.some(r => r.student === s.id)).length;
  const full = students.filter(s => stations.every(x => RS.some(r => r.student === s.id && r.station === x.id))).length;
  const perSt = stations.map(s => {
    const rr = RS.filter(r => r.station === s.id);
    return `- «${s.title}»: ${rr.length} bola oʻtgan, oʻrtacha ${avg(rr.map(best))}%`;
  }).join('\n');
  const tk = [];
  stations.forEach(s => (s.tasks || []).forEach((t, i) => {
    const v = RS.filter(r => r.station === s.id && Array.isArray(r.ts) && r.ts.length > i).map(r => +r.ts[i] || 0);
    if (v.length) tk.push({ l: `«${t.q || 'Topshiriq'}» («${s.title}» bekati)`, v: pct(v.reduce((a, b) => a + b, 0) / v.length), n: v.length });
  }));
  tk.sort((a, b) => a.v - b.v);
  const cr = CRIT.map(([k, n]) => {
    const c = [1, 2, 3].map(v => students.filter(s => +s.assess?.[k] === v).length);
    return `- ${n}: boshlangʻich ${c[0]}, oʻrta ${c[1]}, yuqori ${c[2]}`;
  }).join('\n');
  return {
    system: METHODIST,
    user: `Quyida «Musiqiy ertaklar olamiga sayohat» kvest-oʻyinining ${label ? `«${label}» guruhi` : 'barcha guruhlar'} boʻyicha umumlashtirilgan natijalari keltirilgan. Ismlar yuborilmagan.\n\nRoʻyxatda ${students.length} bola, oʻynagan: ${played}, barcha bekatni tugatgan: ${full}.\n\nBekatlar boʻyicha:\n${perSt || '- bekatlar yoʻq'}\n\nEng qiyin topshiriqlar (toʻgʻri bajarilish ulushi):\n${tk.slice(0, 6).map(x => `- ${x.l}: ${x.v}% (${x.n} javob)`).join('\n') || '- maʼlumot yoʻq'}\n\nPedagog bahosi (etnomadaniy mezonlar, bolalar soni):\n${cr}\n\nQisqa xulosa yoz:\n1) Umumiy holat — 2 gap.\n2) Qiyinchilik tugʻdirayotgan jihatlar — 1–2 gap.\n3) Keyingi mashgʻulotlar uchun 3–4 ta aniq metodik tavsiya.\nJami 150 soʻzdan oshmasin.`
  };
}

const SHAPE = {
  quiz: '{"type":"quiz","q":"savol matni","opts":["variant 1","variant 2","variant 3"],"a":0,"s":"dutor"} — "opts" 2–4 ta qisqa variant, "a" toʻgʻri variantning 0 dan boshlangan tartib raqami, "s" ixtiyoriy: savol oldidan yangraydigan tovush kaliti (faqat roʻyxatdagidan; kerak boʻlmasa bu maydonni qoʻshma)',
  sort: '{"type":"sort","q":"Faqat ... tanla","items":[{"s":"dutor","l":"Dutor","ok":true},{"s":"ari","l":"Ari","ok":false}]} — 4–8 ta rasm, "s" faqat roʻyxatdagi kalit, "l" bolaga koʻrinadigan nom, "ok" shu rasm tanlanishi kerakmi',
  rhythm: '{"type":"rhythm","q":"Ritmni takrorla","p":"q q Q"} — "p" 3–6 belgidan iborat naqsh, belgilar boʻsh joy bilan ajratiladi: q — qisqa qarsak, Q — uzun qarsak, d — qisqa depsinish, D — uzun depsinish'
};

// Topshiriq generatori (bekat muharriri uchun)
export function genPrompt(topic, type, n) {
  const snd = Object.entries(SND).map(([k, v]) => `${k} (${v})`).join(', ');
  return {
    system: 'Sen maktabgacha musiqiy taʼlim metodistisan va 5–7 yoshli bolalar uchun oʻyin topshiriqlarini tuzasan. Faktlar toʻgʻri boʻlsin. Matnlar oʻzbek tilida, lotin yozuvida (oʻ va gʻ harflari uchun ʻ belgisi), juda qisqa va bolaga tushunarli boʻlsin. Javobing faqat JSON massivdan iborat boʻlsin: undan oldin ham, keyin ham hech qanday matn yozma.',
    user: `«Musiqiy ertaklar olamiga sayohat» kvest-oʻyini uchun ${n} ta yangi topshiriq tuz. Maqsad — xalq va zamonaviy qoʻshiqlar, milliy cholgʻular orqali etnomadaniy tasavvurni rivojlantirish.\n\nMavzu: ${topic || 'erkin (milliy cholgʻular va kuylar)'}\n\nOʻyinda mavjud tovushlar (kalit va nomi): ${snd}.\n\nHar bir topshiriq shu koʻrinishdagi JSON obyekt boʻlsin:\n${SHAPE[type]}\n\nJavob: ${n} ta shunday obyektdan iborat JSON massiv.`
  };
}

// Model javobidan topshiriqlarni ajratib, tekshiradi
export function parseTasks(text, type, n = 5) {
  const s = String(text || ''), a = s.indexOf('['), b = s.lastIndexOf(']');
  if (a < 0 || b <= a) return [];
  let v;
  try { v = JSON.parse(s.slice(a, b + 1)); } catch { return []; }
  return (Array.isArray(v) ? v : []).map(x => cleanTask(x, type)).filter(Boolean).slice(0, n);
}
