// DJ treklari: 20 ta uslub, har birining kuyi 4 taktga (16 zarb) toʻgʻri keladi, baraban/bas/perkussiya turlari mavjud
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STYLES, TRACK_IDS } from '../src/lib/dj/music.js';

test('20 ta DJ treki, kuylari 16 zarb', () => {
  assert.equal(TRACK_IDS.length, 20);
  // eski treklar tartibi oʻzgarmasin (mikser/vinil namunalari indeks boʻyicha)
  assert.deepEqual(TRACK_IDS.slice(0, 6), ['quyosh', 'doira', 'kosmos', 'ertak', 'bayram', 'raqs']);
  const src = readFileSync(new URL('../src/lib/dj/music.js', import.meta.url), 'utf8');
  for (const [id, st] of Object.entries(STYLES)) {
    assert.ok(/^[a-z]+$/.test(id), id);
    for (const k of ['melA', 'melB']) { const b = st[k].reduce((s, n) => s + n[1], 0); assert.ok(b > 8 && b <= 16, `${id}.${k}: ${b}`); if (TRACK_IDS.indexOf(id) >= 6) assert.equal(b, 16, `${id}.${k}`); }
    assert.equal(st.prog.length, 4, id);
    assert.ok(st.bpm >= 70 && st.bpm <= 180, id);
    assert.ok(new RegExp(`\\b${st.groove}\\b`).test(src), `${id}: baraban ${st.groove}`);
    assert.ok(src.includes(`case '${st.bass}'`) || ['sub', 'offbeat'].includes(st.bass) || st.bass === undefined, `${id}: bas ${st.bass}`);
    assert.ok(['marakas', 'tamburin', 'doira', 'nogora'].includes(st.perc), id);
  }
  assert.equal(new Set(Object.values(STYLES).map(s => s.n)).size, 20, 'nomlar takrorlanmasin');
});
