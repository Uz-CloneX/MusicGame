// Guruh roʻyxati: nusxalangan ismlarni ajratish va bolalarga rasm taqsimlash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNames, freeAvatars } from '../src/lib/roster.js';
import { AVATARS, AV_NAME } from '../src/lib/content.js';
import { IC } from '../src/lib/art.js';

test('roʻyxat: raqamlar, tab, boʻsh qatorlar va takrorlar tozalanadi', () => {
  const t = '1. Aliyev Jasur\r\n2) Karimova   Madina\n\n  3\tToshpoʻlatov\tSardor \n4 - Ali\naliyev jasur\n10.Zarina\n';
  assert.deepEqual(parseNames(t), ['Aliyev Jasur', 'Karimova Madina', 'Toshpoʻlatov Sardor', 'Ali', 'Zarina']);
  assert.deepEqual(parseNames(''), []);
  assert.deepEqual(parseNames(null), []);
  assert.equal(parseNames('x'.repeat(200))[0].length, 80);
});

test('rasmlar: 26 ta, har birining nomi va chizmasi bor', () => {
  assert.ok(AVATARS.length >= 25, 'katta guruh uchun rasmlar yetarli boʻlishi kerak');
  assert.equal(new Set(AVATARS).size, AVATARS.length);
  for (const a of AVATARS) {
    assert.ok(AV_NAME[a], `${a}: nomi yoʻq`);
    assert.ok(IC[a], `${a}: rasmi yoʻq`);
    assert.ok(a.length <= 20, `${a}: bazadagi cheklovdan uzun`);
  }
});

test('rasm taqsimlash: guruhda rasmlar tugamaguncha takrorlanmaydi', () => {
  const av = freeAvatars([], AVATARS.length);
  assert.equal(new Set(av).size, AVATARS.length);
  const used = ['dutor', 'rubob', 'olma'];
  const next = freeAvatars(used, 5);
  assert.ok(next.every(a => !used.includes(a)));
  assert.equal(new Set(next).size, 5);
  // hammasi band boʻlsa, eng kam ishlatilgani qayta beriladi
  const more = freeAvatars([...AVATARS, 'dutor'], 2);
  assert.ok(!more.includes('dutor'));
  assert.equal(new Set(more).size, 2);
  assert.deepEqual(freeAvatars([], 0), []);
});
