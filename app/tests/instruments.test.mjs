// «Uskunalar»: nota hisoblari, cholgʻu rasmlari, sensor zonalari, ovoz yozuvlari roʻyxati
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INSTRUMENTS, INST, FAMILIES, SECTIONS, isMelodic, isSustained, instKeys, instArt } from '../src/lib/instruments.js';
import { PHOTO } from '../src/lib/instphoto.js';
import { degreeMidi, degreeName, noteMidi, nearest, SYNTH } from '../src/lib/instsound.js';
import { fretAt, drumZone } from '../src/game/uskunalar.js';
import { tunesFor, tuneSec } from '../src/lib/tunes.js';
import { scan, audioKind, midiName } from '../scripts/samples.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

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

test('ikki boʻlim: milliy va zamonaviy cholgʻular', () => {
  assert.deepEqual(SECTIONS.map(s => s[0]), ['milliy', 'zamonaviy']);
  const by = s => INSTRUMENTS.filter(x => x.sec === s).map(x => x.id);
  assert.deepEqual(by('milliy'), ['dutor', 'rubob', 'tanbur', 'gijjak', 'chang', 'nay', 'qoshnay', 'surnay', 'karnay', 'doira', 'nogora', 'sato', 'changovuz', 'qayroq']);
  assert.deepEqual(by('zamonaviy'), ['fortepiano', 'sintezator', 'akkordeon', 'gitara', 'elektrogitara', 'arfa', 'skripka', 'fleyta', 'klarnet', 'saksofon', 'truba', 'ksilofon', 'baraban',
    'alt', 'violonchel', 'kontrabas', 'basgitara', 'ukulele', 'organ', 'pikkolo', 'goboy', 'fagot', 'garmonika', 'valtorna', 'trombon', 'tuba', 'marimba', 'glokenshpil', 'qongiroqlar', 'timpani', 'uchburchak', 'tamburin', 'konga', 'marakas', 'kastanyet', 'gong']);
  assert.ok(INSTRUMENTS.every(x => x.sec === 'milliy' || x.sec === 'zamonaviy'));
  // har boʻlimda «Qaysi cholgʻu?» oʻyini uchun kamida 3 xil oila boʻlsin (variantlar turli oiladan olinadi)
  for (const s of ['milliy', 'zamonaviy']) assert.ok(new Set(INSTRUMENTS.filter(x => x.sec === s).map(x => x.fam)).size >= 3, s);
  assert.ok(isSustained('skripka') && isSustained('akkordeon') && isSustained('karnay') && !isSustained('fortepiano') && !isSustained('baraban'));
});

const DJ_GEAR = ['djpult', 'vinil', 'mikser', 'sempler', 'drummashina', 'launchpad'];
test('har cholgʻu va DJ uskunasining haqiqiy fotosurati va muallifi bor', () => {
  for (const id of [...INSTRUMENTS.map(x => x.id), ...DJ_GEAR]) {
    const p = PHOTO[id];
    assert.ok(p, id + ' fotosurati');
    assert.ok(p.w > 50 && p.h > 50 && Math.max(p.w, p.h) <= 480, id + ' oʻlchami');
    assert.ok(p.by && p.lic && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(p.src), id + ' muallif/litsenziya');
    assert.match(p.lic, /^(CC0|Public domain|GFDL 1\.2|CC BY(-SA)? [\d.]+( de)?)$/, id + ' litsenziya');
    const f = join(ROOT, 'public', 'img', 'inst', id + '.jpg');
    assert.ok(existsSync(f), f);
    const b = readFileSync(f);
    assert.ok(b[0] === 0xff && b[1] === 0xd8, id + ' JPEG');
    assert.ok(b.length < 100 * 1024, id + ' hajmi');
  }
  assert.deepEqual(Object.keys(PHOTO).sort(), [...INSTRUMENTS.map(x => x.id), ...DJ_GEAR].sort());
});

test('har cholgʻu uchun 3 ta namuna kuy/ritm, hammasi chalinadigan diapazonda', () => {
  const SMP = scan().man;
  for (const x of INSTRUMENTS) {
    const T = tunesFor(x.id);
    assert.equal(T.length, 3, x.id);
    assert.equal(new Set(T.map(t => t.id)).size, 3, x.id + ' takrorlanmaydi');
    for (const t of T) {
      assert.ok(t.n && t.bpm > 30 && tuneSec(t) > 3 && tuneSec(t) < 60, `${x.id}/${t.id}`);
      const list = t.notes || t.steps;
      assert.ok(list.length >= 4, `${x.id}/${t.id} uzunligi`);
      if (t.kind === 'mel') {
        assert.ok(isMelodic(x.id), `${x.id}: kuy faqat notali cholgʻuga`);
        // har nota haqiqiy yozuv bilan chalinadi (±6 yarim ton), yozuvi yoʻq cholgʻuda — tugmalar doirasida
        const keys = instKeys(x.id), have = SMP[x.id]?.notes ? Object.keys(SMP[x.id].notes).map(noteMidi) : null;
        for (const [v] of list) if (v != null) {
          const m = degreeMidi(v, x.base);
          assert.ok(have ? have.some(h => Math.abs(h - m) <= 6) : m >= keys[0] - 2 && m <= keys[keys.length - 1] + 2, `${x.id}/${t.id}: ${midiName(m)}`);
        }
      } else if (t.kind === 'key') {
        for (const [v] of list) if (v != null) assert.ok(v >= 0 && v < instKeys(x.id).length, `${x.id}/${t.id}: ${v}`);
      } else {
        assert.ok(!isMelodic(x.id), x.id);
        const names = new Set(x.hits.map(h => h[0]));
        for (const [v] of list) for (const h of [].concat(v ?? [])) assert.ok(typeof h === 'number' || names.has(h), `${x.id}/${t.id}: ${h}`);
      }
    }
  }
});

