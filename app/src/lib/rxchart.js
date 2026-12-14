// Tadqiqot diagrammasi: mezonlar boʻyicha oʻrtacha ball (1–3), aniqlovchi va nazorat bosqichlari.
// Har bir guruh (tajriba / nazorat) alohida panelda, y oʻqi hamma panelda bir xil (0–3).
// theme: 'ui' — sahifa ranglari (CSS oʻzgaruvchilari, yorugʻ/qorongʻi rejim);
//        'print' — oq fon va aniq ranglar (PNG rasm, dissertatsiya uchun).
import { CRIT } from '../../supabase/functions/_shared/content.js';
import { COHORT_NAME, r2 } from './research.js';

const COL = {
  ui: { pre: 'var(--rx-pre)', post: 'var(--rx-post)', ink: 'var(--ink)', mut: 'var(--mut)', grid: 'var(--line)', axis: 'var(--mut)', bg: 'none' },
  print: { pre: '#84b9f3', post: '#1b64be', ink: '#191919', mut: '#666666', grid: '#e7e7e7', axis: '#c2c2c2', bg: '#ffffff' }
};
export const RX_SERIES = [['pre', 'Aniqlovchi bosqich'], ['post', 'Nazorat bosqichi']];
const dec = x => String(r2(x)).replace('.', ',');
const FONT = 'font-family="system-ui,-apple-system,Segoe UI,sans-serif"';

/** Diagramma maʼlumotlari: [{ k, name, cats: [{ label, title, pre, post }] }] */
export function chartData(sum) {
  return Object.entries(sum.cohorts).map(([k, c]) => ({
    k, name: COHORT_NAME[k],
    cats: [...CRIT.map(([id, n], i) => ({ label: `M${i + 1}`, title: `M${i + 1}. ${n}`, pre: c.ph.pre.crit[id].mean, post: c.ph.post.crit[id].mean })),
      { label: 'Umumiy', title: 'Umumiy (mezonlar oʻrtachasi)', pre: c.ph.pre.overall.mean, post: c.ph.post.overall.mean, total: true }]
  })).filter(p => p.cats.some(x => x.pre != null || x.post != null));
}

// Yuqori burchaklari 4px yumaloq ustun (pastki qismi oʻqqa tekis)
const bar = (x, y, w, h) => {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

/** Bitta guruh paneli (SVG ichki elementlari), x0/y0 — panel joyi */
function panel(p, C, x0, y0, W, H) {
  const L = 30, R = 24, T = 30, Bm = 30, pw = W - L - R, ph = H - T - Bm, n = p.cats.length;
  const gw = pw / n, bw = Math.min(20, gw * 0.34), y = v => T + ph - (v / 3) * ph;
  let s = `<text x="${x0 + L}" y="${y0 + 16}" fill="${C.ink}" font-size="14" font-weight="700">${p.name}</text>`;
  for (const v of [1, 2, 3]) s += `<line x1="${x0 + L}" x2="${x0 + W - R}" y1="${y0 + y(v)}" y2="${y0 + y(v)}" stroke="${C.grid}" stroke-width="1"/><text x="${x0 + L - 6}" y="${y0 + y(v) + 4}" fill="${C.mut}" font-size="11" text-anchor="end">${v}</text>`;
  s += `<line x1="${x0 + L}" x2="${x0 + W - R}" y1="${y0 + T + ph}" y2="${y0 + T + ph}" stroke="${C.axis}" stroke-width="1"/><text x="${x0 + L - 6}" y="${y0 + T + ph + 4}" fill="${C.mut}" font-size="11" text-anchor="end">0</text>`;
  p.cats.forEach((c, i) => {
    const cx = x0 + L + gw * i + gw / 2;
    RX_SERIES.forEach(([key, sn], j) => {
      const v = c[key];
      if (v == null) return;
      const bx = j ? cx + 1 : cx - 1 - bw, by = y0 + y(v), bh = y0 + T + ph - by;
      s += `<path d="${bar(bx, by, bw, bh)}" fill="${C[key]}"><title>${p.name} · ${c.title} · ${sn}: ${dec(v)}</title></path>`;
      // yonma-yon qiymatlar ustma-ust tushmasin: birinchisi chapga, ikkinchisi oʻngga qarab yoziladi
      if (c.total) s += `<text x="${j ? bx : bx + bw}" y="${by - 5}" fill="${C.ink}" font-size="11" font-weight="700" text-anchor="${j ? 'start' : 'end'}">${dec(v)}</text>`;
    });
    s += `<text x="${cx}" y="${y0 + T + ph + 18}" fill="${c.total ? C.ink : C.mut}" font-size="12" ${c.total ? 'font-weight="700"' : ''} text-anchor="middle"><title>${c.title}</title>${c.label}</text>`;
  });
  return s;
}

const legend = (C, x, y) => RX_SERIES.map(([k, n], i) => {
  const lx = x + i * 170;
  return `<rect x="${lx}" y="${y - 10}" width="12" height="12" rx="3" fill="${C[k]}"/><text x="${lx + 18}" y="${y}" fill="${C.ink}" font-size="12">${n}</text>`;
}).join('');

/** Sahifa uchun: har bir guruh alohida kichik SVG (telefonda ustma-ust tushadi) */
export function chartPanels(sum) {
  const C = COL.ui, W = 380, H = 240;
  return chartData(sum).map(p => `<svg class="rxpanel" viewBox="0 0 ${W} ${H}" role="img" aria-label="${p.name}: mezonlar boʻyicha oʻrtacha ball, aniqlovchi va nazorat bosqichlari" ${FONT}>${panel(p, C, 0, 0, W, H)}</svg>`).join('');
}
export const chartLegend = () => `<svg class="rxlegend" viewBox="0 0 340 18" aria-hidden="true" ${FONT}>${legend(COL.ui, 2, 14)}</svg>`;

/** Rasm uchun: barcha panellar va izoh bitta SVG da (oq fon) */
export function chartSvg(sum) {
  const C = COL.print, P = chartData(sum), W = 380, H = 240, pad = 16;
  if (!P.length) return null;
  const w = pad * 2 + P.length * W, h = H + 40;
  return {
    w, h,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${FONT}><rect width="${w}" height="${h}" fill="${C.bg}"/>${legend(C, pad + 30, 24)}${P.map((p, i) => panel(p, C, pad + i * W, 36, W, H)).join('')}</svg>`
  };
}

/** SVG → PNG (scale marta kattaroq) va yuklab olish */
export function downloadPng(name, { svg, w, h }, scale = 3) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = w * scale; cv.height = h * scale;
      const ctx = cv.getContext('2d');
      ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
      cv.toBlob(b => {
        if (!b) return reject(new Error('png'));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        resolve();
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('svg'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
