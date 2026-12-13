// selectAll: PostgREST max_rows cheklovida jadvalni sahifalab toʻliq oʻqish.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectAll } from '../src/lib/paged.js';

// Soxta PostgREST: serverda maxRows dan ortiq qaytmaydi
function fake(n, maxRows, { failAt } = {}) {
  const rows = Array.from({ length: n }, (_, i) => ({ id: i + 1 }));
  const calls = [];
  const mk = (opts = {}) => ({
    range(a, b) {
      calls.push([a, b]);
      if (failAt != null && a >= failAt) return Promise.resolve({ data: null, error: { message: 'boom' } });
      const to = Math.min(b, a + maxRows - 1);
      return Promise.resolve({ data: rows.slice(a, to + 1), count: opts.count ? n : null, error: null });
    }
  });
  return { mk, calls };
}

test('selectAll: 1000 dan koʻp qatorni toʻliq oʻqiydi', async () => {
  const { mk } = fake(2537, 1000);
  const { data, error } = await selectAll(mk);
  assert.equal(error, null);
  assert.equal(data.length, 2537);
  assert.deepEqual(data.map(r => r.id), Array.from({ length: 2537 }, (_, i) => i + 1));
});

test('selectAll: server sahifasi kichik boʻlsa ham qator tushib qolmaydi', async () => {
  const { mk } = fake(1234, 300);
  const { data } = await selectAll(mk);
  assert.equal(data.length, 1234);
  assert.equal(new Set(data.map(r => r.id)).size, 1234);
});

test('selectAll: kichik va boʻsh jadval bitta soʻrov bilan', async () => {
  const a = fake(40, 1000); assert.equal((await selectAll(a.mk)).data.length, 40); assert.equal(a.calls.length, 1);
  const b = fake(0, 1000); assert.deepEqual((await selectAll(b.mk)).data, []); assert.equal(b.calls.length, 1);
});

test('selectAll: xato qaytariladi, max cheklovi ishlaydi', async () => {
  const { mk } = fake(5000, 1000, { failAt: 3000 });
  const r = await selectAll(mk);
  assert.equal(r.data, null); assert.equal(r.error.message, 'boom');
  const c = fake(5000, 1000);
  assert.equal((await selectAll(c.mk, { max: 2500 })).data.length, 2500);
});
