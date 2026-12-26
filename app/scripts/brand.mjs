// Logotipdan sayt uchun rasmlar: node scripts/brand.mjs
//   design/logo-original.png (1024×1024, oq fon) → public/brand/*.webp|png (fonsiz, oq hoshiyali «stiker»), belgilar, og.jpg
// Rasm bilan ishlash uchun kompyuterdagi Chrome ishlatiladi (qoʻshimcha kutubxona kerak emas).
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), OUT = join(ROOT, 'public/brand'), PORT = 9333;
const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
mkdirSync(OUT, { recursive: true });
const src = 'data:image/png;base64,' + readFileSync(join(ROOT, 'design/logo-original.png')).toString('base64');

const PAGE = async src => {
  const im = new Image(); im.src = src; await im.decode();
  const W = im.width, H = im.height, mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const cut = mk(W, H), g = cut.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, W, H), p = d.data, seen = new Uint8Array(W * H), q = [];
  const low = i => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
  const push = i => { if (!seen[i] && low(i) >= 236) { seen[i] = 1; q.push(i); } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (q.length) { const i = q.pop(), x = i % W; if (x) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < W * (H - 1)) push(i + W); }
  for (let i = 0; i < W * H; i++) if (seen[i]) p[i * 4 + 3] = 0;
  g.putImageData(d, 0, 0);
  // oq hoshiya: shakl soyasi aylana boʻylab surilib chiziladi
  const sticker = (x, y, w, h, scale, r) => {
    const c = mk(Math.round(w * scale), Math.round(h * scale)), k = c.getContext('2d'), sil = mk(c.width, c.height), s = sil.getContext('2d');
    k.imageSmoothingQuality = s.imageSmoothingQuality = 'high';
    s.drawImage(cut, x, y, w, h, 0, 0, c.width, c.height); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, c.width, c.height);
    if (r) for (let a = 0; a < 32; a++) k.drawImage(sil, r * Math.cos(a * Math.PI / 16), r * Math.sin(a * Math.PI / 16));
    k.drawImage(cut, x, y, w, h, 0, 0, c.width, c.height);
    return c;
  };
  const icon = (n, round) => {
    const c = mk(n, n), k = c.getContext('2d'); k.imageSmoothingQuality = 'high';
    const gr = k.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, '#fff3cf'); gr.addColorStop(1, '#bfeaf2'); k.fillStyle = gr;
    k.beginPath(); k.roundRect(0, 0, n, n, round ? n * 0.24 : 0); k.fill(); k.clip();
    const m = round ? 0.02 : 0.1; k.drawImage(cut, 366, 178, 296, 250, n * m, n * (m + 0.08), n * (1 - 2 * m), n * (1 - 2 * m) * 250 / 296);
    return c;
  };
  const og = mk(1200, 630), o = og.getContext('2d'); o.imageSmoothingQuality = 'high';
  const bg = o.createLinearGradient(0, 0, 0, 630); bg.addColorStop(0, '#fff8e6'); bg.addColorStop(1, '#d4f1f6'); o.fillStyle = bg; o.fillRect(0, 0, 1200, 630);
  const full = sticker(175, 150, 675, 745, 1, 9); o.drawImage(full, (1200 - 543) / 2, 15, 543, 600);
  return {
    'logo.webp': sticker(175, 150, 675, 745, 0.95, 8).toDataURL('image/webp', 0.9),
    'mark.webp': sticker(215, 158, 600, 545, 0.62, 6).toDataURL('image/webp', 0.9),
    'icon-32.png': icon(32, true).toDataURL(), 'icon-192.png': icon(192, true).toDataURL(), 'icon-512.png': icon(512, false).toDataURL(), 'apple-touch-icon.png': icon(180, false).toDataURL(),
    'og.jpg': og.toDataURL('image/jpeg', 0.86)
  };
};

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'brand-'))}`, 'about:blank'], { stdio: 'ignore' });
try {
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (list.length) break; } catch { /* */ } await new Promise(r => setTimeout(r, 200)); }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  const res = await new Promise(r => { ws.onmessage = m => r(JSON.parse(m.data)); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `(${PAGE})(${JSON.stringify(src)})`, awaitPromise: true, returnByValue: true } })); });
  if (!res.result?.result?.value) throw new Error(JSON.stringify(res).slice(0, 400));
  for (const [f, u] of Object.entries(res.result.result.value)) { const b = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(join(OUT, f), b); console.log(f, Math.round(b.length / 1024) + ' KB'); }
  ws.close();
} finally { chrome.kill(); }
