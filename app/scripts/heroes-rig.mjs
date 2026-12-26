// Qahramon rasmini harakatlanadigan qatlamlarga ajratish: node scripts/heroes-rig.mjs   (npm run heroes:rig)
//   design/heroes-original.png → public/heroes/rig/<qahramon>/{body,head,arm,prop…}.webp + rig.json
//                              → public/heroes/<qahramon>/{base,blink,m1,m2,m3}.png (kichik, qotirilgan koʻrinishlar uchun)
// Rasm almashtirilsa: SRC dagi koordinatalarni (asl rasm piksellarida) yangi rasmga moslang.
// Qatlamlar: body — tana (bosh va qoʻlsiz), head — bosh, arm — oʻng qoʻl (chap qoʻl — uning aksi),
//            prop — qahramonning oʻz cholgʻusi, propArm — doira ushlagan qoʻl (Barchinoy).
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), PORT = 9334, K = 2; // K — kattalashtirish (silliq chekka uchun)
const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SRC = {
  barchin: {
    box: [66, 286, 404, 402],                                        // qahramon joylashgan toʻrtburchak
    seeds: [[219, 436], [308, 432], [216, 428], [306, 424], [214, 418], [310, 414]],                                 // yopiq oq orol (soch va yuz orasi)
    // boshning pastki chegarasi (iyak ostidan), kokillar tanada qoladi
    head: [[196, 285], [318, 285], [318, 352], [316, 392], [311, 428], [303, 440], [292, 447], [282, 456], [268, 461], [254, 460], [242, 452], [233, 445], [222, 440], [213, 430], [207, 405], [197, 360]],
    neck: [262, 446],
    arm: { cut: [[331, 420], [333, 452], [335, 475], [341, 500], [470, 500], [470, 395], [331, 395]], root: [329, 468], elbow: [376, 456], hand: [438, 432], edge: 341, r: 23 },
    propArm: { cut: [[60, 285], [180, 285], [171, 400], [183, 415], [197, 427], [210, 439], [218, 452], [219, 468], [213, 490], [207, 506], [198, 503], [185, 494], [160, 479], [60, 479]], root: [212, 470], elbow: [184, 446], hand: [152, 392], edge: 206, r: 22 },
    shoulders: [[212, 470], [331, 468]],
    patch: [[198, 390, 13, 34, 190, 426, 15, 80]],                   // qoʻl ostida qolgan kokil
    eyes: [[238, 381, 13, 6], [281, 379, 13, 6]], skin: [[240, 392], [282, 391]],
    mouth: [263, 419, 25, 14]
  },
  alpomish: {
    box: [640, 286, 382, 407],
    seeds: [[884, 503]],
    head: [[744, 285], [860, 285], [861, 360], [866, 385], [862, 418], [848, 420], [842, 434], [832, 446], [818, 457], [806, 459], [792, 455], [781, 446], [772, 434], [765, 422], [750, 420], [742, 395], [745, 360]],
    neck: [806, 446],
    arm: { cut: [[640, 300], [741, 300], [741, 426], [752, 439], [750, 462], [745, 503], [640, 503]], root: [752, 472], elbow: [714, 440], hand: [672, 392], edge: 744, r: 28, flip: true },
    armGone: [[868, 296], [1022, 296], [1022, 520], [900, 520], [874, 508], [877, 480], [871, 446], [868, 440]],
    prop: { cut: [[892, 288], [945, 288], [945, 332], [919, 344], [905, 508], [940, 580], [936, 612], [905, 626], [887, 624], [882, 596], [875, 566], [873, 544], [890, 510], [907, 338], [892, 332]] },
    shoulders: [[752, 472], [868, 472]], one: true,
    eyes: [[782, 386, 13, 6], [823, 384, 13, 6]], skin: [[784, 397], [824, 396]],
    mouth: [806, 424, 24, 14]
  }
};

