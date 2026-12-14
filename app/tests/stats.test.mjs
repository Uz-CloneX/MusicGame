// Noparametrik mezonlar: maʼlum qiymatlar va toʻliq sanab chiqish (brute force) bilan tekshiruv
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ranks, median, normCdf, wilcoxon, mannWhitney, effName, pText } from '../src/lib/stats.js';
import { summarize, summaryRows, reportText } from '../src/lib/research.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('ranglar, mediana, normal taqsimot', () => {
  assert.deepEqual(ranks([10, 20, 20, 30]).r, [1, 2.5, 2.5, 4]);
  assert.deepEqual(ranks([10, 20, 20, 30]).ties, [2]);
  assert.deepEqual(ranks([2.2 - 1.4, 2.4 - 1.6]).r, [1.5, 1.5], 'suzuvchi nuqta xatosi teng qiymatni ajratmaydi');
  assert.equal(median([3, 1, 2]), 2); assert.equal(median([4, 1, 2, 3]), 2.5); assert.equal(median([]), null);
  near(normCdf(0), 0.5); near(normCdf(1.959964), 0.975, 1e-5); near(normCdf(-1.959964), 0.025, 1e-5);
  assert.equal(effName(0.05), 'juda kichik'); assert.equal(effName(0.35), 'oʻrtacha'); assert.equal(effName(0.6), 'katta');
  assert.equal(pText(0.0004), 'p < 0,001'); assert.equal(pText(0.0321), 'p = 0,032');
});

test('Vilkokson: maʼlum qiymatlar', () => {
  const t = wilcoxon([1, 2, 3, 4, 5, 6].map(d => [1, 1 + d]));
  assert.equal(t.wPlus, 21); assert.equal(t.T, 0); assert.equal(t.up, 6);
  near(t.p, 2 / 64, 1e-12); // aniq: faqat «hammasi +» va «hammasi −»
  assert.ok(t.exact); assert.ok(t.z < 0);
  const z = wilcoxon([[1, 1], [2, 2]]);
  assert.equal(z.p, 1); assert.equal(z.same, 2); assert.equal(z.r, 0);
  assert.equal(wilcoxon([]), null);
});

// Teng ranglar bilan ham aniq p ni barcha 2^m ishora joylashuvini sanab tekshiramiz
function bruteW(diffs) {
  const nz = diffs.filter(d => d !== 0), { r } = ranks(nz.map(Math.abs)), m = nz.length, tot = m * (m + 1) / 2;
  const obs = nz.reduce((s, d, i) => s + (d > 0 ? r[i] : 0), 0), dev = Math.abs(obs - tot / 2);
  let hit = 0;
  for (let mask = 0; mask < 1 << m; mask++) {
    let w = 0;
    for (let i = 0; i < m; i++) if (mask & (1 << i)) w += r[i];
    if (Math.abs(w - tot / 2) >= dev - 1e-9) hit++;
  }
  return hit / 2 ** m;
}
test('Vilkokson: aniq p = toʻliq sanash (teng ranglar bilan)', () => {
  const cases = [[1, 1, 1, -1, 2, 0, 1], [0.4, 0.4, -0.2, 0.6, 0.6, 0.6, 0.2, -0.4, 1], [2, -1, 1, 1, -2, 1, 1, 1, 2, 0, 0]];
  for (const d of cases) near(wilcoxon(d.map(x => [1, 1 + x])).p, bruteW(d), 1e-12);
});

