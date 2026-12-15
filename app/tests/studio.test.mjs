// «Ijodxona»: Bastakor nota mantigʻi va DJ pulti naqshlari
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, placeNote, songEvents, validSong, DEMOS, staffY, yToDeg, DJ_TRACKS, DJ_LOOP, djEvents, COMPOSER_INST } from '../src/game/studio.js';
import { INST } from '../src/lib/instruments.js';

const empty = () => Array(STEPS).fill(null);

test('chorak va yarim notalarni qoʻyish, oʻchirish', () => {
  let a = placeNote(empty(), 0, 4);
  assert.equal(a[0], 4);
  a = placeNote(a, 1, 2, 2);
  assert.deepEqual(a.slice(0, 4), [4, 2, -1, null]);
  // takt oxirida yarim nota sigʻmaydi — chorak boʻlib qoladi
  a = placeNote(a, 3, 5, 2);
  assert.deepEqual(a.slice(0, 5), [4, 2, -1, 5, null]);
  // yarim notaning davomiga yangi nota qoʻyilsa, oldingisi chorak boʻladi
  a = placeNote(a, 2, 7);
  assert.deepEqual(a.slice(0, 4), [4, 2, 7, 5]);
  // yarim nota ustiga chorak — davom belgisi tozalanadi
  a = placeNote(placeNote(empty(), 4, 1, 2), 4, 3);
  assert.deepEqual(a.slice(4, 6), [3, null]);
  // oʻchirish
  a = placeNote(placeNote(empty(), 8, 0, 2), 8, null);
  assert.deepEqual(a.slice(8, 10), [null, null]);
  assert.ok(validSong(a));
});

test('kuy hodisalari va tekshiruv', () => {
  const a = [0, 1, -1, 2, null, 3, null, null, ...Array(8).fill(null)];
  assert.deepEqual(songEvents(a), [[0, 0, 1], [1, 1, 2], [2, 3, 1], [3, 5, 1]]);
  assert.ok(validSong(a));
  assert.ok(!validSong([-1, ...Array(15).fill(null)]));
  assert.ok(!validSong([0, 1, 2, 3, -1, ...Array(11).fill(null)])); // takt boshida davom belgisi
  assert.ok(!validSong([0, 8, ...Array(14).fill(null)]));
  assert.ok(!validSong(Array(15).fill(null)));
  for (const [n, d] of DEMOS) assert.ok(validSong(d), n);
});

test('nota yoʻli: pozitsiya ↔ nota', () => {
  assert.equal(staffY(2), 150); // Mi — birinchi chiziq
  assert.equal(staffY(4), 134); // Sol — ikkinchi chiziq
  assert.equal(staffY(6), 118); // Si — uchinchi chiziq
  assert.equal(staffY(0), 166); // Do — qoʻshimcha chiziq
  for (let p = 0; p < 8; p++) { assert.equal(yToDeg(staffY(p)), p); assert.equal(yToDeg(staffY(p) + 3), p); }
  assert.equal(yToDeg(400), 0);
  assert.equal(yToDeg(-50), 7);
});

test('DJ: har bir trek 4 taktli halqada tovush beradi', () => {
  const mine = [0, 2, 4, -1, ...Array(12).fill(null)];
  for (const [id] of DJ_TRACKS) {
    let n = 0;
    for (let s = 0; s < DJ_LOOP; s++) n += djEvents(id, s, mine).length;
    assert.ok(n > 0, id);
  }
  assert.deepEqual(djEvents('doira', 0), [['doira', 'bum']]);
  assert.deepEqual(djEvents('doira', 4), [['doira', 'tak']]);
  assert.deepEqual(djEvents('beat', 0), [['kick', 'kick']]);
  assert.deepEqual(djEvents('beat', 2), [['hat', 'hat']]);
  assert.deepEqual(djEvents('bass', 16)[0].slice(1), [45, 2]); // 2-takt: Lya (A2)
  assert.deepEqual(djEvents('kuyim', 8, mine), [['kuyim', 67, 8]]); // Sol, yarim nota
  assert.deepEqual(djEvents('kuyim', 12, mine), []);
  assert.deepEqual(djEvents('kuyim', 0, null), []);
  assert.deepEqual(djEvents('doira', DJ_LOOP), djEvents('doira', 0));
  assert.deepEqual(djEvents('doira', -64), djEvents('doira', 0));
});

test('Bastakor cholgʻulari mavjud va kuyli', () => {
  for (const i of COMPOSER_INST) assert.ok(INST[i] && !INST[i].hits && !INST[i].keys, i);
});
