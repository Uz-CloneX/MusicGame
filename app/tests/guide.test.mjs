// Yoʻlboshchi qahramonlar (Barchinoy, Alpomish): tanlov, rasm qismlari, har bir sahifa uchun gap
import { test } from 'node:test';
import assert from 'node:assert/strict';

// brauzer localStorage oʻrnini bosuvchi xotira
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

const { GUIDES, guideId, setGuideId, heroKey } = await import('../src/lib/guidehero.js');
const { hero } = await import('../src/lib/art.js');
const { HER, MAPS } = await import('../src/lib/content.js');
const { guideLine, pageLine, GREET, EMOS } = await import('../src/game/guidetext.js');
const { INSTRUMENTS } = await import('../src/lib/instruments.js');
const { SECTIONS } = await import('../supabase/functions/_shared/learn-sec.js');
const { chatPrompt } = await import('../supabase/functions/_shared/prompts.js');

test('tanlov: saqlanadi, notoʻgʻri qiymat rad etiladi, «guide» kaliti', () => {
  mem.clear();
  assert.equal(guideId(), null);
  assert.equal(heroKey('guide'), 'aziza', 'tanlanmagan — Aziza');
  assert.equal(setGuideId('ajdar'), false);
  assert.equal(guideId(), null);
  for (const g of GUIDES) {
    assert.ok(HER[g]?.guide, `${g} HER da bor`);
    assert.equal(setGuideId(g), true);
    assert.equal(guideId(), g);
    assert.equal(heroKey('guide'), g);
    assert.equal(heroKey('bobo'), 'bobo', 'boshqa qahramonlar oʻzgarmaydi');
  }
  mem.set('mq-guide', 'xato');
  assert.equal(guideId(), null, 'buzilgan qiymat eʼtiborsiz');
});

test('rasm: jonlantirish va emotsiya qismlari, guruhlar yopilgan', () => {
  for (const g of GUIDES) {
    const s = hero(g);
    assert.ok(s.includes(`data-hero="${g}"`) && s.includes('hero-guide'), g);
    for (const c of ['h-all', 'h-head', 'h-eyes', 'h-armr', 'h-arml', 'h-m0', 'h-m1', 'h-m2', 'h-m3', 'g-pl', 'g-pr', 'g-eyj', 'g-mj', 'g-mw', 'g-mt', 'g-spark', 'g-brow l', 'g-brow r']) assert.ok(s.includes(c), `${g}: ${c}`);
    assert.equal((s.match(/<g[\s>]/g) || []).length, (s.match(/<\/g>/g) || []).length, `${g}: guruhlar yopilgan`);
    assert.ok(!s.includes('NaN') && !s.includes('undefined'), `${g}: sonlar toʻgʻri`);
    assert.ok(!s.includes('data-guide'), 'toʻgʻridan-toʻgʻri chizilgan — yoʻlboshchi belgisi yoʻq');
  }
  mem.set('mq-guide', 'alpomish');
  const s = hero('guide');
  assert.ok(s.includes('data-hero="alpomish"') && s.includes('data-guide="1"'), 'guide → tanlangan qahramon, keyin yangilash uchun belgi');
  mem.clear();
  assert.ok(hero('guide').includes('data-hero="aziza"'), 'tanlanmagan — Aziza');
});

