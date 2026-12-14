// Qahramon animatsiyasi: matndan ogʻiz shakllari va SVG qismlari
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visemes } from '../src/lib/heroanim.js';
import { hero } from '../src/lib/art.js';

test('matndan ogʻiz shakllari', () => {
  assert.deepEqual(visemes('Ota'), [3, 1, 2]);
  assert.deepEqual(visemes('mama'), [0, 2, 0, 2]);
  assert.deepEqual(visemes('oʻyin'), [3, 1, 1, 1], 'oʻ — «o» shakli, tutuq belgisi tashlanadi');
  assert.deepEqual(visemes('a.'), [2, 0, 0, 0, 0], 'gap oxirida toʻxtash');
  assert.deepEqual(visemes(''), []);
});

test('qahramon SVG: jonlantirish qismlari', () => {
  for (const k of ['aziza', 'zumrad', 'dehqon', 'bobo', 'chol', 'usta']) {
    const s = hero(k);
    assert.ok(s.includes(`data-hero="${k}"`), k);
    for (const c of ['h-all', 'h-head', 'h-eyes', 'h-armr', 'h-m0', 'h-m1', 'h-m2', 'h-m3']) assert.ok(s.includes(c), `${k}: ${c}`);
    assert.equal((s.match(/<g/g) || []).length, (s.match(/<\/g>/g) || []).length, `${k}: guruhlar yopilgan`);
  }
  assert.ok(hero('yoq').includes('data-hero="aziza"'), 'nomaʼlum qahramon — Aziza');
});
