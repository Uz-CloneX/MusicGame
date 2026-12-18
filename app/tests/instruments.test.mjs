// «Uskunalar»: nota hisoblari, cholgʻu rasmlari, sensor zonalari, ovoz yozuvlari roʻyxati
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INSTRUMENTS, INST, FAMILIES, isMelodic, instKeys, instArt } from '../src/lib/instruments.js';
import { degreeMidi, degreeName, noteMidi, nearest, SYNTH } from '../src/lib/instsound.js';
import { fretAt, drumZone } from '../src/game/uskunalar.js';
import { scan, audioKind, midiName } from '../scripts/samples.mjs';

test('Do-major pogʻonalari va nota nomlari', () => {
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => degreeMidi(i)), [60, 62, 64, 65, 67, 69, 71, 72]);
  assert.equal(degreeMidi(-1), 59);
  assert.equal(degreeName(0), 'Do');
  assert.equal(degreeName(4), 'Sol');
  assert.equal(degreeName(7), 'Do²');
  assert.equal(noteMidi('C4'), 60);
  assert.equal(noteMidi('A4'), 69);
  assert.equal(noteMidi('Fs4'), 66);
  assert.equal(noteMidi('F#4'), 66);
  assert.equal(noteMidi('Bb3'), 58);
  assert.equal(noteMidi('As2'), 46);
  assert.equal(noteMidi('bum'), null);
  for (let m = 36; m < 96; m++) assert.equal(noteMidi(midiName(m)), m);
});

test('eng yaqin yozuv ±6 yarim tondan uzoq boʻlmaydi', () => {
  const notes = [[48, 'a'], [55, 'b'], [64, 'c']];
  assert.equal(nearest(notes, 50)[1], 'a');
  assert.equal(nearest(notes, 53)[1], 'b');
  assert.equal(nearest(notes, 70)[1], 'c');
  assert.equal(nearest(notes, 71), null);
  assert.equal(nearest([], 60), null);
});

test('har cholgʻuda ovoz, rasm va tugmalar bor', () => {
  assert.equal(INSTRUMENTS.length, 11);
  const fams = new Set(FAMILIES.map(f => f[0]));
  for (const x of INSTRUMENTS) {
    assert.ok(fams.has(x.fam), x.id + ' oilasi');
    assert.ok(x.fact && x.fact.length > 20, x.id + ' qiziqarli fakt');
    const svg = instArt(x.id);
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/, x.id + ' rasmi');
    if (isMelodic(x.id)) {
      assert.ok(SYNTH[x.id].note, x.id + ' sintezi');
      const k = instKeys(x.id);
      assert.ok(k.length >= 3 && k.every((m, i) => i === 0 || m > k[i - 1]), x.id + ' tugmalari oʻsib boradi');
    } else {
      for (const [h] of x.hits) assert.ok(SYNTH[x.id].hit[h], `${x.id}/${h} sintezi`);
    }
  }
  assert.deepEqual(instKeys('karnay'), [53, 57, 65]); // haqiqiy yozuvdagi tabiiy ohanglarga mos (A3, F4)
  assert.equal(instKeys('dutor')[0], 48);
  assert.match(instArt('dutor'), /data-nut=/);
  assert.match(instArt('doira'), /data-drum/);
  assert.match(instArt('nay'), /data-deg="0"/);
  assert.match(instArt('chang'), /data-midi="\d+"/);
  assert.equal(instArt('yoq'), '');
});

test('dasta ustidagi joy → parda (teng temperatsiya)', () => {
  const nut = 1000, bridge = 0, neck = 300, L = nut - bridge;
  assert.equal(fretAt(nut, nut, bridge, neck), 0);
  assert.equal(fretAt(200, nut, bridge, neck), 0); // korpus ustida — ochiq tor
  assert.equal(fretAt(nut - L * (1 - 2 ** (-1 / 12)), nut, bridge, neck), 1);
  assert.equal(fretAt(nut - L / 2, nut, bridge, neck), 12);
  assert.equal(fretAt(nut - L * (1 - 2 ** (-7 / 12)), nut, bridge, neck), 7);
  assert.ok(fretAt(301, nut, bridge, neck) <= 19);
});

test('doira zonasi: oʻrtasi, cheti, halqachalar', () => {
  assert.equal(drumZone(0), 'bum');
  assert.equal(drumZone(0.3), 'bum');
  assert.equal(drumZone(0.6), 'tak');
  assert.equal(drumZone(0.9), 'shiq');
});

