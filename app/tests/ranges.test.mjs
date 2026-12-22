// Toʻliq cholgʻular: haqiqiy diapazon, dasta pardalari, nota nomlari
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RANGES, rangeOf, notesOf, fretPositions, noteName, latName, isBlack } from '../src/lib/ranges.js';
import { INST } from '../src/lib/instruments.js';
import { nearest, noteMidi } from '../src/lib/instsound.js';
import { hasFull } from '../src/game/fullinst.js';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('Diapazonlar: har bir cholgʻu mavjud va chegaralar toʻgʻri', () => {
  for (const [id, r] of Object.entries(RANGES)) {
    assert.ok(INST[id], `${id} cholgʻular roʻyxatida yoʻq`);
    assert.ok(hasFull(id), id);
    const g = rangeOf(id);
    assert.ok(g.lo >= 21 && g.hi <= 108 && g.lo < g.hi, `${id}: ${g.lo}–${g.hi}`);
    assert.ok(typeof r.d === 'string' && r.d.length > 5, `${id} tavsifi`);
  }
  assert.equal(notesOf('fortepiano').length, 88);
  assert.equal(rangeOf('gitara').lo, 40);
  assert.equal(rangeOf('gitara').hi, 64 + 19);
  assert.ok(notesOf('arfa').every(m => !isBlack(m)), 'arfa diatonik');
  assert.equal(rangeOf('baraban'), null);
  assert.equal(hasFull('baraban'), false);
});

test('Nota nomlari va dasta joylari', () => {
  assert.equal(noteName(60), 'Do4');
  assert.equal(noteName(66), 'Fa#4');
  assert.equal(latName(21), 'A0');
  assert.equal(latName(108), 'C8');
  // Gitarada Mi4 (64): ochiq 1-tor — eng qulayi birinchi
  const p = fretPositions('gitara', 64);
  assert.deepEqual(p[0], { s: 5, f: 0 });
  assert.ok(p.some(x => x.s === 4 && x.f === 5));
  assert.deepEqual(fretPositions('gitara', 39), []);
  assert.deepEqual(fretPositions('fortepiano', 60), []);
});

test('Toʻliq fortepiano va arfa: har bir klavish yozuvdan ±6 yarim tonda', () => {
  const S = JSON.parse(readFileSync(join(ROOT, 'public/samples/samples.json'), 'utf8'));
  const notesFor = id => Object.keys(S[id]?.notes || {}).map(k => [noteMidi(k), k]).filter(x => x[0] != null);
  for (const id of ['fortepiano', 'arfa', 'ksilofon']) {
    const ns = notesFor(id);
    assert.ok(ns.length >= 8, `${id}: ${ns.length} ta yozuv`);
    for (const m of notesOf(id)) assert.ok(nearest(ns, m), `${id} ${latName(m)} yozuvsiz`);
  }
});