test('zamonaviy cholgʻular: klaviatura, torlar, plastinkalar, baraban qurilmasi', () => {
  const midis = id => [...instArt(id).matchAll(/data-midi="(\d+)"/g)].map(m => +m[1]);
  assert.deepEqual(midis('fortepiano').slice(0, 3), [60, 62, 64]); // oq klavishlar avval, keyin qora
  assert.equal(midis('fortepiano').length, 20); // C4…G5 — 12 oq + 8 qora
  assert.ok(midis('fortepiano').includes(61) && midis('fortepiano').includes(78));
  assert.equal(midis('akkordeon').length, 13); // C4…C5
  assert.deepEqual(midis('ksilofon'), instKeys('ksilofon')); // 8 plastinka = 8 tugma
  assert.deepEqual(midis('arfa').slice(0, 8), instKeys('arfa'));
  assert.match(instArt('arfa'), /#d32f2f/); // qizil «Do» tori
  assert.match(instArt('gitara'), /data-open="-8,-3,2,7,11,16"/); // E2 A2 D3 G3 B3 E4 (base C3)
  assert.match(instArt('skripka'), /data-open="-5,2,9,16"/); // G3 D4 A4 E5
  for (const h of ['kick', 'snare', 'hat', 'tom', 'crash']) assert.match(instArt('baraban'), new RegExp(`data-hit="${h}"`));
  for (const h of ['ding', 'vau']) assert.match(instArt('changovuz'), new RegExp(`data-hit="${h}"`));
  assert.match(instArt('truba'), /data-deg="4"/);
  // har bir chizmaning gradient id lari boshqa cholgʻunikiga toʻqnashmaydi (bir sahifada bir nechta rasm)
  const ids = new Map();
  for (const x of INSTRUMENTS) for (const [, id] of instArt(x.id).matchAll(/id="([^"]+)"/g)) { if (id === 'ish') continue; assert.ok(!ids.has(id) || ids.get(id) === x.id, `${id}: ${x.id} va ${ids.get(id)}`); ids.set(id, x.id); }
});

test('yozib olingan ovozlar hamma tugmalarni qamraydi (±6 yarim ton)', () => {
  const { man, warn, err } = scan();
  assert.deepEqual(err, []);
  assert.deepEqual(warn, []);
  // sintezatordan tashqari har bir notali zamonaviy cholgʻuning haqiqiy yozuvi bor va u hamma tugmalarni qamraydi
  const melZ = INSTRUMENTS.filter(x => x.sec === 'zamonaviy' && isMelodic(x.id) && x.id !== 'sintezator').map(x => x.id);
  assert.ok(melZ.length >= 25);
  for (const id of melZ) {
    assert.ok(man[id]?.notes, id + ' yozuvlari');
    const have = Object.keys(man[id].notes).map(noteMidi);
    for (const m of instKeys(id)) assert.ok(have.some(h => Math.abs(h - m) <= 6), `${id} ${midiName(m)}`);
    assert.ok(man[id].credit, id + ' credit');
  }
  for (const id of ['skripka', 'fleyta', 'klarnet', 'saksofon', 'truba', 'akkordeon', 'alt', 'violonchel', 'kontrabas', 'organ', 'goboy', 'fagot', 'valtorna', 'trombon', 'tuba', 'pikkolo', 'garmonika']) assert.ok(Object.keys(man[id].loops).length === Object.keys(man[id].notes).length, id + ' loops');
  for (const id of ['uchburchak', 'tamburin', 'konga', 'marakas', 'kastanyet', 'gong']) { assert.ok(man[id]?.hits, id); assert.ok(man[id].credit, id + ' credit'); }
  assert.deepEqual(Object.keys(man.baraban.hits).sort(), ['crash', 'hat', 'kick', 'snare', 'tom']);
  assert.deepEqual(Object.keys(man.changovuz.hits).sort(), ['ding', 'tez', 'vau']);
  for (const id of ['fortepiano', 'baraban', 'changovuz', 'gitara']) assert.ok(man[id].credit, id + ' credit');
});

test('har cholgʻuda ovoz, rasm va tugmalar bor', () => {
  assert.equal(INSTRUMENTS.length, 50);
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
  mkdirSync(join(d, 'dutor')); mkdirSync(join(d, 'doira')); mkdirSync(join(d, 'banjo')); mkdirSync(join(d, 'nay'));
  writeFileSync(join(d, 'dutor', 'C3.mp3'), mp3);
  writeFileSync(join(d, 'dutor', 'G3.wav'), wav);
  writeFileSync(join(d, 'dutor', 'salom.mp3'), mp3); // nota emas
  writeFileSync(join(d, 'dutor', 'izoh.txt'), 'x'); // ovoz emas — eʼtiborsiz
  writeFileSync(join(d, 'doira', 'bum.mp3'), mp3);
  writeFileSync(join(d, 'doira', 'tak.mp3'), Buffer.from('buzilgan fayl'));
  writeFileSync(join(d, 'banjo', 'C4.mp3'), mp3); // bunday cholgʻu yoʻq
  const { man, warn, err } = scan(d);
  assert.deepEqual(Object.keys(man).sort(), ['doira', 'dutor']);
  assert.deepEqual(man.dutor.notes, { C3: 'C3.mp3', G3: 'G3.wav' });
  assert.deepEqual(man.doira.hits, { bum: 'bum.mp3' });
  assert.match(man.dutor.v, /^[0-9a-f]{8}$/);
  assert.ok(err.some(e => e.includes('salom.mp3')));
  assert.ok(err.some(e => e.includes('doira/tak.mp3')));
  assert.ok(warn.some(w => w.includes('banjo')));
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
