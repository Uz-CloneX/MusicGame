// Tadqiqot hisob-kitoblari va .xlsx yozuvchisi testi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meanOf, levelFromMean, dist, describe, chi2, summarize, summaryRows, researchRows, codeOf } from '../src/lib/research.js';
import { buildXlsx } from '../src/lib/xlsx.js';

test('oʻrtacha ball va daraja', () => {
  assert.equal(meanOf({ c1: 1, c2: 3 }), 2);
  assert.equal(meanOf({ c1: 4, c9: 3 }), null, 'notoʻgʻri qiymat va kalit hisobga olinmaydi');
  assert.deepEqual([1, 1.6, 1.8, 2.2, 2.4, 3].map(levelFromMean), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(dist([1, 2, 2, 3, 0, 5]), { n: 4, c: [1, 2, 1], p: [25, 50, 25] });
  const d = describe([1, 2, 3]);
  assert.equal(d.mean, 2); assert.equal(d.sd, 1);
});

test('Pirson χ²: maʼlum qiymatlar bilan', () => {
  const t = chi2([10, 20, 10], [20, 15, 5]);
  assert.equal(t.df, 2); assert.equal(t.chi2, 5.71); assert.equal(t.p, 0.0574); assert.equal(t.significant, false);
  const u = chi2([10, 0, 10], [5, 0, 15]);
  assert.equal(u.df, 1, 'boʻsh ustun tashlanadi'); assert.equal(u.chi2, 2.67);
  assert.ok(Math.abs(u.p - 0.1025) < 0.001);
  const s = chi2([2, 18, 20], [15, 20, 5]);
  assert.equal(s.significant, true);
  assert.equal(chi2([0, 0, 0], [1, 2, 3]), null);
});

const groups = [{ id: 'g1', name: 'Lola', cohort: 'exp' }, { id: 'g2', name: 'Gul', cohort: 'ctrl' }];
const students = [
  { id: 'aaaaaaaa-1111', group_id: 'g1', name: 'Ali' }, { id: 'bbbbbbbb-2222', group_id: 'g1', name: 'Vali' },
  { id: 'cccccccc-3333', group_id: 'g2', name: 'Laylo' }, { id: 'dddddddd-4444', group_id: 'g2', name: 'Zuhra' }
];
const all = s => ({ c1: s, c2: s, c3: s, c4: s, c5: s });
const assessments = [
  { student_id: 'aaaaaaaa-1111', phase: 'pre', scores: all(1) }, { student_id: 'aaaaaaaa-1111', phase: 'post', scores: all(3) },
  { student_id: 'bbbbbbbb-2222', phase: 'pre', scores: all(2) }, { student_id: 'bbbbbbbb-2222', phase: 'post', scores: all(3) },
  { student_id: 'cccccccc-3333', phase: 'pre', scores: all(1) }, { student_id: 'cccccccc-3333', phase: 'post', scores: all(2) },
  { student_id: 'dddddddd-4444', phase: 'pre', scores: all(2) }, { student_id: 'dddddddd-4444', phase: 'post', scores: all(2) }
];

test('tajriba va nazorat guruhlari xulosasi', () => {
  const s = summarize({ students, groups, assessments });
  assert.deepEqual(Object.keys(s.cohorts), ['exp', 'ctrl']);
  assert.equal(s.cohorts.exp.ph.pre.overall.mean, 1.5);
  assert.equal(s.cohorts.exp.ph.post.overall.mean, 3);
  assert.deepEqual(s.cohorts.exp.ph.post.overall.dist.c, [0, 0, 2]);
  assert.equal(s.cohorts.ctrl.ph.post.crit.c1.mean, 2);
  assert.equal(s.eff, 1.5, 'samaradorlik = 3 / 2');
  assert.ok(s.chi2.post);
  const { rows, bold } = summaryRows(s);
  assert.ok(rows.some(r => r[0] === 'Umumiy' && r[3] === 1.5), 'tajriba guruhida oʻsish 1,5');
  assert.ok(bold.length >= 4);
  const same = summarize({ students, groups, assessments: assessments.map(a => (a.phase === 'pre' ? { ...a, scores: all(1) } : a)) });
  assert.equal(same.chi2.pre, null);
  assert.ok(summaryRows(same).rows.some(r => r[0] === 'Aniqlovchi bosqich' && /bir xil/.test(r[5])), 'taqsimot bir xil boʻlsa ham qator chiqadi');
  // guruhlar belgilanmagan boʻlsa — barcha bolalar bitta toʻplam
  const none = summarize({ students, groups: groups.map(g => ({ ...g, cohort: null })), assessments });
  assert.deepEqual(Object.keys(none.cohorts), ['all']);
  assert.equal(none.eff, null);
});

test('bolalar jadvali: anonim kod, ism faqat soʻralganda', () => {
  const extra = () => ({ skills: { c1: 80 }, done: 3, total: 6, avg: 75, minutes: 12, days: 2 });
  const rows = researchRows({ students, groups, assessments, extra });
  assert.equal(rows.length, 5);
  assert.equal(rows[0][0], 'Kod');
  assert.ok(!rows.flat().includes('Ali'), 'ism chiqmaydi');
  assert.equal(codeOf('aaaaaaaa-1111'), 'B-AAAAAA');
  const named = researchRows({ students, groups, assessments, extra, names: true });
  assert.ok(named.flat().includes('Ali'));
  assert.equal(rows[1].length, rows[0].length, 'ustunlar soni sarlavha bilan bir xil');
});

test('.xlsx: toʻgʻri ZIP tuzilmasi', () => {
  const b = buildXlsx([{ name: 'Bolalar', rows: [['Kod', 'Ball'], ['B-1', 2.4], ['<&>', null]], freeze: true }, { name: 'Xulosa', rows: [['A']] }]);
  const v = new DataView(b.buffer);
  assert.equal(v.getUint32(0, true), 0x04034b50);
  const eocd = b.length - 22;
  assert.equal(v.getUint32(eocd, true), 0x06054b50);
  assert.equal(v.getUint16(eocd + 10, true), 7, '5 ta xizmat fayli + 2 varaq');
  const txt = new TextDecoder().decode(b);
  assert.ok(txt.includes('<v>2.4</v>'), 'son son sifatida yoziladi');
  assert.ok(txt.includes('&lt;&amp;&gt;'), 'matn ekranlanadi');
});
