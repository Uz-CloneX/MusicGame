// Xatolar jurnali filtri: shovqin va begona skriptlar yuborilmaydi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldReport } from '../src/lib/errfilter.js';

const O = 'https://music-game-fa36.vercel.app';

test('shouldReport: haqiqiy xato yuboriladi', () => {
  assert.equal(shouldReport('TypeError: Cannot read properties of undefined', `TypeError\n    at ${O}/assets/main-x.js:1:2`, O), true);
  assert.equal(shouldReport('ReferenceError: foo is not defined', '', O), true, 'steksiz ham');
});

test('shouldReport: shovqin, tarmoq va begona manba yuborilmaydi', () => {
  for (const m of ['', '   ', 'Script error.', 'ResizeObserver loop limit exceeded', 'TypeError: Failed to fetch', 'Load failed', 'AbortError: The user aborted a request.', 'NotAllowedError: play() failed'])
    assert.equal(shouldReport(m, '', O), false, m);
  assert.equal(shouldReport('Error: x', 'at chrome-extension://abc/content.js:1:1', O), false);
  assert.equal(shouldReport('Error: x', 'at https://ads.example.com/a.js:1:1', O), false);
});
