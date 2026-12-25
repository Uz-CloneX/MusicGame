// Yoʻlboshchi qahramonlar rasmi (SVG): Barchinoy va Alpomish — «Alpomish» dostoni qahramonlari bolalar qiyofasida.
// Sinflar umumiy qahramonlar bilan bir xil (h-all, h-head, h-eyes, h-armr, h-m0..3) — gapirish animatsiyasi
// heroanim.js orqali ishlaydi. Qoʻshimcha emotsiya qismlari (g-*) guide.css da [data-emo="…"] bilan yoqiladi:
//   joy · wow · think · praise · cheer · dance
const SK = '#f3c9a0', HAIR = '#2b1a12';

// Atlas / yoʻl-yoʻl mato: trapetsiya ichida tik chiziqlar (zig — atlasning «abr» qirrasi)
function strips(t0, t1, yt, b0, b1, yb, cols, n, zig) {
  const edge = i => {
    const xt = t0 + (t1 - t0) * i / n, xb = b0 + (b1 - b0) * i / n, pts = [];
    for (let k = 0; k <= 8; k++) {
      const f = k / 8, inner = i > 0 && i < n && k > 0 && k < 8;
      pts.push([xt + (xb - xt) * f + (inner ? (k % 2 ? zig : -zig) : 0), yt + (yb - yt) * f]);
    }
    return pts;
  };
  let s = '';
  for (let i = 0; i < n; i++) {
    const pts = [...edge(i), ...edge(i + 1).reverse()];
    s += `<path d="M${pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z" fill="${cols[i % cols.length]}"/>`;
  }
  return s;
}