function bruteU(a, b) {
  const all = [...a, ...b], { r } = ranks(all), N = all.length, n1 = a.length;
  const R1 = r.slice(0, n1).reduce((s, x) => s + x, 0), mu = n1 * (N + 1) / 2, dev = Math.abs(R1 - mu);
  let hit = 0, tot = 0;
  for (let mask = 0; mask < 1 << N; mask++) {
    let k = 0, s = 0;
    for (let i = 0; i < N; i++) if (mask & (1 << i)) { k++; s += r[i]; }
    if (k !== n1) continue;
    tot++;
    if (Math.abs(s - mu) >= dev - 1e-9) hit++;
  }
  return hit / tot;
}
test('Mann–Uitni: maʼlum qiymatlar va toʻliq sanash', () => {
  const t = mannWhitney([1, 2, 3, 4, 5], [6, 7, 8, 9, 10]);
  assert.equal(t.U, 0); near(t.p, 2 / 252, 1e-12); assert.equal(t.rank1, 3); assert.equal(t.rank2, 8);
  const cases = [
    [[1, 1.4, 1.4, 2, 2.2, 1.8], [1, 1, 1.2, 1.4, 1.6, 2, 1.2]],
    [[2, 2, 3, 3, 3, 1, 2], [1, 1, 2, 2, 1, 2, 3, 1]],
    [[0.4, 0.6, 0.8, 0.2, 1], [0, 0.2, 0.2, 0.4, -0.2, 0]]
  ];
  for (const [a, b] of cases) near(mannWhitney(a, b).p, bruteU(a, b), 1e-12);
  assert.equal(mannWhitney([2, 2], [2, 2, 2]).p, 1, 'hamma qiymat teng — farq yoʻq');
  assert.equal(mannWhitney([], [1]), null);
  // katta tanlanma — normal yaqinlashuv
  const big = mannWhitney(Array.from({ length: 40 }, (_, i) => i % 3 + 1), Array.from({ length: 40 }, (_, i) => (i % 3) + 1.5));
  assert.equal(big.exact, false); assert.ok(big.p > 0 && big.p < 1);
});

test('xulosa: Vilkokson va Mann–Uitni jadvallari, natijalar matni', () => {
  const groups = [{ id: 'g1', name: 'Lola', cohort: 'exp' }, { id: 'g2', name: 'Gul', cohort: 'ctrl' }];
  const students = [], assessments = [];
  const sc = (v, d = 0) => ({ c1: v, c2: v, c3: Math.min(3, v + d), c4: v, c5: v });
  for (let i = 0; i < 10; i++) {
    students.push({ id: 'e' + i, group_id: 'g1' }, { id: 'c' + i, group_id: 'g2' });
    const pre = 1 + (i % 2);
    assessments.push({ student_id: 'e' + i, phase: 'pre', scores: sc(pre) }, { student_id: 'e' + i, phase: 'post', scores: sc(Math.min(3, pre + 1), 1) });
    assessments.push({ student_id: 'c' + i, phase: 'pre', scores: sc(pre) }, { student_id: 'c' + i, phase: 'post', scores: sc(pre, i % 3 === 0 ? 1 : 0) });
  }
  const s = summarize({ students, groups, assessments });
  assert.equal(s.within.exp.overall.n, 10); assert.equal(s.within.exp.overall.up, 10);
  assert.ok(s.within.exp.overall.p < 0.01, 'tajriba guruhida oʻsish ahamiyatli');
  assert.ok(s.between.pre.p > 0.5, 'boshida guruhlar teng');
  assert.ok(s.between.gain.p < 0.01, 'oʻsish tajriba guruhida yuqori');
  const { rows } = summaryRows(s);
  assert.ok(rows.some(r => /^4-jadval/.test(r[0]))); assert.ok(rows.some(r => /^5-jadval/.test(r[0])));
  const txt = reportText(s);
  assert.ok(txt.some(t => /tajriba boshida guruhlar bir xil/.test(t)));
  assert.ok(txt.some(t => /^Demak/.test(t)));
  assert.ok(txt.every(t => !/undefined|NaN|null/.test(t)), 'matnda boʻsh qiymat yoʻq');
  // faqat aniqlovchi bosqich — Vilkokson yoʻq, matn buzilmaydi
  const only = summarize({ students, groups, assessments: assessments.filter(a => a.phase === 'pre') });
  assert.equal(only.within.exp.overall, null); assert.equal(only.between.gain, null);
  assert.ok(reportText(only).every(t => !/undefined|NaN|null/.test(t)));
});