test('har bir sahifa uchun gap: ikkala qahramon, toʻgʻri emotsiya, boʻsh emas', () => {
  const routes = ['xarita', 'mukofot', 'uskunalar', 'uskunalar-milliy', 'uskunalar-zamonaviy', 'uskunalar-oyin', 'uskunalar-oyin-z', 'uskunalar-farq',
    'uskunalar-bastakor', 'uskunalar-loop', 'uskunalar-dj', 'organish', 'chal', 'djmaktab', 'kuyyarat', 'ustaxona', 'bekat-zumrad', 'mavzu-x', 'kuyyarat-3', 'djmaktab-2',
    ...MAPS.filter(m => m.id !== 'asosiy').flatMap(m => ['xarita-' + m.id, 'mukofot-' + m.id]),
    ...INSTRUMENTS.flatMap(x => ['uskuna-' + x.id, 'chal-' + x.id]),
    ...SECTIONS.map(s => 'organish-' + s.id),
    ...['djpult', 'vinil', 'mikser', 'sempler', 'drummashina', 'launchpad'].map(g => 'uskunalar-dj-' + g),
    'chal-dutor-chertim', 'chal-doira-qadam'];
  for (const h of routes) {
    for (const g of GUIDES) {
      const l = guideLine(h, g);
      assert.ok(EMOS.includes(l.emo), `${h}: emotsiya ${l.emo}`);
      assert.ok(l.text.length > 25 && l.text.length < 400, `${h}: matn uzunligi`);
      assert.ok(!/undefined|null|NaN|\s{2}/.test(l.text), `${h}/${g}: «${l.text}»`);
    }
    assert.notEqual(guideLine(h, 'barchin').text, guideLine(h, 'alpomish').text, `${h}: har qahramonning oʻz gapi`);
  }
  // sahifaning oʻzi gapiradigan joylarda yoʻlboshchi jim turadi
  for (const h of ['bekat-zumrad', 'mavzu-x', 'kuyyarat-1', 'djmaktab-1']) assert.equal(pageLine(h).quiet, true, h);
  for (const h of ['xarita', 'uskuna-dutor', 'chal', 'ustaxona']) assert.equal(pageLine(h).quiet, false, h);
  assert.match(guideLine('bekat-zumrad', 'barchin', { title: 'Zumrad va Qimmat' }).text, /«Zumrad va Qimmat» bekatiga/);
  assert.match(pageLine('uskuna-dutor').body, /Dutor/);
  assert.match(pageLine('uskuna-nay').body, /puflab/);
  assert.match(pageLine('xarita-kosmos').body, /Kosmik/);
  for (const g of GUIDES) assert.ok(GREET[g].includes(HER[g].n.slice(0, 6)), `${g}: salomda oʻz ismi`);
});

test('ovoz paketi: kalitlar barqaror, har qahramonning oʻz ovozi, manifestdagi fayllar mavjud', async () => {
  const { VOICE, voiceOf, voiceKey, voiceText } = await import('../supabase/functions/_shared/voicekey.js');
  const { guideTexts, guideRoutes } = await import('../src/game/guidetext.js');
  const { existsSync, readFileSync } = await import('node:fs');
  for (const k of Object.keys(HER)) assert.ok(VOICE[k], `${k}: ovozi bor`);
  assert.notEqual(voiceOf('barchin'), voiceOf('alpomish'));
  assert.equal(voiceText('  Salom,\n  doʻstim! '), 'Salom, doʻstim!');
  assert.equal(voiceKey('Leda', 'Salom!'), voiceKey('Leda', ' Salom! '), 'boʻshliqlar kalitga taʼsir qilmaydi');
  assert.notEqual(voiceKey('Leda', 'Salom!'), voiceKey('Puck', 'Salom!'));
  assert.match(voiceKey('Leda', 'x'), /^[0-9a-z]{6,12}$/);
  for (const g of GUIDES) {
    const t = guideTexts(g);
    assert.ok(t.length > 100 && t.includes(GREET[g]), `${g}: ${t.length} ta gap`);
    // har bir (jim boʻlmagan) sahifa gapi paket roʻyxatida bor
    for (const h of guideRoutes()) { const l = guideLine(h, g); if (!l.quiet) assert.ok(t.includes(l.text), `${g} ${h}`); }
  }
  const mf = new URL('../public/voice/manifest.json', import.meta.url);
  if (existsSync(mf)) {
    const m = JSON.parse(readFileSync(mf, 'utf8'));
    assert.equal(m.n, m.keys.length);
    for (const k of m.keys) assert.ok(existsSync(new URL(`../public/voice/${k}.mp3`, import.meta.url)), `${k}.mp3`);
  }
});

test('AI suhbat: yoʻlboshchi oʻz fe’li bilan gapiradi', () => {
  for (const g of GUIDES) {
    const p = chatPrompt({ hero: g, message: 'Salom' });
    assert.ok(p.system.includes(`${HER[g].n}san (`), g);
    assert.ok(p.system.includes(g === 'barchin' ? 'Doira' : 'doʻmbira'), `${g}: fe’li va cholgʻusi`);
  }
  assert.ok(chatPrompt({ hero: 'aziza', message: 'x' }).system.includes('Azizasan. '), 'eski qahramonlar avvalgidek');
});
