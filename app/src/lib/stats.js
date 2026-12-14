// Noparametrik statistik mezonlar — tartibli (ordinal) 1–3 ballar uchun:
//   Vilkokson T-mezoni — bitta guruhning ikki bosqichi (bogʻliq tanlanmalar);
//   Mann–Uitni U-mezoni — ikki mustaqil guruh.
// p qiymati kichik tanlanmada aniq usulda (barcha joylashuvlar sanab chiqiladi, teng
// rangli qiymatlar hisobga olinadi), katta tanlanmada normal yaqinlashuv bilan.
// Samara kattaligi: r = |Z| / √N (Koen: 0,1 — kichik, 0,3 — oʻrtacha, 0,5 — katta).
// DOM'ga bogʻliq emas — Node testlarida ham ishlaydi.

// Abramowitz–Stegun 7.1.26 (x ≥ 0, xatolik < 1,5·10⁻⁷)
export function erfc(x) {
  const t = 1 / (1 + 0.3275911 * x);
  const y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return y * Math.exp(-x * x);
}
/** Standart normal taqsimot funksiyasi Φ(z) */
export const normCdf = z => (z >= 0 ? 1 - 0.5 * erfc(z / Math.SQRT2) : 0.5 * erfc(-z / Math.SQRT2));

// Suzuvchi nuqta xatosi (masalan, 2,2 − 1,4 ≠ 2,4 − 1,6) teng qiymatlarni ajratib yubormasligi uchun
const key = v => Math.round(v * 1e6);

/** Oʻrtacha ranglar (1 dan boshlab) va teng qiymatlar guruhlari oʻlchamlari */
export function ranks(xs) {
  const idx = xs.map((v, i) => [key(v), i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(xs.length), ties = [];
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const avg = (i + j + 2) / 2;
    for (let k = i; k <= j; k++) r[idx[k][1]] = avg;
    if (j > i) ties.push(j - i + 1);
    i = j + 1;
  }
  return { r, ties };
}

export function median(xs) {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const fin = v => typeof v === 'number' && Number.isFinite(v);
const tieSum = ties => ties.reduce((s, t) => s + t ** 3 - t, 0);

/**
 * Vilkokson T-mezoni (ishorali ranglar).
 * @param {[number, number][]} pairs [oldin, keyin] juftliklari
 */
export function wilcoxon(pairs) {
  const P = pairs.filter(([a, b]) => fin(a) && fin(b));
  const n = P.length;
  if (!n) return null;
  const d = P.map(([a, b]) => key(b - a) / 1e6), nz = d.filter(x => x !== 0), m = nz.length;
  const up = nz.filter(x => x > 0).length;
  const base = { n, m, up, down: m - up, same: n - m, meanA: mean(P.map(p => p[0])), meanB: mean(P.map(p => p[1])), medA: median(P.map(p => p[0])), medB: median(P.map(p => p[1])) };
  if (!m) return { ...base, wPlus: 0, wMinus: 0, T: 0, z: 0, p: 1, exact: true, r: 0 };
  const { r, ties } = ranks(nz.map(Math.abs));
  const total = (m * (m + 1)) / 2, wPlus = nz.reduce((s, x, i) => s + (x > 0 ? r[i] : 0), 0), wMinus = total - wPlus;
  const v = (m * (m + 1) * (2 * m + 1)) / 24 - tieSum(ties) / 48;
  const z = v > 0 ? Math.abs(wPlus - total / 2) / Math.sqrt(v) : 0;
  const exact = m <= 50;
  let p;
  if (exact) {
    // Har bir farq ishorasi ½ ehtimol bilan: W+ ning aniq taqsimoti (ranglar ikkilantirilib butun son qilinadi)
    const w = r.map(x => Math.round(x * 2)), T2 = w.reduce((a, b) => a + b, 0), cnt = new Float64Array(T2 + 1);
    cnt[0] = 1;
    for (const x of w) for (let s = T2; s >= x; s--) cnt[s] += cnt[s - x];
    const dev = Math.abs(2 * Math.round(wPlus * 2) - T2);
    let hit = 0;
    for (let s = 0; s <= T2; s++) if (cnt[s] && Math.abs(2 * s - T2) >= dev) hit += cnt[s];
    p = hit / 2 ** m;
  } else p = 2 * (1 - normCdf(z));
  return { ...base, wPlus, wMinus, T: Math.min(wPlus, wMinus), z: -z, p: Math.min(1, p), exact, r: z / Math.sqrt(n) };
}

/**
 * Mann–Uitni U-mezoni.
 * @param {number[]} a birinchi guruh qiymatlari
 * @param {number[]} b ikkinchi guruh qiymatlari
 */
export function mannWhitney(a, b) {
  const A = a.filter(fin), B = b.filter(fin), n1 = A.length, n2 = B.length, N = n1 + n2;
  if (!n1 || !n2) return null;
  const { r, ties } = ranks([...A, ...B]);
  const R1 = r.slice(0, n1).reduce((s, x) => s + x, 0), U1 = R1 - (n1 * (n1 + 1)) / 2;
  const v = ((n1 * n2) / 12) * (N + 1 - tieSum(ties) / (N * (N - 1)));
  const z = v > 0 ? Math.abs(U1 - (n1 * n2) / 2) / Math.sqrt(v) : 0;
  const base = {
    n1, n2, mean1: mean(A), mean2: mean(B), med1: median(A), med2: median(B),
    rank1: R1 / n1, rank2: ((N * (N + 1)) / 2 - R1) / n2, U: Math.min(U1, n1 * n2 - U1), z: -z, r: z / Math.sqrt(N)
  };
  if (!(v > 0)) return { ...base, p: 1, exact: true };
  const exact = N <= 60;
  let p;
  if (exact) {
    // n1 ta rangning tasodifiy tanlanmasi yigʻindisining aniq taqsimoti: dp[k][s]
    const w = r.map(x => Math.round(x * 2)), T2 = w.reduce((x, y) => x + y, 0);
    const dp = Array.from({ length: n1 + 1 }, () => new Float64Array(T2 + 1));
    dp[0][0] = 1;
    w.forEach((x, i) => {
      for (let k = Math.min(i + 1, n1); k >= 1; k--) {
        const to = dp[k], from = dp[k - 1];
        for (let s = T2; s >= x; s--) if (from[s - x]) to[s] += from[s - x];
      }
    });
    const dev = Math.abs(N * Math.round(R1 * 2) - n1 * T2);
    let hit = 0, all = 0;
    dp[n1].forEach((c, s) => { if (!c) return; all += c; if (Math.abs(N * s - n1 * T2) >= dev) hit += c; });
    p = hit / all;
  } else p = 2 * (1 - normCdf(z));
  return { ...base, p: Math.min(1, p), exact };
}

/** Samara kattaligi (Koen) */
export const effName = r => (r == null ? '' : r < 0.1 ? 'juda kichik' : r < 0.3 ? 'kichik' : r < 0.5 ? 'oʻrtacha' : 'katta');
/** p ni matn sifatida: «p = 0,032» yoki «p < 0,001» */
export const pText = p => (p == null ? '' : p < 0.001 ? 'p < 0,001' : 'p = ' + p.toFixed(3).replace('.', ','));
