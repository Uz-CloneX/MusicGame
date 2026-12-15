// Realistik qahramon rasmlarini tekshirib, public/heroes/heroes.json roʻyxatini yaratadi.
//   npm run heroes
// Papka tuzilishi (har qahramon uchun; nomlar — content.js dagi HER kalitlari: aziza, zumrad, dehqon, bobo, chol, usta):
//   public/heroes/aziza/base.png   — majburiy: koʻzlar ochiq, ogʻiz yopiq
//   public/heroes/aziza/blink.png  — koʻzlar yumuq
//   public/heroes/aziza/m1.png     — ogʻiz kichik ochiq (e, i)
//   public/heroes/aziza/m2.png     — ogʻiz katta ochiq (a)
//   public/heroes/aziza/m3.png     — ogʻiz «o» shaklida (o, u)
//   public/heroes/aziza/joy.png    — quvonch (tabassum, qoʻllar koʻtarilgan)
// Hammasi bitta formatda (PNG yoki WebP), bir xil oʻlchamda, shaffof fonli boʻlishi kerak.
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { HER } from '../supabase/functions/_shared/content.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'heroes');
const FRAMES = ['blink', 'm1', 'm2', 'm3', 'joy'];
const MAX_KB = 500;

/** PNG yoki WebP oʻlchami va shaffoflik bor-yoʻqligi */
export function imageInfo(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
    const type = buf[25]; // 4 — kulrang+alfa, 6 — RGBA; 3 — palitra (tRNS boʻlishi mumkin)
    return { fmt: 'png', w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), alpha: type === 4 || type === 6 || (type === 3 && buf.includes('tRNS')) };
  }
  if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return { fmt: 'webp', w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3), alpha: !!(buf[20] & 0x10) };
    if (chunk === 'VP8L') { const b = buf.readUInt32LE(21); return { fmt: 'webp', w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff), alpha: !!((b >> 28) & 1) }; }
    if (chunk === 'VP8 ') return { fmt: 'webp', w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff, alpha: false };
  }
  return null;
}

export function scan(dir = DIR) {
  const man = {}, warn = [], err = [];
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  for (const k of readdirSync(dir).filter(n => statSync(join(dir, n)).isDirectory()).sort()) {
    if (!HER[k]) { warn.push(`«${k}» papkasi: bunday qahramon yoʻq (mavjudlari: ${Object.keys(HER).join(', ')}) — tashlab ketildi`); continue; }
    const files = readdirSync(join(dir, k));
    const baseFile = files.find(f => /^base\.(png|webp)$/i.test(f));
    if (!baseFile) { err.push(`${k}: base.png (yoki base.webp) yoʻq — qahramon SVG koʻrinishida qoladi`); continue; }
    const ext = baseFile.split('.').pop().toLowerCase(), hash = createHash('sha1');
    const read = f => { const b = readFileSync(join(dir, k, f)); hash.update(b); return [b, imageInfo(b)]; };
    const [bb, base] = read(baseFile);
    if (!base || base.fmt !== ext) { err.push(`${k}/${baseFile}: rasm formati notoʻgʻri`); continue; }
    if (!base.alpha) warn.push(`${k}/${baseFile}: shaffof fon yoʻq (qahramon atrofida toʻrtburchak koʻrinadi)`);
    if (bb.length > MAX_KB * 1024) warn.push(`${k}/${baseFile}: ${Math.round(bb.length / 1024)} KB — juda katta, ${MAX_KB} KB dan kichik qiling (telefonda sekin yuklanadi)`);
    const frames = [];
    for (const f of FRAMES) {
      const name = `${f}.${ext}`;
      if (!files.includes(name)) { warn.push(`${k}: ${name} yoʻq (${f === 'blink' ? 'koʻz qismaydi' : f === 'joy' ? 'quvonch kadri boʻlmaydi' : 'ogʻiz shakli kamroq'})`); continue; }
      const [b, info] = read(name);
      if (!info || info.fmt !== ext) { err.push(`${k}/${name}: rasm formati notoʻgʻri`); continue; }
      if (info.w !== base.w || info.h !== base.h) { err.push(`${k}/${name}: oʻlchami ${info.w}×${info.h}, base esa ${base.w}×${base.h} — bir xil boʻlishi shart`); continue; }
      if (b.length > MAX_KB * 1024) warn.push(`${k}/${name}: ${Math.round(b.length / 1024)} KB — juda katta`);
      frames.push(f);
    }
    if (!['m1', 'm2', 'm3'].some(f => frames.includes(f))) warn.push(`${k}: ogʻiz kadrlari (m1, m2, m3) yoʻq — gapirganda ogʻzi qimirlamaydi`);
    man[k] = { ext, w: base.w, h: base.h, frames, v: hash.digest('hex').slice(0, 8) };
  }
  return { man, warn, err };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { man, warn, err } = scan();
  writeFileSync(join(DIR, 'heroes.json'), JSON.stringify(man, null, 1) + '\n');
  for (const w of warn) console.log('⚠ ' + w);
  for (const e of err) console.log('✖ ' + e);
  const ks = Object.keys(man);
  console.log(ks.length ? `✔ heroes.json: ${ks.map(k => `${k} (${man[k].w}×${man[k].h}, ${1 + man[k].frames.length} kadr)`).join(', ')}` : 'Rasmli qahramon yoʻq — hammasi SVG koʻrinishida qoladi.');
  if (err.length) process.exitCode = 1;
}
