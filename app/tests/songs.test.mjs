// «Chalishni oʻrganamiz»: kuylar kutubxonasi — yozuv, har bir cholgʻuda 30 ta dars, diapazonga sigʻishi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMel, parseRhy, SONGS, RHYTHMS_M, RHYTHMS_Z, lessonsFor, lessonNotes, fitShift, PER, EXTRA } from '../src/lib/songs.js';
import { INSTRUMENTS, INST } from '../src/lib/instruments.js';
import { rangeOf, isBlack } from '../src/lib/ranges.js';

test('Nota va ritm yozuvi', () => {
  assert.deepEqual(parseMel('c d#+2 bb-/ r. g//'), [[60, 1], [75, 2], [58, 0.5], [null, 1.5], [67, 0.25]]);
  assert.deepEqual(parseMel('b b- e+/. a3'), [[71, 1], [59, 1], [76, 0.75], [69, 3]]);
  assert.deepEqual(parseRhy('B t/ s2 r B//'), [[0, 1], [1, 0.5], [2, 2], [null, 1], [0, 0.25]]);
  assert.throws(() => parseMel('h4'));
  assert.throws(() => parseRhy('x'));
});

test('Kutubxona: nomlar yagona, kuylar yetarli', () => {
  const ids = SONGS.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, 'kuy id takrorlanmasin');
  assert.ok(SONGS.length >= 100);
  assert.equal(SONGS.filter(s => s.g.includes('uzbek') && !/torli|nafas|kamon/.test(s.g.join())).length, 30);
  for (const g of ['torli', 'nafas', 'kamon']) assert.equal(SONGS.filter(s => s.g.includes(g) && s.g.includes('uzbek') && s.d.includes('ushbu ilova uchun yozilgan')).length, EXTRA, g);
  assert.equal(RHYTHMS_M.length, 30); assert.equal(RHYTHMS_Z.length, 30);
  for (const s of SONGS) {
    assert.ok(/^[a-z0-9]+$/.test(s.id), s.id);
    assert.ok(s.n && s.d && s.bpm >= 50 && s.bpm <= 180 && [1, 2, 3].includes(s.lvl), s.id);
    assert.ok(s.notes.filter(n => n[0] != null).length >= 8, s.id + ' juda qisqa');
  }
});

test('Har bir cholgʻuda 30 ta dars, hammasi haqiqiy diapazonda', () => {
  for (const x of INSTRUMENTS) {
    const L = lessonsFor(x.id), want = x.sec === 'milliy' && L[0]?.kind === 'mel' ? PER + EXTRA : PER;
    assert.equal(L.length, want, `${x.id}: ${L.length}`);
    assert.equal(new Set(L.map(s => s.id)).size, want, x.id + ' takror');
    for (let i = 1; i < L.length; i++) assert.ok(L[i - 1].lvl <= L[i].lvl, x.id + ' daraja tartibi');
    const r = rangeOf(x.id);
    for (const s of L) {
      assert.ok(/^[a-z0-9]+$/.test(s.id));
      if (s.kind === 'mel') {
        for (const [m] of lessonNotes(s)) if (m != null) {
          assert.ok(m >= r.lo && m <= r.hi, `${x.id}/${s.id}: ${m} diapazondan tashqarida`);
          if (r.diat) assert.ok(!isBlack(m), `${x.id}/${s.id}: arfada diyez`);
        }
      } else assert.ok(lessonNotes(s).every(([v]) => v == null || [0, 1, 2].includes(v)));
    }
    if (x.sec === 'milliy' && r) assert.ok(L.every(s => s.g.includes('uzbek')), x.id + ': milliy cholgʻuga oʻzbekona kuylar');
    if (x.sec === 'milliy' && r) { const fam = { chertma: 'torli', urma: 'torli', puflama: 'nafas', kamonli: 'kamon' }[x.fam]; assert.equal(L.filter(s => s.g.includes(fam)).length, EXTRA, x.id + ': oʻz uslubidagi kuylar'); }
  }
  assert.equal(lessonsFor('yoq').length, 0);
});

test('Diapazonga koʻchirish oktavani afzal koʻradi', () => {
  const tw = SONGS.find(s => s.id === 'yulduzcha').notes;
  assert.ok(fitShift('fortepiano', tw) % 12 === 0);
  assert.ok(fitShift('tuba', tw) % 12 === 0);
  assert.ok(fitShift('tuba', tw) < 0);
  assert.equal(INST.karnay && lessonsFor('karnay')[0].kind, 'hit');
  assert.equal(lessonsFor('timpani')[0].kind, 'mel');
});
