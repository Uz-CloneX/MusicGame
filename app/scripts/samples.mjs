// Yozib olingan cholgʻu ovozlarini tekshirib, public/samples/samples.json roʻyxatini yaratadi.
//   npm run samples
// Papka tuzilishi (nomi — instruments.js dagi id: milliy — dutor, rubob, tanbur, gijjak, sato, chang, nay, qoshnay, surnay,
//   karnay, doira, nogora, qayroq, changovuz; zamonaviy — fortepiano, sintezator, akkordeon, gitara, elektrogitara, arfa,
//   skripka, fleyta, klarnet, saksofon, truba, ksilofon, baraban, alt, violonchel, kontrabas, basgitara, ukulele, organ,
//   pikkolo, goboy, fagot, garmonika, valtorna, trombon, tuba, marimba, glokenshpil, qongiroqlar, timpani, uchburchak,
//   tamburin, konga, marakas, kastanyet, gong):
//   public/samples/dutor/C3.mp3    — nota nomi bilan (C, D, E, F, G, A, B + oktava; diyez «s» bilan: Fs4.mp3, bemol «b»: Bb3.mp3)
//   public/samples/doira/bum.mp3   — zarbli cholgʻularda zarb nomi bilan (doira: bum, tak, shiq; nogʻora: dum, tak; baraban: kick, snare, hat, tom, crash; changʻovuz: ding, vau, tez)
//   public/samples/karnay/demo.mp3 — ixtiyoriy: haqiqiy ijrodan 10–20 soniyalik parcha («🎧 Haqiqiy ijroni tinglang»),
//   yonida demo.txt — bir qator izoh (qayerda yozilgan, muallif, litsenziya).
//   credit.txt — ixtiyoriy: nota/zarb yozuvlari muallifi (CC BY litsenziyasida shart) — cholgʻu sahifasida koʻrsatiladi.
// Formatlar: mp3, ogg, m4a, wav. Ovoz bir xil balandlikda, boshida jimlik boʻlmasin.
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { INST, instKeys, isMelodic } from '../src/lib/instruments.js';
import { noteMidi } from '../src/lib/instsound.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'samples');
// Cholgʻu boʻlmagan, lekin ilovada chalinadigan ovozlar: qoʻngʻiroqcha (toʻgʻri javob, mukofot, ustaxona)
// (keys — tekshiriladigan notalar; pastrogʻi chalinganda instsound.js uni oktavaga koʻtaradi)
export const EXTRA = { qongiroq: { keys: [79, 84, 88, 91] } };
// alohida yozuvi shart emas: bitta zarb yozuvi ketma-ket chalinadi (instsound.js ROLL)
const ROLL_OK = { uchburchak: { trel: 'jim' } };
const melodic = id => (EXTRA[id] ? !EXTRA[id].hits : isMelodic(id));
const keysOf = id => (EXTRA[id] ? EXTRA[id].keys : instKeys(id));
const EXT = /\.(mp3|ogg|m4a|wav)$/i;
const MAX_KB = 300, DEMO_MAX_KB = 400, DEMO_CAP_MAX = 200;
const NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
export const midiName = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);

