// Realistik qahramon rasmlari: oʻlcham oʻqish, heroes.json yaratish, oʻyindagi markup
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { imageInfo, scan } from '../scripts/heroes.mjs';
import { hero, setHeroImages, heroFrames } from '../src/lib/art.js';

// Kichik haqiqiy PNG (RGBA yoki RGB)
function png(w, h, alpha = true) {
  const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = alpha ? 6 : 2;
  const row = 1 + w * (alpha ? 4 : 3), raw = Buffer.alloc(row * h);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

test('PNG va WebP oʻlchamini oʻqish', () => {
  assert.deepEqual(imageInfo(png(30, 50)), { fmt: 'png', w: 30, h: 50, alpha: true });
  assert.equal(imageInfo(png(4, 4, false)).alpha, false);
  // VP8X sarlavhali WebP (alfa bayrogʻi bilan), 640×960
  const wp = Buffer.alloc(30); wp.write('RIFF', 0); wp.write('WEBP', 8); wp.write('VP8X', 12); wp[20] = 0x10; wp.writeUIntLE(639, 24, 3); wp.writeUIntLE(959, 27, 3);
  assert.deepEqual(imageInfo(wp), { fmt: 'webp', w: 640, h: 960, alpha: true });
  assert.equal(imageInfo(Buffer.from('salom dunyo, bu rasm emas')), null);
});

test('heroes.json: kadrlar, oʻlcham tekshiruvi, xatolar', () => {
  const dir = mkdtempSync(join(tmpdir(), 'heroes-'));
  const put = (k, f, b) => { mkdirSync(join(dir, k), { recursive: true }); writeFileSync(join(dir, k, f), b); };
  for (const f of ['base', 'blink', 'm1', 'm2', 'm3', 'joy']) put('aziza', f + '.png', png(40, 60));
  put('bobo', 'base.png', png(40, 60)); put('bobo', 'm1.png', png(41, 60)); // oʻlchami boshqa
  put('chol', 'blink.png', png(40, 60)); // base yoʻq
  put('ajdar', 'base.png', png(40, 60)); // bunday qahramon yoʻq
  const { man, warn, err } = scan(dir);
  assert.deepEqual(Object.keys(man), ['aziza', 'bobo']);
  assert.deepEqual(man.aziza.frames, ['blink', 'm1', 'm2', 'm3', 'joy']);
  assert.equal(man.aziza.w, 40); assert.match(man.aziza.v, /^[0-9a-f]{8}$/);
  assert.deepEqual(man.bobo.frames, []);
  assert.ok(err.some(e => /bobo\/m1\.png: oʻlchami 41×60/.test(e)));
  assert.ok(err.some(e => /chol: base\.png/.test(e)));
  assert.ok(warn.some(w => /ajdar/.test(w)));
});

test('oʻyinda: rasmi bor qahramon <img> kadrlari bilan, qolganlari SVG', () => {
  const got = setHeroImages({ aziza: { ext: 'png', w: 40, h: 60, frames: ['blink', 'm2', 'xato'], v: 'ab12' }, ajdar: { ext: 'png', w: 1, h: 1 }, bobo: { ext: 'gif', w: 1, h: 1 } }, '/app/');
  assert.deepEqual(got, ['aziza']);
  const s = hero('aziza');
  assert.ok(s.includes('class="hero-svg hero-img" data-hero="aziza"'));
  assert.ok(s.includes('src="/app/heroes/aziza/base.png?v=ab12"'));
  assert.ok(s.includes('class="h-m h-m2"') && s.includes('class="h-blink"') && !s.includes('xato'));
  assert.ok(s.includes('aspect-ratio:40/60'));
  assert.ok(s.indexOf('h-m2') < s.indexOf('h-blink'), 'koʻz qisish kadri ogʻiz kadrlari ustida');
  assert.deepEqual(heroFrames('aziza'), ['/app/heroes/aziza/base.png?v=ab12', '/app/heroes/aziza/blink.png?v=ab12', '/app/heroes/aziza/m2.png?v=ab12']);
  assert.ok(hero('bobo').startsWith('<svg'), 'rasmi yoʻq qahramon — SVG');
  setHeroImages({});
  assert.ok(hero('aziza').startsWith('<svg'), 'roʻyxat tozalansa — yana SVG');
});
