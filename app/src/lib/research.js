// Tadqiqot (pilot sinov) hisob-kitoblari: bosqichli diagnostika, darajalar taqsimoti,
// tajriba va nazorat guruhlarini solishtirish (Pirson χ²), samaradorlik koeffitsienti.
// DOM'ga bogʻliq emas — Node testlarida ham ishlaydi.
import { CRIT, LV } from '../../supabase/functions/_shared/content.js';
import { erfc, wilcoxon, mannWhitney, spearman, effName, rhoName, pText } from './stats.js';

export const PHASES = [['pre', 'Aniqlovchi bosqich'], ['mid', 'Oraliq bosqich'], ['post', 'Nazorat bosqichi']];
export const PHASE_NAME = Object.fromEntries(PHASES);
export const COHORTS = [['exp', 'Tajriba guruhi'], ['ctrl', 'Nazorat guruhi']];
export const COHORT_NAME = { ...Object.fromEntries(COHORTS), all: 'Barcha bolalar' };

const ok = v => v === 1 || v === 2 || v === 3;
export const r2 = x => (x == null || !Number.isFinite(x) ? null : Math.round(x * 100) / 100);

/** Bolaning bir bosqichdagi oʻrtacha bali (1–3) yoki null */
export function meanOf(scores) {
  const v = CRIT.map(([k]) => Number(scores?.[k])).filter(ok);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
/** Oʻrtacha baldan umumiy daraja: <1,67 — boshlangʻich, <2,34 — oʻrta, aks holda yuqori */
export const levelFromMean = m => (m == null ? 0 : m < 5 / 3 ? 1 : m < 7 / 3 ? 2 : 3);

/** Darajalar taqsimoti: c — soni, p — foizi */
export function dist(levels) {
  const c = [0, 0, 0];
  for (const l of levels) if (ok(l)) c[l - 1]++;
  const n = c[0] + c[1] + c[2];
  return { n, c, p: c.map(x => (n ? Math.round((x / n) * 1000) / 10 : 0)) };
}

/** n, oʻrtacha, standart ogʻish (tanlanma) */
export function describe(xs) {
  const n = xs.length;
  if (!n) return { n, mean: null, sd: null };
  const mean = xs.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0;
  return { n, mean, sd };
}

/**
 * Pirson χ² mezoni: ikki guruhning darajalar taqsimoti (2×k jadval) farqi.
 * @param {number[]} a birinchi guruh soni [boshlangʻich, oʻrta, yuqori]
 * @param {number[]} b ikkinchi guruh soni
 */
export function chi2(a, b) {
  const cols = [0, 1, 2].filter(i => a[i] + b[i] > 0);
  const na = cols.reduce((s, i) => s + a[i], 0), nb = cols.reduce((s, i) => s + b[i], 0), N = na + nb;
  if (cols.length < 2 || !na || !nb) return null;
  let x = 0, small = false;
  for (const i of cols) {
    const tot = a[i] + b[i];
    for (const [o, n] of [[a[i], na], [b[i], nb]]) {
      const e = (tot * n) / N;
      if (e < 5) small = true;
      x += (o - e) ** 2 / e;
    }
  }
  const df = cols.length - 1;
  const p = df === 1 ? erfc(Math.sqrt(x / 2)) : Math.exp(-x / 2);
  const crit = df === 1 ? 3.841 : 5.991;
  return { chi2: r2(x), df, crit, p: Math.round(p * 10000) / 10000, significant: x > crit, small };
}

/** Bolalar va diagnostika yozuvlarini guruh/bosqich boʻyicha jamlash */
export function summarize({ students, groups, assessments }) {
  const coh = Object.fromEntries(groups.map(g => [g.id, g.cohort || null]));
  const A = {};
  for (const a of assessments) (A[a.student_id] ??= {})[a.phase] = a.scores || {};
  const sets = COHORTS.map(([k]) => [k, students.filter(s => coh[s.group_id] === k)]).filter(([, l]) => l.length);
  if (!sets.length) sets.push(['all', students]);

  const out = { cohorts: {}, chi2: {}, eff: null, within: {}, between: {} };
  // Bolaning bosqichdagi qiymati: mezon boʻyicha ball yoki umumiy oʻrtacha
  const val = (s, p, c) => {
    const x = A[s.id]?.[p];
    if (!x) return null;
    if (!c) return meanOf(x);
    const v = Number(x[c]);
    return ok(v) ? v : null;
  };
  const pairs = (list, c) => list.map(s => [val(s, 'pre', c), val(s, 'post', c)]).filter(([a, b]) => a != null && b != null);
  for (const [k, list] of sets) {
    out.within[k] = { overall: wilcoxon(pairs(list)), crit: Object.fromEntries(CRIT.map(([c]) => [c, wilcoxon(pairs(list, c))])) };
  }
  const L = Object.fromEntries(sets);
  if (L.exp && L.ctrl) {
    const vals = (list, p) => list.map(s => val(s, p)).filter(v => v != null);
    const gains = list => pairs(list).map(([a, b]) => b - a);
    out.between = { pre: mannWhitney(vals(L.exp, 'pre'), vals(L.ctrl, 'pre')), post: mannWhitney(vals(L.exp, 'post'), vals(L.ctrl, 'post')), gain: mannWhitney(gains(L.exp), gains(L.ctrl)) };
  }
  for (const [k, list] of sets) {
    const ph = {};
    for (const [p] of PHASES) {
      const sc = list.map(s => A[s.id]?.[p]).filter(Boolean);
      const means = sc.map(meanOf).filter(m => m != null);
      ph[p] = {
        n: means.length,
        overall: { ...describe(means), dist: dist(means.map(levelFromMean)) },
        crit: Object.fromEntries(CRIT.map(([c]) => {
          const v = sc.map(x => Number(x[c])).filter(ok);
          return [c, { ...describe(v), dist: dist(v) }];
        }))
      };
    }
    out.cohorts[k] = { n: list.length, ph };
  }
  const E = out.cohorts.exp, C = out.cohorts.ctrl;
  if (E && C) {
    for (const p of ['pre', 'post']) out.chi2[p] = chi2(E.ph[p].overall.dist.c, C.ph[p].overall.dist.c);
    const me = E.ph.post.overall.mean, mc = C.ph.post.overall.mean;
    out.eff = me && mc ? r2(me / mc) : null;
  }
  return out;
}

/** Oʻyindagi faollik koʻrsatkichlari (extra(s) maydonlari) */
export const ENGAGE = [['days', 'Faol kunlar soni'], ['done', 'Oʻtilgan bekatlar soni'], ['minutes', 'Oʻyin vaqti (daqiqa)'], ['avg', 'Oʻyindagi oʻrtacha natija (%)']];

/**
 * Oʻyin va diagnostika bogʻliqligi (Spirmen ρ), tajriba guruhida (guruhlar belgilanmagan boʻlsa — barcha bolalarda):
 *   gain  — faollik koʻrsatkichlari ↔ oʻsish (nazorat − aniqlovchi bosqich umumiy bali);
 *   valid — oʻyindagi mezon natijasi (%) ↔ pedagogning nazorat bosqichidagi bahosi (oʻyinning diagnostik muvofiqligi).
 * extra(s) → { skills: {c1: % | null, ...}, done, avg, minutes, days }
 */
export function engagement({ students, groups, assessments, extra }) {
  const coh = Object.fromEntries(groups.map(g => [g.id, g.cohort || null]));
  const exp = students.filter(s => coh[s.group_id] === 'exp'), list = exp.length ? exp : students;
  const A = {};
  for (const a of assessments) (A[a.student_id] ??= {})[a.phase] = a.scores || {};
  const X = list.map(extra);
  const mOf = (s, p) => (A[s.id]?.[p] ? meanOf(A[s.id][p]) : null);
  const gain = list.map(s => { const a = mOf(s, 'pre'), b = mOf(s, 'post'); return a != null && b != null ? b - a : null; });
  const post = (s, c) => { const v = Number(A[s.id]?.post?.[c]); return ok(v) ? v : null; };
  return {
    scope: exp.length ? 'exp' : 'all',
    gain: ENGAGE.map(([k, label]) => ({ k, label, t: spearman(X.map(x => x[k]), gain) })),
    valid: [
      ...CRIT.map(([c, n], i) => ({ k: c, label: `M${i + 1}. ${n}`, t: spearman(X.map(x => x.skills?.[c] ?? null), list.map(s => post(s, c))) })),
      { k: 'overall', label: 'Umumiy: oʻyindagi oʻrtacha natija ↔ nazorat bosqichi bali', t: spearman(X.map(x => x.avg), list.map(s => mOf(s, 'post'))) }
    ]
  };
}
const hasRho = e => !!e && [...e.gain, ...e.valid].some(x => x.t.rho != null);
/** Spirmen natijasi xulosasi */
export const rhoText = t => (t?.rho == null ? 'Hisoblab boʻlmaydi (maʼlumot yetarli emas)' : t.p < 0.05 ? `${rhoName(t.rho)[0].toUpperCase() + rhoName(t.rho).slice(1)} bogʻliqlik, statistik ahamiyatli (p < 0,05)` : 'Bogʻliqlik statistik ahamiyatsiz');

/** Anonim kod: UUID dan barqaror 6 belgili kod (ism koʻrsatilmaydigan eksport uchun) */
export const codeOf = id => 'B-' + String(id).replace(/-/g, '').slice(0, 6).toUpperCase();

/**
 * Excel uchun bolalar boʻyicha jadval.
 * extra(s) → { skills: {c1: % | null, ...}, done, total, avg, minutes, days } — oʻyin maʼlumotlari
 */
export function researchRows({ students, groups, assessments, extra, names = false }) {
  const G = Object.fromEntries(groups.map(g => [g.id, g]));
  const A = {};
  for (const a of assessments) (A[a.student_id] ??= {})[a.phase] = a.scores || {};
  const M = CRIT.map((_, i) => `M${i + 1}`);
  const head = ['Kod', ...(names ? ['Ism'] : []), 'Guruh', 'Tadqiqot guruhi',
    ...PHASES.flatMap(([, n]) => [...M.map(m => `${n}: ${m}`), `${n}: oʻrtacha`, `${n}: daraja`]),
    ...M.map(m => `Oʻyin ${m}, %`), 'Oʻtilgan bekatlar', 'Bekatlar soni', 'Oʻrtacha natija, %', 'Oʻyin vaqti, daq', 'Faol kunlar'];
  const list = students.slice().sort((a, b) => (G[a.group_id]?.name || '').localeCompare(G[b.group_id]?.name || '') || codeOf(a.id).localeCompare(codeOf(b.id)));
  const rows = list.map(s => {
    const g = G[s.group_id], x = extra(s);
    return [codeOf(s.id), ...(names ? [s.name] : []), g?.name || '', COHORT_NAME[g?.cohort] || '',
      ...PHASES.flatMap(([p]) => {
        const sc = A[s.id]?.[p], m = sc ? meanOf(sc) : null;
        return [...CRIT.map(([c]) => (ok(Number(sc?.[c])) ? Number(sc[c]) : null)), r2(m), m == null ? '' : LV[levelFromMean(m)]];
      }),
      ...CRIT.map(([c]) => x.skills?.[c] ?? null), x.done, x.total, x.avg, x.minutes, x.days];
  });
  return [head, ...rows];
}

/** Excel uchun xulosa jadvallari (dissertatsiya jadvallari koʻrinishida) */
export function summaryRows(sum, eng = null) {
  const out = [], bold = [];
  const add = (r, b = false) => { if (b) bold.push(out.length); out.push(r); };
  const keys = Object.keys(sum.cohorts);
  add(['1-jadval. Etnomadaniy rivojlanish darajalari taqsimoti (umumiy)'], true);
  add(['Guruh', 'Bosqich', 'Bolalar soni', 'Boshlangʻich', '%', 'Oʻrta', '%', 'Yuqori', '%', 'Oʻrtacha ball', 'Standart ogʻish'], true);
  for (const k of keys) for (const [p, pn] of PHASES) {
    const o = sum.cohorts[k].ph[p].overall;
    if (!o.n) continue;
    add([COHORT_NAME[k], pn, o.n, o.dist.c[0], o.dist.p[0], o.dist.c[1], o.dist.p[1], o.dist.c[2], o.dist.p[2], r2(o.mean), r2(o.sd)]);
  }
  add([]);
  add(['2-jadval. Mezonlar boʻyicha oʻrtacha ball (1–3) va oʻsish'], true);
  add(['Mezon', ...keys.flatMap(k => [`${COHORT_NAME[k]}: aniqlovchi`, `${COHORT_NAME[k]}: nazorat`, `${COHORT_NAME[k]}: oʻsish`])], true);
  for (const [c, n] of [...CRIT, ['overall', 'Umumiy']]) {
    add([n, ...keys.flatMap(k => {
      const ph = sum.cohorts[k].ph, a = c === 'overall' ? ph.pre.overall.mean : ph.pre.crit[c].mean, b = c === 'overall' ? ph.post.overall.mean : ph.post.crit[c].mean;
      return [r2(a), r2(b), a != null && b != null ? r2(b - a) : null];
    })]);
  }
  if (sum.chi2.pre || sum.chi2.post || sum.eff) {
    add([]);
    add(['3-jadval. Tajriba va nazorat guruhlarini solishtirish (Pirson χ²)'], true);
    add(['Bosqich', 'χ² (hisoblangan)', 'Erkinlik darajasi', 'χ² (kritik, p=0,05)', 'p', 'Xulosa'], true);
    const E = sum.cohorts.exp, C = sum.cohorts.ctrl;
    for (const [p, pn] of [['pre', PHASE_NAME.pre], ['post', PHASE_NAME.post]]) {
      const t = sum.chi2[p];
      if (t) add([pn, t.chi2, t.df, t.crit, t.p, chiText(t)]);
      else if (E?.ph[p].n && C?.ph[p].n) add([pn, '—', '—', '—', '—', 'Darajalar taqsimoti bir xil — farq yoʻq']);
    }
    if (sum.eff) add(['Samaradorlik koeffitsienti (tajriba oʻrtachasi / nazorat oʻrtachasi, nazorat bosqichida)', sum.eff]);
  }
  const W = Object.entries(sum.within || {}).filter(([, w]) => w.overall);
  if (W.length) {
    add([]);
    add(['4-jadval. Aniqlovchi va nazorat bosqichlari orasidagi oʻzgarish (Vilkokson T-mezoni)'], true);
    add(['Guruh', 'Mezon', 'Bolalar soni', 'Aniqlovchi: oʻrtacha', 'Nazorat: oʻrtacha', 'Oʻsgan', 'Pasaygan', 'Oʻzgarmagan', 'T', 'Z', 'p', 'r', 'Samara', 'Xulosa'], true);
    for (const [k, w] of W) for (const [c, n] of [...CRIT, [null, 'Umumiy']]) {
      const t = c ? w.crit[c] : w.overall;
      if (t) add([COHORT_NAME[k], n, t.n, r2(t.meanA), r2(t.meanB), t.up, t.down, t.same, r2(t.T), r2(t.z), r4(t.p), r2(t.r), effName(t.r), wText(t)]);
    }
  }
  const B = sum.between || {};
  if (B.pre || B.post || B.gain) {
    add([]);
    add(['5-jadval. Tajriba va nazorat guruhlarini solishtirish (Mann–Uitni U-mezoni)'], true);
    add(['Koʻrsatkich', 'Tajriba: n', 'Nazorat: n', 'Tajriba: oʻrtacha', 'Nazorat: oʻrtacha', 'Tajriba: oʻrtacha rang', 'Nazorat: oʻrtacha rang', 'U', 'Z', 'p', 'r', 'Samara', 'Xulosa'], true);
    for (const [p, label] of BETWEEN) {
      const t = B[p];
      if (t) add([label, t.n1, t.n2, r2(t.mean1), r2(t.mean2), r2(t.rank1), r2(t.rank2), r2(t.U), r2(t.z), r4(t.p), r2(t.r), effName(t.r), uText(t)]);
    }
  }
  if (hasRho(eng)) {
    const who = eng.scope === 'exp' ? 'tajriba guruhi' : 'barcha bolalar';
    const tab = (title, items, label) => {
      add([]);
      add([title], true);
      add(['Koʻrsatkich', 'Bolalar soni', 'ρ (Spirmen)', 'p', 'Bogʻliqlik', 'Xulosa'], true);
      for (const x of items) add([label(x), x.t.n, x.t.rho == null ? null : r2(x.t.rho), r4(x.t.p), rhoName(x.t.rho), rhoText(x.t)]);
    };
    tab(`6-jadval. Oʻyindagi faollik va oʻsish (nazorat − aniqlovchi) oʻrtasidagi bogʻliqlik, ${who}`, eng.gain, x => `${x.label} ↔ oʻsish`);
    tab(`7-jadval. Oʻyin natijasi va pedagog bahosining (nazorat bosqichi) muvofiqligi, ${who}`, eng.valid, x => x.label);
  }
  const txt = reportText(sum, eng);
  if (txt.length) {
    add([]);
    add(['Natijalar matni (dissertatsiya uchun qoralama)'], true);
    for (const t of txt) add([t]);
  }
  return { rows: out, bold };
}

const r4 = x => (x == null ? null : Math.round(x * 10000) / 10000);
const dec = x => (x == null ? '—' : String(r2(x)).replace('.', ','));
const sig = p => p < 0.05;
export const BETWEEN = [['pre', 'Aniqlovchi bosqich: umumiy ball'], ['post', 'Nazorat bosqichi: umumiy ball'], ['gain', 'Oʻsish (nazorat − aniqlovchi)']];
/** Vilkokson natijasi xulosasi */
export const wText = t => (!t ? '' : !t.m ? 'Oʻzgarish yoʻq' : `${t.wPlus >= t.wMinus ? 'Oʻsish' : 'Pasayish'} statistik ${sig(t.p) ? 'ahamiyatli (p < 0,05)' : 'ahamiyatsiz'}`);
/** Mann–Uitni natijasi xulosasi */
export const uText = t => (!t ? '' : `Farq statistik ${sig(t.p) ? 'ahamiyatli (p < 0,05)' : 'ahamiyatsiz'}`);
const IN = { exp: 'Tajriba guruhida', ctrl: 'Nazorat guruhida', all: 'Barcha bolalarda' };
const wStat = t => `T = ${dec(t.T)}, Z = ${dec(t.z)}, ${pText(t.p)}, r = ${dec(t.r)}`;
const uStat = t => `U = ${dec(t.U)}, Z = ${dec(t.z)}, ${pText(t.p)}, r = ${dec(t.r)}`;

/**
 * Dissertatsiyaning natijalar boʻlimi uchun qoralama matn (paragraflar roʻyxati).
 * Faqat hisoblangan raqamlardan tuziladi — tadqiqotchi tahrirlab ishlatadi.
 */
export function reportText(sum, eng = null) {
  const W = sum.within || {}, B = sum.between || {}, out = [];
  const anyW = Object.values(W).some(w => w.overall);
  if (!anyW && !B.pre && !B.post) return out;
  const rho = rhoParas(eng);
  out.push('Diagnostika ballari tartibli (1–3) shkalada boʻlgani uchun noparametrik mezonlar qoʻllandi: bir guruhning ikki bosqichi Vilkokson T-mezoni, tajriba va nazorat guruhlari Mann–Uitni U-mezoni bilan solishtirildi. Ahamiyatlilik darajasi α = 0,05; samara kattaligi r = |Z| / √N (0,1 — kichik, 0,3 — oʻrtacha, 0,5 — katta).');
  if (B.pre) {
    const t = B.pre;
    out.push(`Aniqlovchi bosqichda tajriba guruhi (n = ${t.n1}) va nazorat guruhi (n = ${t.n2}) bolalarining oʻrtacha bali mos ravishda ${dec(t.mean1)} va ${dec(t.mean2)} ni tashkil etdi. Guruhlar orasidagi farq statistik ${sig(t.p) ? `ahamiyatli (${uStat(t)}): guruhlar tajriba boshida teng boʻlmagan, shuning uchun asosiy xulosa oʻsish koʻrsatkichi boʻyicha chiqariladi` : `ahamiyatsiz (${uStat(t)}), yaʼni tajriba boshida guruhlar bir xil darajada boʻlgan`}.`);
  }
  for (const [k, w] of Object.entries(W)) {
    const t = w.overall;
    if (!t) continue;
    const dir = !t.m ? 'oʻzgarmadi' : t.wPlus >= t.wMinus ? 'oshdi' : 'kamaydi';
    const crit = CRIT.map(([c], i) => [`M${i + 1}`, w.crit[c]]).filter(([, x]) => x && x.m);
    const up = crit.filter(([, x]) => sig(x.p) && x.wPlus > x.wMinus).map(([m]) => m);
    const seen = [t.up && `${t.up} bolada oʻsish`, t.down && `${t.down} bolada pasayish`].filter(Boolean).join(', ');
    const parts = [seen && seen + ' kuzatildi', t.same && `${t.same} bolada oʻzgarish boʻlmadi`].filter(Boolean).join(', ');
    out.push(`${IN[k]} (n = ${t.n}) umumiy oʻrtacha ball aniqlovchi bosqichdagi ${dec(t.meanA)} dan nazorat bosqichida ${dec(t.meanB)} ga ${dir}: ${parts}. ${t.m ? `Vilkokson mezoni boʻyicha bu oʻzgarish statistik ${sig(t.p) ? 'ahamiyatli' : 'ahamiyatsiz'} (${wStat(t)}${sig(t.p) ? `, samara ${effName(t.r)}` : ''}).` : ''}${crit.length ? ` Mezonlar boʻyicha statistik ahamiyatli oʻsish: ${up.length ? up.join(', ') : 'hech bir mezonda kuzatilmadi'}.` : ''}`.replace(/\s+$/, ''));
  }
  if (B.post) {
    const t = B.post;
    out.push(`Nazorat bosqichida tajriba guruhining oʻrtacha bali ${dec(t.mean1)}, nazorat guruhiniki ${dec(t.mean2)} boʻldi; farq statistik ${sig(t.p) ? 'ahamiyatli' : 'ahamiyatsiz'} (${uStat(t)}).`);
  }
  if (B.gain) {
    const t = B.gain, better = t.mean1 > t.mean2;
    out.push(`Oʻsish (nazorat bosqichi bali − aniqlovchi bosqich bali) tajriba guruhida oʻrtacha ${dec(t.mean1)}, nazorat guruhida ${dec(t.mean2)} ballni tashkil etdi; guruhlar orasidagi farq statistik ${sig(t.p) ? 'ahamiyatli' : 'ahamiyatsiz'} (${uStat(t)}).`);
    out.push(sig(t.p) && better
      ? `Demak, «Musiqiy ertaklar olamiga sayohat» kvest-oʻyini qoʻllangan tajriba guruhida bolalarning etnomadaniy musiqiy rivojlanishi nazorat guruhiga nisbatan statistik ahamiyatli darajada yuqori boʻldi (samara ${effName(t.r)}).`
      : better
        ? 'Tajriba guruhida oʻsish nazorat guruhidagidan yuqori boʻlsa-da, farq statistik jihatdan tasdiqlanmadi. Bunga tanlanma kichikligi yoki tajriba muddati qisqaligi sabab boʻlishi mumkin; xulosa ehtiyotkorlik bilan chiqarilishi lozim.'
        : 'Tajriba guruhining nazorat guruhidan ustunligi kuzatilmadi; natijalarni tajriba sharoitlari (oʻyin chastotasi, nazorat guruhiga taʼsir) bilan birga tahlil qilish lozim.');
  }
  // bogʻliqlik paragraflari yakuniy xulosadan oldin turadi
  out.splice(B.gain ? out.length - 1 : out.length, 0, ...rho);
  return out;
}

const rhoItem = x => `${x.label[0].toLowerCase() + x.label.slice(1)} (ρ = ${dec(x.t.rho)}, ${pText(x.t.p)})`;
function rhoParas(eng) {
  if (!hasRho(eng)) return [];
  const out = [], who = eng.scope === 'exp' ? 'Tajriba guruhida' : 'Barcha bolalarda';
  const G = eng.gain.filter(x => x.t.rho != null), sg = G.filter(x => x.t.p < 0.05), ns = G.filter(x => x.t.p >= 0.05);
  if (G.length) {
    out.push(`${who} oʻyindagi faollik va diagnostika natijasining oʻsishi (nazorat − aniqlovchi bosqich) oʻrtasidagi bogʻliqlik Spirmen ranglar korrelyatsiyasi (ρ) bilan tekshirildi (n = ${G[0].t.n}). ${sg.length
      ? `Statistik ahamiyatli bogʻliqlik: ${sg.map(x => `${rhoItem(x)} — ${rhoName(x.t.rho)}`).join('; ')}.`
      : 'Statistik ahamiyatli bogʻliqlik aniqlanmadi.'}${ns.length ? ` Ahamiyatsiz: ${ns.map(rhoItem).join('; ')}.` : ''}${sg.some(x => x.t.rho > 0) ? ' Bu oʻyinga koʻproq jalb qilingan bolalarda musiqiy rivojlanish yuqoriroq boʻlganini koʻrsatadi (korrelyatsiya sabab-oqibatni isbotlamaydi).' : ''}`);
  }
  const V = eng.valid.filter(x => x.t.rho != null);
  if (V.length) {
    const all = V.find(x => x.k === 'overall'), crit = V.filter(x => x.k !== 'overall'), ok = crit.filter(x => x.t.p < 0.05 && x.t.rho > 0);
    out.push(`Oʻyin topshiriqlari natijasi (%) va pedagogning nazorat bosqichidagi bahosi oʻrtasidagi muvofiqlik ham tekshirildi.${all ? ` Umumiy koʻrsatkich boʻyicha ${rhoName(all.t.rho)} bogʻliqlik (ρ = ${dec(all.t.rho)}, ${pText(all.t.p)}${all.t.p < 0.05 ? '' : ', statistik ahamiyatsiz'}).` : ''}${crit.length ? ` Mezonlar boʻyicha statistik ahamiyatli musbat muvofiqlik: ${ok.length ? ok.map(x => x.label.split('.')[0]).join(', ') : 'aniqlanmadi'}.` : ''}${all && all.t.p < 0.05 && all.t.rho > 0 ? ' Demak, oʻyin topshiriqlari pedagog baholaydigan musiqiy koʻnikmalarni aks ettiradi va undan diagnostika vositasi sifatida ham foydalanish mumkin.' : ''}`);
  }
  return out;
}

export const chiText = t => (t.significant ? 'Farq statistik ahamiyatli (p < 0,05)' : 'Farq statistik ahamiyatsiz') + (t.small ? '; kutilgan chastota < 5 — natijani ehtiyotkorlik bilan talqin qiling' : '');