test('samples.mjs: fayllarni tekshirib roʻyxat tuzadi', () => {
  const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(64, 1)]);
  const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE'), Buffer.alloc(32)]);
  assert.equal(audioKind(mp3), 'mp3');
  assert.equal(audioKind(wav), 'wav');
  assert.equal(audioKind(Buffer.from('hello world, not audio')), null);

  const d = mkdtempSync(join(tmpdir(), 'smp-'));
  mkdirSync(join(d, 'dutor')); mkdirSync(join(d, 'doira')); mkdirSync(join(d, 'gitara')); mkdirSync(join(d, 'nay'));
  writeFileSync(join(d, 'dutor', 'C3.mp3'), mp3);
  writeFileSync(join(d, 'dutor', 'G3.wav'), wav);
  writeFileSync(join(d, 'dutor', 'salom.mp3'), mp3); // nota emas
  writeFileSync(join(d, 'dutor', 'izoh.txt'), 'x'); // ovoz emas — eʼtiborsiz
  writeFileSync(join(d, 'doira', 'bum.mp3'), mp3);
  writeFileSync(join(d, 'doira', 'tak.mp3'), Buffer.from('buzilgan fayl'));
  writeFileSync(join(d, 'gitara', 'C4.mp3'), mp3);
  const { man, warn, err } = scan(d);
  assert.deepEqual(Object.keys(man).sort(), ['doira', 'dutor']);
  assert.deepEqual(man.dutor.notes, { C3: 'C3.mp3', G3: 'G3.wav' });
  assert.deepEqual(man.doira.hits, { bum: 'bum.mp3' });
  assert.match(man.dutor.v, /^[0-9a-f]{8}$/);
  assert.ok(err.some(e => e.includes('salom.mp3')));
  assert.ok(err.some(e => e.includes('doira/tak.mp3')));
  assert.ok(warn.some(w => w.includes('gitara')));
  assert.ok(warn.some(w => w.startsWith('nay:')));
  assert.ok(warn.some(w => w.startsWith('doira:') && w.includes('shiq')));
  assert.ok(INST.dutor && !warn.some(w => w.startsWith('dutor:') && w.includes('C3,')));
});

test('samples.mjs: qoʻngʻiroqcha — cholgʻu emas, lekin notali ovoz sifatida qabul qilinadi', () => {
  const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE'), Buffer.alloc(32)]);
  const d = mkdtempSync(join(tmpdir(), 'smpq-'));
  mkdirSync(join(d, 'qongiroq'));
  for (const n of ['G5', 'C6', 'G6']) writeFileSync(join(d, 'qongiroq', n + '.wav'), wav);
  writeFileSync(join(d, 'qongiroq', 'bum.wav'), wav); // nota emas
  writeFileSync(join(d, 'qongiroq', 'credit.txt'), 'VSCO 2 CE, CC0');
  const { man, warn, err } = scan(d);
  assert.deepEqual(man.qongiroq.notes, { C6: 'C6.wav', G5: 'G5.wav', G6: 'G6.wav' });
  assert.equal(man.qongiroq.credit, 'VSCO 2 CE, CC0');
  assert.ok(err.some(e => e.includes('qongiroq/bum.wav')));
  assert.ok(!warn.some(w => w.includes('papkasi')));
  assert.ok(!INST.qongiroq); // cholgʻular roʻyxatiga (uskunalar sahifasi) qoʻshilmaydi
});

test('samples.mjs: loops.txt — uzun nota uchun takrorlanish nuqtalari', () => {
  const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE'), Buffer.alloc(32)]);
  const d = mkdtempSync(join(tmpdir(), 'smpl-'));
  mkdirSync(join(d, 'karnay'));
  writeFileSync(join(d, 'karnay', 'A3.wav'), wav);
  writeFileSync(join(d, 'karnay', 'F4.wav'), wav);
  writeFileSync(join(d, 'karnay', 'loops.txt'), '\uFEFF# izoh\nA3 1.2\r\nF4 abc\nC5 0.5\n\n');
  const { man, warn } = scan(d);
  assert.deepEqual(man.karnay.loops, { A3: 1.2 });
  assert.ok(warn.some(w => w.includes('F4 abc')));
  assert.ok(warn.some(w => w.includes('«C5»')));
  const before = man.karnay.v;
  writeFileSync(join(d, 'karnay', 'loops.txt'), 'A3 1.3\n');
  assert.notEqual(scan(d).man.karnay.v, before); // nuqta oʻzgarsa — kesh yangilanadi
});

test('samples.mjs: haqiqiy ijrodan parcha (demo.mp3 + demo.txt)', () => {
  const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(64, 1)]);
  const d = mkdtempSync(join(tmpdir(), 'smpd-'));
  for (const i of ['karnay', 'nay', 'doira', 'surnay']) mkdirSync(join(d, i));
  writeFileSync(join(d, 'karnay', 'demo.mp3'), mp3);                       // faqat parcha
  writeFileSync(join(d, 'karnay', 'demo.txt'), '\uFEFF  Haqiqiy karnay.\n  Toshkent  ');
  writeFileSync(join(d, 'nay', 'C5.mp3'), mp3);                            // nota + izohsiz parcha
  writeFileSync(join(d, 'nay', 'demo.mp3'), mp3);
  writeFileSync(join(d, 'doira', 'demo.mp3'), mp3);                        // zarbli: parcha, zarbsiz
  writeFileSync(join(d, 'doira', 'demo.txt'), 'x'.repeat(500));
  writeFileSync(join(d, 'surnay', 'demo.mp3'), Buffer.from('buzilgan'));   // buzilgan parcha
  const { man, warn, err } = scan(d);
  assert.deepEqual(man.karnay.demo, { f: 'demo.mp3', cap: 'Haqiqiy karnay. Toshkent' });
  assert.equal(man.karnay.notes, undefined);
  assert.match(man.karnay.v, /^[0-9a-f]{8}$/);
  assert.deepEqual(man.nay.notes, { C5: 'C5.mp3' });
  assert.deepEqual(man.nay.demo, { f: 'demo.mp3' });
  assert.ok(warn.some(w => w.startsWith('nay/demo.txt')));
  assert.equal(man.doira.demo.cap.length, 200);
  assert.equal(man.doira.hits, undefined);
  assert.equal(man.surnay, undefined);
  assert.ok(err.some(e => e.includes('surnay/demo.mp3')));
  assert.ok(!err.some(e => e.includes('demo') && !e.includes('surnay')));
});
