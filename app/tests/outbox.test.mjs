// Yuborilmagan natijalar navbati: internet uzilganda natija yoʻqolmasligi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOutbox, isNetErr } from '../src/lib/outbox.js';

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };

test('isNetErr: tarmoq xatolari qayta urinishga, maʼlumot xatolari emas', () => {
  assert.ok(isNetErr({ message: 'TypeError: Failed to fetch' }));
  assert.ok(isNetErr({ message: 'TimeoutError: signal timed out' }));
  assert.ok(isNetErr({ message: 'AbortError: The operation was aborted' }));
  assert.ok(isNetErr({ message: 'Load failed' }));
  assert.ok(isNetErr({ message: 'whatever' }, 503));
  assert.ok(isNetErr({ message: '' }, 0));
  assert.ok(!isNetErr({ message: 'no_child_session' }, 403));
  assert.ok(!isNetErr({ message: 'bad_station' }, 400));
  assert.ok(!isNetErr(null));
});

test('outbox: tartib bilan yuboradi, tarmoq yoʻq boʻlsa toʻxtaydi va saqlab qoladi', async () => {
  const st = mem(), ob = createOutbox(st);
  ob.add({ student: 'a', station: 's1', score: 80 });
  ob.add({ student: 'a', station: 's2', score: 90 });
  assert.equal(ob.count(), 2);
  let calls = 0;
  let r = await ob.flush(async () => { calls++; return 'retry'; });
  assert.deepEqual(r, { sent: 0, left: 2 }); assert.equal(calls, 1);
  assert.equal(ob.list()[0].tries, 1);
  // qayta yaratilgan obyekt ham shu yozuvlarni koʻradi (sahifa yangilangandek)
  const ob2 = createOutbox(st);
  const seen = [];
  r = await ob2.flush(async it => { seen.push(it.station); return 'ok'; });
  assert.deepEqual(seen, ['s1', 's2']); assert.deepEqual(r, { sent: 2, left: 0 });
  assert.equal(st.getItem('mq-outbox'), null);
});

test('outbox: boshqa bolaning yozuvi oʻtkazib yuboriladi, yaroqsizi tashlanadi, qisman yuborilgani saqlanadi', async () => {
  const ob = createOutbox(mem());
  ob.add({ student: 'b', station: 's1', score: 50 });
  ob.add({ student: 'a', station: 'bad', score: 10 });
  ob.add({ student: 'a', station: 's3', score: 70, items: [1], step: 'result' });
  const r = await ob.flush(async it => (it.student === 'b' ? 'skip' : it.station === 'bad' ? 'drop' : { step: 'activity' }));
  assert.equal(r.sent, 0);
  const left = ob.list();
  assert.deepEqual(left.map(x => [x.student, x.station, x.step]), [['b', 's1', undefined], ['a', 's3', 'activity']]);
  assert.equal(ob.count('a'), 1);
});

test('outbox: eski yozuvlar va istisno', async () => {
  const st = mem(), ob = createOutbox(st);
  ob.add({ student: 'a', station: 'old', at: Date.now() - 31 * 864e5 });
  ob.add({ student: 'a', station: 'new' });
  const seen = [];
  await ob.flush(async it => { seen.push(it.station); throw new Error('x'); });
  assert.deepEqual(seen, ['new']);
  assert.equal(ob.count(), 1);
  st.setItem('mq-outbox', 'not json');
  assert.equal(createOutbox(st).count(), 0);
});