// Yuz: koʻzlar, qoshlar, ogʻiz shakllari (gapirish + emotsiyalar)
function face({ lash, brow }) {
  const bw = brow || 2.2;
  let s = `<g class="g-brow l"><path d="M44 48.5q5.5-3.2 11 0" stroke="${HAIR}" stroke-width="${bw}" fill="none" stroke-linecap="round"/></g>`
    + `<g class="g-brow r"><path d="M65 48.5q5.5-3.2 11 0" stroke="${HAIR}" stroke-width="${bw}" fill="none" stroke-linecap="round"/></g>`;
  s += `<g class="g-eyw"><g class="h-eyes"><ellipse cx="50" cy="58" rx="3.9" ry="4.9" fill="${HAIR}"/><ellipse cx="70" cy="58" rx="3.9" ry="4.9" fill="${HAIR}"/>`
    + `<circle cx="51.4" cy="56.2" r="1.5" fill="#fff"/><circle cx="71.4" cy="56.2" r="1.5" fill="#fff"/>`
    + (lash ? `<path d="M46.4 55.2l-2.6-2M73.6 55.2l2.6-2" stroke="${HAIR}" stroke-width="1.6" stroke-linecap="round"/>` : '') + '</g></g>';
  s += `<path class="g-eyj" d="M45.5 59q4.5-5.5 9 0M65.5 59q4.5-5.5 9 0" stroke="${HAIR}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  s += `<circle cx="44.5" cy="67" r="4.6" fill="#f59a9a" opacity=".6"/><circle cx="75.5" cy="67" r="4.6" fill="#f59a9a" opacity=".6"/>`;
  s += `<path d="M59 62.5q1 1.8 2 0" stroke="#c98d68" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  // ogʻiz: tinch tabassum, gapirish (1 kichik, 2 katta, 3 «o»), emotsiyalar
  s += `<path class="h-m h-m0" d="M53 69q7 6.4 14 0" stroke="#a33" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
    + `<ellipse class="h-m h-m1" cx="60" cy="71" rx="4.6" ry="2.3" fill="#7a1f1f"/>`
    + `<g class="h-m h-m2"><ellipse cx="60" cy="71" rx="6" ry="4.7" fill="#7a1f1f"/><ellipse cx="60" cy="73.4" rx="3.4" ry="1.7" fill="#e57373"/></g>`
    + `<ellipse class="h-m h-m3" cx="60" cy="71" rx="3.4" ry="4.1" fill="#7a1f1f"/>`
    + `<g class="g-mj"><path d="M51.5 68h17q-1 9.5-8.5 9.5t-8.5-9.5z" fill="#7a1f1f"/><path d="M53 68h14v2.2h-14z" fill="#fff"/><ellipse cx="60" cy="74.6" rx="3.4" ry="1.7" fill="#e57373"/></g>`
    + `<ellipse class="g-mw" cx="60" cy="71.5" rx="3.3" ry="4.4" fill="#7a1f1f"/>`
    + `<path class="g-mt" d="M55 71.5q4.5-2.4 9.5.8" stroke="#a33" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return s;
}
const SPARK = `<g class="g-spark" fill="#f2b21c">${[[20, 30, 1], [100, 24, .8], [106, 62, .7], [14, 74, .6]].map(([x, y, k]) => `<path d="M${x} ${y - 7 * k}l${2 * k} ${5 * k} ${5 * k} ${2 * k}-${5 * k} ${2 * k}-${2 * k} ${5 * k}-${2 * k}-${5 * k}-${5 * k}-${2 * k} ${5 * k}-${2 * k}z"/>`).join('')}</g>`;
const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="5.6" fill="${SK}"/>`;

function barchin() {
  let s = '';
  // orqadagi qirq kokil (mayda oʻrilgan sochlar) va sochpopuklar
  const br = [[40, 62, 33, 150], [43, 68, 38, 158], [46, 72, 44, 154], [80, 62, 87, 150], [77, 68, 82, 158], [74, 72, 76, 154]];
  s += br.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}Q${(x1 + x2) / 2 + (x1 < 60 ? -5 : 5)} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="${HAIR}" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M${x1} ${y1}Q${(x1 + x2) / 2 + (x1 < 60 ? -5 : 5)} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="#5a3a28" stroke-width="2" stroke-dasharray="2 3" fill="none"/><circle cx="${x2}" cy="${y2 + 2}" r="2.6" fill="#ffd23f"/>`).join('');
  // lozim va kavush
  s += `<rect x="47" y="172" width="9" height="16" fill="#7b3fa0"/><rect x="64" y="172" width="9" height="16" fill="#7b3fa0"/><path d="M47 180h9M64 180h9" stroke="#ffd23f" stroke-width="1.6"/>`
    + `<path d="M40 192q1-6 10-6h7v6z" fill="#d7263d"/><path d="M80 192q-1-6-10-6h-7v6z" fill="#d7263d"/><circle cx="41" cy="191" r="1.6" fill="#ffd23f"/><circle cx="79" cy="191" r="1.6" fill="#ffd23f"/>`;
  // atlas koʻylak
  s += strips(44, 76, 95, 30, 90, 180, ['#e94f8a', '#ffd23f', '#0f8b8d', '#e94f8a', '#7b3fa0', '#ffd23f', '#0f8b8d', '#e94f8a'], 8, 2.4);
  s += `<path d="M30 180h60" stroke="#c2185b" stroke-width="3"/>`;
  // zarli nimcha
  s += `<path d="M44 97L55 95 56 134 38 134Z" fill="#5b1b4a" stroke="#f2b21c" stroke-width="1.6" stroke-linejoin="round"/><path d="M76 97L65 95 64 134 82 134Z" fill="#5b1b4a" stroke="#f2b21c" stroke-width="1.6" stroke-linejoin="round"/>`
    + `<g fill="#f2b21c"><circle cx="46" cy="112" r="1.6"/><circle cx="47" cy="122" r="1.6"/><circle cx="74" cy="112" r="1.6"/><circle cx="73" cy="122" r="1.6"/></g>`;
  // chap qoʻl — doira bilan
  s += `<g class="g-pl"><g class="h-arml"><path d="M45 100q-13 20-12 42" stroke="#e94f8a" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M29 139l8 2" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>`
    + `<circle cx="25" cy="152" r="13" fill="#f6e3b4" stroke="#8a4b20" stroke-width="3.4"/><circle cx="25" cy="152" r="8" fill="none" stroke="#e8cf98" stroke-width="1.2"/>`
    + [0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(25 + 10.4 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(152 + 10.4 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="1.5" fill="#c9a227"/>`).join('')
    + hand(33, 145) + '</g></g>';
  // oʻng qoʻl
  s += `<g class="g-pr"><g class="h-armr"><path d="M75 100q13 20 12 42" stroke="#e94f8a" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M83 141l8-2" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>${hand(87, 145)}</g></g>`;
  s += `<rect x="54" y="78" width="12" height="16" fill="${SK}"/>`;
  // bosh: quloq, zirak, yuz, soch, gulli doʻppi
  s += `<g class="h-head"><circle cx="36" cy="60" r="4.2" fill="${SK}"/><circle cx="84" cy="60" r="4.2" fill="${SK}"/>`
    + `<circle cx="36" cy="67" r="2.2" fill="#f2b21c"/><path d="M36 69l-1.6 3.4h3.2z" fill="#d7263d"/><circle cx="84" cy="67" r="2.2" fill="#f2b21c"/><path d="M84 69l-1.6 3.4h3.2z" fill="#d7263d"/>`
    + `<circle cx="60" cy="58" r="24" fill="${SK}"/>`
    + `<path d="M36 61Q33 34 60 32Q87 34 84 61Q81 47 70 44Q63 49 60 44Q57 49 50 44Q39 47 36 61Z" fill="${HAIR}"/>`
    + `<path d="M37 42L40 27Q60 20 80 27L83 42Q60 35 37 42Z" fill="#d7263d"/><path d="M38 40.6Q60 33.6 82 40.6" stroke="#f2b21c" stroke-width="2.2" fill="none"/>`
    + `<g>${[[48, 31], [60, 28], [72, 31]].map(([x, y]) => `<g fill="#fff">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(x + 2.6 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(y + 2.6 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="1.5"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="1.3" fill="#f2b21c"/>`).join('')}</g>`
    + face({ lash: true }) + '</g>';
  return s;
}

function alpomish() {
  let s = '';
  // orqadagi doʻmbira (baxshi cholgʻusi)
  s += `<g transform="rotate(22 82 130)"><ellipse cx="82" cy="134" rx="12" ry="17" fill="#c27a35" stroke="#7a3a12" stroke-width="2.4"/><circle cx="82" cy="130" r="3" fill="#5a3410"/></g>`
    + `<path d="M84 118L101 42" stroke="#7a3a12" stroke-width="5" stroke-linecap="round"/><path d="M85 117L101.6 43M83.4 116.6L100 42.6" stroke="#f4e3c0" stroke-width=".6"/>`
    + `<rect x="97" y="33" width="8" height="11" rx="2" fill="#5a3410" transform="rotate(13 101 38)"/><path d="M96 36h-3M97 40h-3M105 35h3M105 39h3" stroke="#5a3410" stroke-width="1.8" stroke-linecap="round"/>`;
  // etik
  s += `<rect x="46" y="170" width="10" height="20" rx="2.5" fill="#2b2b2b"/><rect x="64" y="170" width="10" height="20" rx="2.5" fill="#2b2b2b"/><path d="M41 192q0-5 8-5h7v5zM79 192q0-5-8-5h-7v5z" fill="#1b1b1b"/>`;
  // yoʻl-yoʻl chopon, oq koʻylak, jiyak
  s += strips(43, 77, 95, 32, 88, 178, ['#24408e', '#2e7d4f', '#24408e', '#6a2c8a', '#24408e', '#2e7d4f', '#24408e', '#6a2c8a', '#24408e', '#2e7d4f'], 10, 0);
  s += `<path d="M54 95h12l-3.5 33h-5z" fill="#f4f4f4"/><path d="M54 95l3 83M66 95l-3 83" stroke="#d7263d" stroke-width="2.4"/><path d="M32 178h56" stroke="#d7263d" stroke-width="3"/>`;
  // belbogʻ
  s += `<path d="M38.4 125h43.2l.6 9h-44.4z" fill="#d7263d"/><path d="M39 128h42M39 131h42" stroke="#a51d2d" stroke-width=".8"/><path d="M61 133l-3 15h5l1-15zM65 133l2 14h5l-3-14z" fill="#d7263d"/><path d="M58 148h5M67 147h5" stroke="#f2b21c" stroke-width="2"/>`;
  // doʻmbira qayishi
  s += `<path d="M48 97L84 140" stroke="#5a3410" stroke-width="3" stroke-linecap="round"/>`;
  // qoʻllar
  s += `<g class="g-pl"><g class="h-arml"><path d="M44 100q-14 20-12 43" stroke="#24408e" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M27 140l9 2" stroke="#d7263d" stroke-width="3" stroke-linecap="round"/>${hand(32, 146)}</g></g>`;
  s += `<g class="g-pr"><g class="h-armr"><path d="M76 100q14 20 12 43" stroke="#24408e" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M84 142l9-2" stroke="#d7263d" stroke-width="3" stroke-linecap="round"/>${hand(88, 146)}</g></g>`;
  s += `<rect x="54" y="78" width="12" height="16" fill="${SK}"/>`;
  // bosh: quloq, yuz, kalta soch, chust doʻppi
  s += `<g class="h-head"><circle cx="36" cy="60" r="4.2" fill="${SK}"/><circle cx="84" cy="60" r="4.2" fill="${SK}"/>`
    + `<circle cx="60" cy="58" r="24" fill="${SK}"/>`
    + `<path d="M36.5 60Q35 44 43 41L45 49Q40 51 38.6 60ZM83.5 60Q85 44 77 41L75 49Q80 51 81.4 60Z" fill="${HAIR}"/><path d="M42 44Q60 38 78 44L77 47Q60 42 43 47Z" fill="${HAIR}"/>`
    + `<path d="M36 44L39 28Q60 21 81 28L84 44Q60 38 36 44Z" fill="#1b1b1b"/><path d="M37 42.6Q60 36.6 83 42.6" stroke="#e8e8e8" stroke-width="1.3" fill="none"/>`
    + `<g fill="#fff">${[46, 60, 74].map(x => `<path d="M${x} 39.5q-4-6 0-10q4 4 0 10z"/>`).join('')}</g>`
    + face({ brow: 2.9 }) + '</g>';
  return s;
}

const BODY = { barchin, alpomish };
const cache = {};
export const isGuideArt = k => !!BODY[k];
/** Toʻliq SVG; bd — koʻz pirpiratish kechikishi (s), g — «yoʻlboshchi» sifatida chizilgan (tanlov almashsa yangilanadi) */
export function guideSvg(k, bd = 0, g = false) {
  cache[k] ||= BODY[k]();
  return `<svg class="hero-svg hero-guide" data-hero="${k}"${g ? ' data-guide="1"' : ''} viewBox="0 0 120 200" aria-hidden="true" style="--bd:-${bd}s">`
    + `<ellipse cx="60" cy="195" rx="34" ry="5" fill="#0002"/><g class="h-all">${cache[k]}${SPARK}</g></svg>`;
}
