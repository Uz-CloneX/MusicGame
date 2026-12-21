// Pilot taqvimi va tajriba sifati hisoblari.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDay, normPilot, validatePilot, pilotStatus, fidelity, suggestPilot, normContact, DAY } from '../src/lib/pilot.js';

test('taklif etilgan reja: ≥ 7 kundan keyingi dushanba, 8 hafta, tekshiruvdan oʻtadi', () => {
  for (const day of ['2026-12-21', '2026-12-24', '2026-12-27', '2027-03-27']) { // dushanba, payshanba, yakshanba, yozgi vaqt oldidan
    const now = at(day), p = suggestPilot(now), s = parseDay(p.start);
    assert.equal(new Date(s).getDay(), 1, day);
    const gap = Math.round((s - parseDay(day)) / DAY);
    assert.ok(gap >= 7 && gap < 14, `${day}: ${gap}`);
    assert.equal(Math.round((parseDay(p.end) - s) / DAY), 55);
    assert.equal(validatePilot(p), '');
    assert.equal(new Date(parseDay(p.post)).getDay(), 5);
  }
});

test('tadqiqotchi maʼlumotlari tozalanadi', () => {
  assert.deepEqual(normContact(null), { researcher: '', phone: '' });
  assert.deepEqual(normContact({ researcher: '  Ali   Valiyev ', phone: '+998 (90) 123-45-67 <b>' }), { researcher: 'Ali Valiyev', phone: '+998 (90) 123-45-67' });
  assert.equal(normContact({ researcher: 'x'.repeat(200) }).researcher.length, 80);
});

const at = (s, h = 10) => parseDay(s) + h * 3600000;
const P = { start: '2027-01-11', end: '2027-03-07', pre: '2027-01-11', mid: '2027-02-08', post: '2027-03-07', minWeekly: 2 };

test('sana: faqat haqiqiy YYYY-MM-DD qabul qilinadi', () => {
  assert.equal(parseDay('2027-02-30'), null);
  assert.equal(parseDay('11.01.2027'), null);
  assert.equal(parseDay(''), null);
  assert.equal(new Date(parseDay('2027-01-11')).getDate(), 11);
});

test('normPilot: notoʻgʻri qiymatlar tozalanadi, minWeekly 1–7 (standart 2)', () => {
  assert.deepEqual(normPilot(null), { start: '', end: '', pre: '', mid: '', post: '', minWeekly: 2 });
  assert.equal(normPilot({ minWeekly: 9 }).minWeekly, 2);
  assert.equal(normPilot({ minWeekly: '3' }).minWeekly, 3);
  assert.equal(normPilot({ start: 'x' }).start, '');
});

test('validatePilot: majburiy sanalar, tartib, chegara', () => {
  assert.equal(validatePilot(P), '');
  assert.match(validatePilot({ start: '2027-01-11' }), /tugashi/);
  assert.match(validatePilot({ ...P, end: '2027-01-01' }), /keyin/);
  assert.match(validatePilot({ ...P, mid: '2027-01-05' }), /tartibi/);
  assert.match(validatePilot({ ...P, post: '2027-06-01' }), /uzoq/);
  assert.match(validatePilot({ ...P, pre: '2027-13-01' }), /notoʻgʻri/);
  assert.equal(validatePilot({ start: P.start, end: P.end }), '');
});

test('pilotStatus: boshlanishidan oldin, davomida, keyin', () => {
  assert.equal(pilotStatus({}).set, false);
  const b = pilotStatus(P, at('2027-01-04'));
  assert.equal(b.state, 'before'); assert.equal(b.week, 0); assert.equal(b.daysToStart, 7);
  assert.deepEqual(b.next, { phase: 'pre', date: '2027-01-11', days: 7 });
  assert.equal(b.weeks, 8);
  const r = pilotStatus(P, at('2027-01-20'));
  assert.equal(r.state, 'running'); assert.equal(r.week, 2);
  assert.equal(r.next.phase, 'mid'); assert.equal(r.next.days, 19);
  const today = pilotStatus(P, at('2027-02-08', 23));
  assert.equal(today.next.phase, 'mid'); assert.equal(today.next.days, 0);
  const d = pilotStatus(P, at('2027-03-10'));
  assert.equal(d.state, 'done'); assert.equal(d.week, 8); assert.equal(d.next, null); assert.equal(d.progress, 1);
});

test('fidelity: tajriba guruhi rejasi, nazorat guruhi «ifloslanishi»', () => {
  const groups = [{ id: 'gE', cohort: 'exp' }, { id: 'gC', cohort: 'ctrl' }, { id: 'gX', cohort: null }];
  const students = [
    { id: 'a', name: 'Ali', group_id: 'gE' }, { id: 'b', name: 'Bek', group_id: 'gE' },
    { id: 'c', name: 'Cho', group_id: 'gC' }, { id: 'd', name: 'Dil', group_id: 'gC' }, { id: 'x', name: 'Xon', group_id: 'gX' }
  ];
  const activity = [
    // Ali: 2 haftada 4 xil kun (bir kunda bir nechta topshiriq — 1 kun)
    { student: 'a', at: at('2027-01-11') }, { student: 'a', at: at('2027-01-11', 11) }, { student: 'a', at: at('2027-01-13') },
    { student: 'a', at: at('2027-01-19') }, { student: 'a', at: at('2027-01-22') },
    // Bek: faqat 1 kun, oxirgi haftada yoʻq
    { student: 'b', at: at('2027-01-12') },
    // pilotdan oldingi faollik hisobga olinmaydi
    { student: 'b', at: at('2027-01-05') }, { student: 'd', at: at('2027-01-03') },
    // nazorat guruhidagi Cho oʻynagan
    { student: 'c', at: at('2027-01-20') }
  ];
  const f = fidelity({ students, groups, activity, pilot: P, now: at('2027-01-24', 18) });
  assert.equal(f.weeks, 2);
  assert.equal(f.exp.n, 2); assert.equal(f.exp.onTrack, 1);
  assert.deepEqual(f.exp.low.map(r => [r.name, r.days, r.perWeek]), [['Bek', 1, 0.5]]);
  assert.deepEqual(f.exp.idle.map(r => r.name), ['Bek']);
  assert.equal(f.exp.avgPerWeek, 1.3);
  assert.deepEqual(f.ctrl.contaminated.map(r => r.name), ['Cho']);
  assert.equal(f.unassigned, 1);
  const ali = f.exp.low.find(r => r.name === 'Ali');
  assert.equal(ali, undefined);
  assert.equal(fidelity({ students, groups, activity, pilot: {} }), null);
});

test('fidelity: birinchi haftada ham kamida 1 hafta deb olinadi; pilot tugagach idle boʻlmaydi', () => {
  const groups = [{ id: 'g', cohort: 'exp' }], students = [{ id: 'a', name: 'Ali', group_id: 'g' }];
  const f1 = fidelity({ students, groups, activity: [{ student: 'a', at: at('2027-01-11') }], pilot: P, now: at('2027-01-12') });
  assert.equal(f1.weeks, 1); assert.equal(f1.exp.low[0].perWeek, 1);
  const f2 = fidelity({ students, groups, activity: [], pilot: P, now: at('2027-04-01') });
  assert.equal(f2.running, false); assert.equal(f2.exp.idle.length, 0); assert.equal(f2.weeks, 8);
  assert.ok(DAY === 86400000);
});