const PAGE = async (src, SRC, K) => {
  const im = new Image(); im.src = src; await im.decode();
  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
  const out = { files: {}, rig: {} };
  const poly = (g, pts, ox, oy) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x - ox) * K, (y - oy) * K)); g.closePath(); };
  for (const [id, S] of Object.entries(SRC)) {
    const [bx, by, bw, bh] = S.box, W = bw * K, H = bh * K;
    // 1) fonni olish: chetdan oqqa quyilish + yopiq orollar, soʻng chekkani yumshatish
    const full = mk(W, H), g = full.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, bx, by, bw, bh, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H), p = d.data, N = W * H, bg = new Uint8Array(N), q = [];
    const low = i => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); let lim = 233;
    const push = i => { if (!bg[i] && low(i) >= lim) { bg[i] = 1; q.push(i); } };
    for (let x = 0; x < W; x++) push(x);
    for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    const spill = () => { while (q.length) { const i = q.pop(), x = i % W; if (x) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < N - W) push(i + W); } }; spill(); lim = 208;
    for (const [x, y] of S.seeds || []) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) push(Math.round((y - by) * K + b) * W + Math.round((x - bx) * K + a));
    spill();
    const a0 = new Float32Array(N); for (let i = 0; i < N; i++) a0[i] = bg[i] ? 0 : 1;
    const blur = (s, r) => { const t = new Float32Array(N), o = new Float32Array(N), n = 2 * r + 1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let k = -r; k <= r; k++) v += s[y * W + Math.min(W - 1, Math.max(0, x + k))]; t[y * W + x] = v / n; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let k = -r; k <= r; k++) v += t[Math.min(H - 1, Math.max(0, y + k)) * W + x]; o[y * W + x] = v / n; } return o; };
    const soft = blur(a0, 2);
    for (let i = 0; i < N; i++) { const a = Math.min(1, Math.max(0, (soft[i] - 0.55) / 0.4)); p[i * 4 + 3] = Math.round(a * 255); if (a < 1 && a > 0) for (let c = 0; c < 3; c++) p[i * 4 + c] = Math.max(0, Math.min(255, (p[i * 4 + c] - 255 * (1 - a) * 0.6) / (1 - (1 - a) * 0.6))); }
    g.putImageData(d, 0, 0);
    // pastki kesik chekka yumshaydi
    const fade = c => { const k = c.getContext('2d'); k.save(); k.globalCompositeOperation = 'destination-out'; const gr = k.createLinearGradient(0, H - 16 * K, 0, H); gr.addColorStop(0, '#0000'); gr.addColorStop(1, '#000'); k.fillStyle = gr; k.fillRect(0, H - 16 * K, W, 16 * K); k.restore(); return c; };
    const cut = (pts, src = full) => { const c = mk(W, H), k = c.getContext('2d'); k.save(); poly(k, pts, bx, by); k.clip(); k.drawImage(src, 0, 0); k.restore(); return c; };
    const erase = (c, pts) => { const k = c.getContext('2d'); k.save(); k.globalCompositeOperation = 'destination-out'; poly(k, pts, bx, by); k.fill(); k.restore(); };
    const trim = c => { const k = c.getContext('2d'), e = k.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (e[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } const o = mk(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return { c: o, x: x0 / K, y: y0 / K }; };
    const R = { w: bw, h: bh, layers: {} }, L = (x, y) => [x - bx, y - by];
    const save = (name, c) => { const t = trim(c); out.files[`rig/${id}/${name}.webp`] = t.c.toDataURL('image/webp', 0.92); R.layers[name] = { x: +t.x.toFixed(1), y: +t.y.toFixed(1), w: +(t.c.width / K).toFixed(1), h: +(t.c.height / K).toFixed(1) }; };
    // 2) qoʻl: yelka tomoni yeng matosining aksi bilan uzaytiriladi — aylantirilganda kesik koʻrinmaydi
    const armOf = (A, name) => {
      const c = cut(A.cut), k = c.getContext('2d');
      { // yelka tomoni: kesim chetidagi 5 px mato ichkariga choʻziladi, doira shaklida qirqiladi
        const [rx, ry] = L(...A.root), dir = A.elbow[0] > A.root[0] ? 1 : -1, ex = (A.edge - bx) * K, r = A.r * K; k.save(); k.globalCompositeOperation = 'destination-over'; k.beginPath(); k.arc(rx * K, ry * K, r, 0, 7); k.clip();
        const s = mk(W, H); s.getContext('2d').drawImage(c, 0, 0); k.drawImage(s, dir > 0 ? ex : ex - 5 * K, 0, 5 * K, H, dir > 0 ? ex - 36 * K : ex - 5 * K, 0, 41 * K, H); k.restore();
      }
      let fl = c; if (A.flip) { fl = mk(W, H); const f = fl.getContext('2d'); f.translate(W, 0); f.scale(-1, 1); f.drawImage(c, 0, 0); }
      // tirsakdan ikkiga: yuqori boʻlak va bilak (tirsak atrofida ustma-ust doira)
      const G = ([x, y]) => { const v = L(x, y); return A.flip ? [bw - v[0], v[1]] : v; }, e = G(A.elbow), h = G(A.hand), an = Math.atan2(h[1] - e[1], h[0] - e[0]);
      for (const [part, side] of [['U', -1], ['F', 1]]) { const o = mk(W, H), u = o.getContext('2d'); u.save(); u.translate(e[0] * K, e[1] * K); u.rotate(an); u.beginPath(); u.rect(side > 0 ? 0 : -W, -H, W, 2 * H); u.arc(0, 0, 21 * K, 0, 7); u.restore(); u.save(); u.clip(); u.drawImage(fl, 0, 0); u.restore(); save(name + part, o); }
      const F = ([x, y]) => { const v = L(x, y); return A.flip ? [bw - v[0], v[1]] : v; };
      R[name] = { root: F(A.root), elbow: F(A.elbow), hand: F(A.hand) };
    };
    armOf(S.arm, 'arm'); if (S.propArm) armOf(S.propArm, 'propArm');
    // faqat eng katta yaxlit boʻlak qoladi (kesimdan qolgan ingichka chiziqlar oʻchadi)
    const keepBig = c => { const k = c.getContext('2d'), d = k.getImageData(0, 0, W, H), a = d.data, lab = new Int32Array(W * H); let best = 0, bn = 0, n = 0; for (let s = 0; s < W * H; s++) { if (lab[s] || a[s * 4 + 3] < 20) continue; n++; let cnt = 0; const st = [s]; lab[s] = n; while (st.length) { const i = st.pop(), x = i % W; cnt++; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !lab[j] && a[j * 4 + 3] >= 20) { lab[j] = n; st.push(j); } } if (cnt > bn) { bn = cnt; best = n; } } for (let i = 0; i < W * H; i++) if (lab[i] !== best) a[i * 4 + 3] = 0; k.putImageData(d, 0, 0); };
    // 3) bosh va tana
    const head = cut(S.head), body = mk(W, H), bk = body.getContext('2d');
    for (const [sx, sy, sw, sh, dx, dy, dw, dh] of S.patch || []) bk.drawImage(full, (sx - bx) * K, (sy - by) * K, sw * K, sh * K, (dx - bx) * K, (dy - by) * K, dw * K, dh * K);
    const rest = mk(W, H); rest.getContext('2d').drawImage(full, 0, 0);
    // qoʻl kesimi ichida nayza dastasi (prop) ham bor — avval prop ajratiladi
    if (S.prop) { save('prop', cut(S.prop.cut)); erase(rest, S.prop.cut); }
    erase(rest, S.arm.cut); if (S.armGone) erase(rest, S.armGone); if (S.propArm) erase(rest, S.propArm.cut);
    // boʻyin: bosh ostidagi joy teri rangi bilan toʻldiriladi (bosh qimirlaganda teshik koʻrinmaydi)
    erase(rest, S.head);
    { // kesim chizigʻi boʻylab 3 px ustma-ustlik: aks holda bosh va soch orasida oq chiziq koʻrinadi
      const band = mk(W, H), k = band.getContext('2d'); k.lineWidth = 6 * K; k.lineJoin = 'round'; poly(k, S.head.filter(p => p[1] > 340), bx, by); k.stroke(); k.globalCompositeOperation = 'source-in'; k.drawImage(full, 0, 0);
      if (S.propArm) erase(band, S.propArm.cut); const u = rest.getContext('2d'); u.globalCompositeOperation = 'destination-over'; u.drawImage(band, 0, 0); u.globalCompositeOperation = 'source-over';
    }
    const [nx, ny] = L(...S.neck);
    const sk = im && (() => { const t = g.getImageData(Math.round((S.skin[0][0] - bx) * K), Math.round((S.skin[0][1] - by) * K), 4, 4).data; return `rgb(${t[0] * 0.9 | 0},${t[1] * 0.84 | 0},${t[2] * 0.8 | 0})`; })();
    bk.fillStyle = sk; bk.beginPath(); bk.ellipse(nx * K, (ny + 2) * K, 21 * K, 17 * K, 0, 0, 7); bk.fill();
    bk.drawImage(rest, 0, 0); if (S.one) keepBig(body); fade(body); save('body', body); save('head', head);
    // 4) yuz kadrlari: koʻz yumish va ogʻiz shakllari (kichik boʻlaklar)
    const face = (fn, name, box) => { const c = mk(W, H), k = c.getContext('2d', { willReadFrequently: true }); fn(k); const [x, y, w, h] = box, o = mk(W, H); o.getContext('2d').drawImage(c, (x - bx) * K, (y - by) * K, w * K, h * K, (x - bx) * K, (y - by) * K, w * K, h * K); save(name, o); return c; };
    const [mx, my, mw, mh] = S.mouth;
    const mask = (k, x, y, rx, ry) => { k.globalCompositeOperation = 'destination-in'; k.save(); k.translate((x - bx) * K, (y - by) * K); k.scale(rx * K, ry * K); const r = k.createRadialGradient(0, 0, 0.62, 0, 0, 1); r.addColorStop(0, '#000'); r.addColorStop(1, '#0000'); k.fillStyle = r; k.fillRect(-1, -1, 2, 2); k.restore(); k.globalCompositeOperation = 'source-over'; };
    const eyesB = [Math.min(...S.eyes.map(e => e[0] - e[2])) - 3, S.eyes[0][1] - 13, 0, 24]; eyesB[2] = Math.max(...S.eyes.map(e => e[0] + e[2])) + 3 - eyesB[0];
    const blink = face(k => S.eyes.forEach(([x, y, rx, ry], i) => {
      const t = mk(W, H), u = t.getContext('2d'); // qovoq: koʻz ostidagi teri tepaga choʻziladi
      u.drawImage(full, (x - rx - 2 - bx) * K, (S.skin[i][1] - by) * K, (2 * rx + 4) * K, 6 * K, (x - rx - 2 - bx) * K, (y - ry - 3 - by) * K, (2 * rx + 4) * K, (2 * ry + 6) * K); mask(u, x, y, rx + 1, ry + 3); k.drawImage(t, 0, 0);
      k.strokeStyle = '#3a2218'; k.lineWidth = 1.7 * K; k.lineCap = 'round'; k.beginPath(); k.moveTo((x - rx + 2 - bx) * K, (y + 1 - by) * K); k.quadraticCurveTo((x - bx) * K, (y + 5 - by) * K, (x + rx - 2 - bx) * K, (y + 1 - by) * K); k.stroke();
    }), 'blink', eyesB);
    const mBox = [mx - mw - 6, my - mh - 6, 2 * mw + 12, 2 * mh + 14], M = {};
    for (const [n, sx, sy] of [['m1', 0.9, 0.62], ['m2', 1.0, 1.22], ['m3', 0.7, 1.05]]) M[n] = face(k => {
      const t = mk(W, H), u = t.getContext('2d'); // teri asosi (yonoq), ustidan kichraytirilgan ogʻiz
      u.drawImage(full, (mx - mw - 4 - bx) * K, (my + mh + 1 - by) * K, (2 * mw + 8) * K, 5 * K, (mx - mw - 4 - bx) * K, (my - mh - 2 - by) * K, (2 * mw + 8) * K, (2 * mh + 6) * K); mask(u, mx, my, mw + 2, mh + 1); if (sx < 1 || sy < 1) k.drawImage(t, 0, 0);
      const v = mk(W, H), e = v.getContext('2d'); e.drawImage(full, (mx - mw - bx) * K, (my - mh - by) * K, 2 * mw * K, 2 * mh * K, (mx - mw * sx - bx) * K, (my - mh * sy + (sy - 1) * 5 - by) * K, 2 * mw * sx * K, 2 * mh * sy * K); mask(e, mx, my + (sy - 1) * 5, mw * sx, mh * sy); k.drawImage(v, 0, 0);
    }, n, mBox);
    R.neck = L(...S.neck); R.shoulders = S.shoulders.map(s => L(...s)); R.mouth = L(mx, my); out.rig[id] = R;
    // 5) oddiy sahifalar uchun qotirilgan kadrlar (hamma kadr bir xil oʻlchamda)
    const stat = over => { const s = 0.72, c = mk(W * s / K, H * s / K), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; const t = mk(W, H); t.getContext('2d').drawImage(full, 0, 0); fade(t); if (over) t.getContext('2d').drawImage(over, 0, 0); k.drawImage(t, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.9); };
    out.files[`${id}/base.webp`] = stat(); out.files[`${id}/blink.webp`] = stat(blink); for (const n of ['m1', 'm2', 'm3']) out.files[`${id}/${n}.webp`] = stat(M[n]);
  }
  return out;
};

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'rig-'))}`, 'about:blank'], { stdio: 'ignore' });
try {
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (list.length) break; } catch { /* */ } await new Promise(r => setTimeout(r, 200)); }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  const src = 'data:image/png;base64,' + readFileSync(join(ROOT, 'design/heroes-original.png')).toString('base64');
  const res = await new Promise(r => { ws.onmessage = m => r(JSON.parse(m.data)); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `(${PAGE})(${JSON.stringify(src)},${JSON.stringify(SRC)},${K})`, awaitPromise: true, returnByValue: true } })); });
  const v = res.result?.result?.value; if (!v) throw new Error(JSON.stringify(res).slice(0, 600));
  let kb = 0;
  for (const [f, u] of Object.entries(v.files)) { const b = Buffer.from(u.split(',')[1], 'base64'), o = join(ROOT, 'public/heroes', f); mkdirSync(resolve(o, '..'), { recursive: true }); writeFileSync(o, b); if (f.startsWith('rig/')) kb += b.length / 1024; }
  writeFileSync(join(ROOT, 'src/lib/stage/rigdata.js'), '// scripts/heroes-rig.mjs yaratadi — qoʻlda oʻzgartirmang (qatlamlar oʻrni va boʻgʻimlar, asl rasm pikselida)\nexport const RIG = ' + JSON.stringify(v.rig, null, 1) + ';\n');
  console.log(Object.keys(v.files).length, 'ta fayl; rig qatlamlari', Math.round(kb), 'KB');
  ws.close();
} finally { chrome.kill(); }