/** Fayl turi (sarlavhasi boʻyicha) */
export function audioKind(buf) {
  if (buf.length < 12) return null;
  const a = buf.toString('ascii', 0, 4);
  if (a === 'ID3' || a.slice(0, 3) === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return 'mp3';
  if (a === 'OggS') return 'ogg';
  if (a === 'RIFF' && buf.toString('ascii', 8, 12) === 'WAVE') return 'wav';
  if (buf.toString('ascii', 4, 8) === 'ftyp') return 'm4a';
  return null;
}

export function scan(dir = DIR) {
  const man = {}, warn = [], err = [];
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  for (const id of readdirSync(dir).filter(n => statSync(join(dir, n)).isDirectory()).sort()) {
    const inst = INST[id] || EXTRA[id];
    if (!inst) { warn.push(`«${id}» papkasi: bunday cholgʻu yoʻq (mavjudlari: ${[...Object.keys(INST), ...Object.keys(EXTRA)].join(', ')}) — tashlab ketildi`); continue; }
    const hash = createHash('sha1'), notes = {}, hits = {};
    const hitNames = (inst.hits || []).map(h => h[0]);
    let demo = null;
    for (const f of readdirSync(join(dir, id)).filter(f => EXT.test(f)).sort()) {
      const name = f.replace(EXT, ''), b = readFileSync(join(dir, id, f)), kind = audioKind(b);
      if (!kind) { err.push(`${id}/${f}: ovoz fayli emas yoki buzilgan`); continue; }
      if (name === 'demo') {
        if (demo) { warn.push(`${id}/${f}: demo ikki marta bor — biri olindi`); continue; }
        if (b.length > DEMO_MAX_KB * 1024) warn.push(`${id}/${f}: ${Math.round(b.length / 1024)} KB — katta, ${DEMO_MAX_KB} KB dan kichik qiling (mp3, 15 soniya, 64 kbit/s)`);
        hash.update(f).update(b);
        const tf = join(dir, id, 'demo.txt');
        const cap = existsSync(tf) ? readFileSync(tf, 'utf8').replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim().slice(0, DEMO_CAP_MAX) : '';
        if (!cap) warn.push(`${id}/demo.txt yoʻq — parcha izohsiz koʻrsatiladi (qayerda yozilgani va muallifini yozing)`);
        demo = cap ? { f, cap } : { f };
        continue;
      }
      if (b.length > MAX_KB * 1024) warn.push(`${id}/${f}: ${Math.round(b.length / 1024)} KB — katta, ${MAX_KB} KB dan kichik qiling (2–3 soniya yetarli)`);
      hash.update(f).update(b);
      if (melodic(id)) {
        const m = noteMidi(name);
        if (m == null) { err.push(`${id}/${f}: nomi nota emas (masalan C4.mp3, Fs4.mp3)`); continue; }
        if (Object.keys(notes).some(k => noteMidi(k) === m)) { warn.push(`${id}/${f}: bu nota ikki marta bor — biri olindi`); continue; }
        notes[name] = f;
      } else {
        if (!hitNames.includes(name)) { err.push(`${id}/${f}: zarb nomi notoʻgʻri (kerak: ${hitNames.join(', ')})`); continue; }
        hits[name] = f;
      }
    }
    const entry = {};
    if (melodic(id)) {
      const have = Object.keys(notes).map(noteMidi);
      if (!have.length) warn.push(`${id}: nota fayllari yoʻq — sintez ovozi qoladi`);
      else {
        const miss = keysOf(id).filter(m => !have.some(h => Math.abs(h - m) <= 6));
        if (miss.length) warn.push(`${id}: ${miss.map(midiName).join(', ')} notalariga yaqin yozuv yoʻq (±6 yarim ton) — ular sintez bilan chalinadi`);
        entry.notes = notes;
        // loops.txt: «A3 1.2» — nota fayli shu soniyadan oxirigacha choksiz takrorlanadi (uzun chalish uchun)
        const lf = join(dir, id, 'loops.txt');
        if (existsSync(lf)) {
          const loops = {};
          for (const ln of readFileSync(lf, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'))) {
            const [n, v] = ln.split(/\s+/), sec = Number(v);
            if (!notes[n]) { warn.push(`${id}/loops.txt: «${n}» notasi fayli yoʻq — eʼtiborsiz`); continue; }
            if (!(sec > 0 && sec < 30)) { warn.push(`${id}/loops.txt: «${ln}» — soniya notoʻgʻri`); continue; }
            loops[n] = sec;
          }
          if (Object.keys(loops).length) { entry.loops = loops; hash.update(JSON.stringify(loops)); }
        }
      }
    } else {
      const miss = hitNames.filter(h => !hits[h] && !(ROLL_OK[id] && hits[ROLL_OK[id][h]]));
      if (miss.length === hitNames.length) warn.push(`${id}: zarb fayllari yoʻq — sintez ovozi qoladi`);
      else {
        if (miss.length) warn.push(`${id}: ${miss.join(', ')} yoʻq — ular sintez bilan chalinadi`);
        entry.hits = hits;
      }
    }
    if (demo) entry.demo = demo;
    if (!Object.keys(entry).length) continue;
    const cf = join(dir, id, 'credit.txt');
    if (existsSync(cf)) { const c = readFileSync(cf, 'utf8').replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim().slice(0, DEMO_CAP_MAX); if (c) { entry.credit = c; hash.update(c); } }
    man[id] = { ...entry, v: hash.digest('hex').slice(0, 8) };
  }
  return { man, warn, err };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { man, warn, err } = scan();
  writeFileSync(join(DIR, 'samples.json'), JSON.stringify(man, null, 1) + '\n');
  for (const w of warn) console.log('⚠ ' + w);
  for (const e of err) console.log('✖ ' + e);
  const ks = Object.keys(man);
  console.log(ks.length ? `✔ samples.json: ${ks.map(k => `${k} (${Object.keys(man[k].notes || man[k].hits || {}).length} ta${man[k].demo ? ' + parcha' : ''})`).join(', ')}` : 'Yozib olingan ovoz yoʻq — hamma cholgʻular sintez ovozida chalinadi.');
  if (err.length) process.exitCode = 1;
}
