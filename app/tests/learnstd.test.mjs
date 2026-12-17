// «Oʻrganish» boʻlimlari va tayyor (standartlarga mos) mavzular: tuzilma, cheklovlar va migratsiya bilan moslik
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SECTIONS, SECTION, secOf, STD_TOPICS, ACTIVITIES, validHref } from '../supabase/functions/_shared/learn-std.js';
import { parseNotes, validSong } from '../supabase/functions/_shared/notes.js';
import { HER } from '../supabase/functions/_shared/content.js';
import { IC } from '../src/lib/art.js';
import { INST } from '../src/lib/instruments.js';

// admin panelidagi rang tanlovi bilan bir xil boʻlishi kerak (src/admin/learn.js COLORS)
const COLORS = ['#e94f8a', '#3aa0e0', '#f5a623', '#2bb673', '#8e5cd9', '#e2574c', '#16a5a5', '#c0862f'];

test('boʻlimlar: noyob, toʻliq maʼlumotli, «umumiy» oxirida', () => {
  assert.equal(new Set(SECTIONS.map(s => s.id)).size, SECTIONS.length);
  assert.equal(SECTIONS.at(-1).id, 'umumiy');
  for (const s of SECTIONS) {
    assert.match(s.id, /^[a-z]{2,20}$/);
    assert.ok(s.n && s.d && IC[s.icon], s.id);
    if (s.id !== 'umumiy') assert.match(s.std, /NCAS MU:/, s.id + ': standart koʻrsatilmagan');
  }
  assert.equal(secOf({ section: 'ritm' }), 'ritm');
  assert.equal(secOf({ section: 'nomaʼlum' }), 'umumiy');
  assert.equal(secOf({}), 'umumiy');
});

test('mashq havolalari: faqat oʻyindagi mavjud sahifalar', () => {
  for (const k of Object.keys(ACTIVITIES)) {
    assert.ok(validHref('#' + k), k);
    if (k.startsWith('uskuna-')) assert.ok(INST[k.slice(7)], k + ': bunday cholgʻu yoʻq');
  }
  for (const bad of ['javascript:alert(1)', 'https://x.uz', '#A', '#', 'xarita', '#' + 'a'.repeat(41)]) assert.equal(validHref(bad), false, bad);
});

test('tayyor mavzular: har bir boʻlimda kamida 2 ta, maydonlar DB cheklovlariga mos', () => {
  const keys = new Set();
  for (const s of SECTIONS.filter(s => s.id !== 'umumiy')) assert.ok(STD_TOPICS.filter(t => t.section === s.id).length >= 2, s.id);
  for (const t of STD_TOPICS) {
    assert.ok(!keys.has(t.key), 'takroriy: ' + t.key); keys.add(t.key);
    assert.ok(SECTION[t.section] && t.section !== 'umumiy', t.key);
    assert.ok(HER[t.hero], t.key + ': qahramon'); assert.ok(IC[t.icon], t.key + ': belgi'); assert.ok(COLORS.includes(t.color), t.key + ': rang');
    assert.ok(t.title.length <= 120 && t.summary.length <= 600 && t.body.length <= 8000, t.key);
    assert.match(t.body, /^Standartlar: /);
    for (const part of ['Maqsad:', 'Mashgʻulot', 'Savollar:', 'Kuzatish']) assert.ok(t.body.includes(part), t.key + ': ' + part);
    const kinds = t.items.map(i => i.kind);
    assert.ok(kinds.filter(k => k === 'fact').length >= 3, t.key + ': kamida 3 ta fakt');
    assert.ok(kinds.includes('link'), t.key + ': mashq havolasi yoʻq');
    for (const it of t.items) {
      if (it.kind === 'fact') assert.ok(it.data.text.length >= 20 && it.data.text.length <= 300, t.key);
      if (it.kind === 'link') { assert.ok(validHref(it.data.href) && ACTIVITIES[it.data.href.slice(1)], t.key + ' ' + it.data.href); assert.ok(it.title.length <= 160); }
      if (it.kind === 'notes') {
        assert.deepEqual(parseNotes(it.src).bad, [], t.key + ': ' + it.title);
        assert.ok(validSong(it.data.notes) && INST[it.data.inst] && it.data.bpm >= 60 && it.data.bpm <= 160, t.key);
      }
    }
  }
});

test('migratsiya learn-std.js bilan mos (node scripts/gen-learn.mjs ishga tushirilgan)', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261221000000_learn_sections.sql', import.meta.url), 'utf8');
  for (const t of STD_TOPICS) {
    assert.ok(sql.includes(`'${t.title.replace(/'/g, "''")}'`), t.key + ': migratsiyani qayta yarating');
    assert.ok(sql.includes(t.summary.replace(/'/g, "''")), t.key + ': matn oʻzgargan — migratsiyani qayta yarating');
  }
});
