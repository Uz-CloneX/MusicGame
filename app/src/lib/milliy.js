// Oʻzbek milliy meʼmorchiligi bezaklari (SVG): peshtoq, gumbaz, minora, ayvon ustuni, girih va suzani naqshlari.
// Shakllar umumlashtirilgan: Registon (Samarqand), Kalon va Mir Arab (Buxoro), Ichan-qalʼa (Xiva) ruhida.
const TQ = '#1aa6bd', TQD = '#0b7a93', KB = '#1f5b9e', KBD = '#173f73', OL = '#ffc83d', QUM = '#efd6a2', QUMD = '#d9b877', OQ = '#fff7e2';

/** Sakkiz qirrali girih yulduzi */
export const star8 = (x, y, r, fill, stroke = '') => `<g transform="translate(${x} ${y})" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ''}><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}"/><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" transform="rotate(45)"/></g>`;
// oʻtkir uchli ravoq (x — markaz, y — pastki chegara)
const arch = (x, y, w, h) => { const l = x - w / 2, r = x + w / 2, s = y - h * 0.58; return `M${l} ${y}V${s}C${l} ${y - h * 0.86} ${x - w * 0.2} ${y - h * 0.92} ${x} ${y - h}C${x + w * 0.2} ${y - h * 0.92} ${r} ${y - h * 0.86} ${r} ${s}V${y}Z`; };

/** Gumbaz: qovurgʻali yoki silliq, tepasida qubba */
export function dome(x, y, r, c = TQ, ribs = true) {
  const w = r * 0.86, d = `M${x - w} ${y}C${x - r * 1.18} ${y - r * 0.62} ${x - r * 0.72} ${y - r * 1.28} ${x} ${y - r * 1.62}C${x + r * 0.72} ${y - r * 1.28} ${x + r * 1.18} ${y - r * 0.62} ${x + w} ${y}Z`;
  const rb = ribs ? [-0.62, -0.32, 0, 0.32, 0.62].map(k => `<path d="M${x + w * k} ${y}Q${x + r * k * 1.35} ${y - r * 0.8} ${x} ${y - r * 1.6}" fill="none" stroke="#ffffff66" stroke-width="${r * 0.06}"/>`).join('') : '';
  return `<rect x="${x - w}" y="${y}" width="${2 * w}" height="${r * 0.42}" fill="${KB}"/><path d="M${x - w} ${y + r * 0.21}h${2 * w}" stroke="${OL}" stroke-width="${r * 0.13}" stroke-dasharray="${r * 0.13} ${r * 0.13}"/>`
    + `<path d="${d}" fill="${c}"/>${rb}<path d="M${x + r * 0.35} ${y - r * 0.1}C${x + r} ${y - r * 0.6} ${x + r * 0.6} ${y - r * 1.2} ${x} ${y - r * 1.6}C${x + r * 0.7} ${y - r * 1.28} ${x + r * 1.18} ${y - r * 0.62} ${x + w} ${y}Z" fill="#0002"/>`
    + `<path d="M${x} ${y - r * 1.6}v${-r * 0.3}" stroke="${OL}" stroke-width="${r * 0.08}"/><circle cx="${x}" cy="${y - r * 1.74}" r="${r * 0.09}" fill="${OL}"/><circle cx="${x}" cy="${y - r * 1.93}" r="${r * 0.06}" fill="${OL}"/>`;
}
/** Minora: pastga kengayadi, koshin belbogʻlar, tepasida sharafa */
export function minar(x, y, h, w, { body = QUM, band = [TQ, KB, TQ], cap = TQ } = {}) {
  const t = w * 0.72, at = f => w - (w - t) * f;
  const bands = band.map((c, i) => { const f = (i + 0.7) / (band.length + 0.6), ww = at(f), yy = y - h * f; return `<rect x="${x - ww / 2}" y="${yy - h * 0.045}" width="${ww}" height="${h * 0.09}" fill="${c}"/><path d="M${x - ww / 2} ${yy}h${ww}" stroke="${OL}" stroke-width="${h * 0.02}" stroke-dasharray="${w * 0.12} ${w * 0.1}"/>`; }).join('');
  return `<path d="M${x - w / 2} ${y}L${x - t / 2} ${y - h}h${t}L${x + w / 2} ${y}Z" fill="${body}"/>${bands}<path d="M${x + w * 0.12} ${y}L${x + t * 0.12} ${y - h}h${t * 0.38}L${x + w / 2} ${y}Z" fill="#0001"/>`
    + `<path d="M${x - t * 0.78} ${y - h - w * 0.28}h${t * 1.56}l${-t * 0.28} ${w * 0.3}h${-t}z" fill="${QUMD}"/><rect x="${x - t * 0.55}" y="${y - h - w * 0.62}" width="${t * 1.1}" height="${w * 0.36}" fill="${body}"/><path d="M${x - t * 0.6} ${y - h - w * 0.6}Q${x - t * 0.5} ${y - h - w * 1.1} ${x} ${y - h - w * 1.3}Q${x + t * 0.5} ${y - h - w * 1.1} ${x + t * 0.6} ${y - h - w * 0.6}Z" fill="${cap}"/>`;
}
/** Peshtoq: koshinli hoshiya, oʻtkir ravoq, ichida darcha */
export function peshtoq(x, y, w, h, { tile = KB, inner = TQD, door = '#8a4b20' } = {}) {
  const b = w * 0.1, l = x - w / 2, n = Math.max(3, Math.round(h / (b * 1.5)));
  const side = sx => Array.from({ length: n }, (_, i) => star8(sx, y - h + b * 1.6 + i * ((h - b * 1.7) / n), b * 0.2, OL)).join('');
  const top = Array.from({ length: 7 }, (_, i) => star8(l + b + i * ((w - 2 * b) / 6), y - h + b / 2, b * 0.2, OL)).join('');
  const aw = w * 0.6, ah = h * 0.74;
  return `<rect x="${l}" y="${y - h}" width="${w}" height="${h}" fill="${QUM}"/><path d="M${l} ${y}V${y - h}h${w}V${y}h${-b}V${y - h + b}h${-(w - 2 * b)}V${y}z" fill="${tile}"/>${top}${side(l + b / 2)}${side(l + w - b / 2)}`
    + `<rect x="${l + b * 1.4}" y="${y - h + b * 1.4}" width="${w - b * 2.8}" height="${h - b * 1.4}" fill="${TQ}"/>${star8(x - w * 0.24, y - h * 0.79, b * 0.42, OQ)}${star8(x + w * 0.24, y - h * 0.79, b * 0.42, OQ)}`
    + `<path d="${arch(x, y, aw * 1.12, ah * 1.06)}" fill="${OL}"/><path d="${arch(x, y, aw, ah)}" fill="${inner}"/><path d="${arch(x, y, aw * 0.78, ah * 0.8)}" fill="${KBD}"/>`
    + `<path d="${arch(x, y, aw * 0.42, ah * 0.46)}" fill="${door}"/><path d="M${x} ${y}v${-ah * 0.42}" stroke="#0005" stroke-width="${w * 0.012}"/>`;
}
// yon qanot: qator ravoqchalar
const wing = (x, y, w, h, n) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${QUM}"/><rect x="${x}" y="${y - h}" width="${w}" height="${h * 0.13}" fill="${KB}"/><path d="M${x} ${y - h * 0.935}h${w}" stroke="${OL}" stroke-width="${h * 0.05}" stroke-dasharray="${h * 0.07} ${h * 0.07}"/>`
  + Array.from({ length: n }, (_, i) => { const cx = x + (i + 0.5) * w / n, aw = w / n * 0.62; return `<path d="${arch(cx, y, aw, h * 0.72)}" fill="${TQ}"/><path d="${arch(cx, y, aw * 0.72, h * 0.6)}" fill="${KBD}"/>`; }).join('');
const wall = (x, y, w, h) => { const n = Math.round(w / 9); return `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${QUMD}"/>${Array.from({ length: n }, (_, i) => `<path d="M${x + i * w / n} ${y - h + 1}v-5q${w / n * 0.36} -6 ${w / n * 0.72} 0v5z" fill="${QUMD}"/>`).join('')}${Array.from({ length: Math.ceil(w / 46) }, (_, i) => `<path d="M${x + 4 + i * 46} ${y}l3 ${-h - 9}q8 -7 16 0l3 ${h + 9}z" fill="${QUM}"/>`).join('')}`; };

// Registon: uch madrasa
const REGISTON = `${minar(20, 120, 78, 11)}${wing(26, 120, 34, 34, 2)}${peshtoq(74, 120, 44, 62)}${minar(104, 120, 78, 11)}`
  + `${wing(110, 120, 88, 30, 5)}${dome(130, 80, 14, TQ)}${peshtoq(156, 120, 36, 50, { inner: KB })}`
  + `${minar(206, 120, 78, 11)}${dome(222, 78, 12, TQ)}${dome(282, 78, 12, TQ)}${wing(212, 120, 80, 32, 4)}${peshtoq(252, 120, 44, 62)}${minar(294, 120, 78, 11)}`;
// Buxoro: Kalon minorasi, ikki moviy gumbaz
const BUXORO = `${minar(52, 120, 96, 18, { band: [QUMD, TQ, QUMD, TQ, QUMD], cap: QUMD })}${wing(74, 120, 200, 34, 8)}${dome(116, 74, 21, TQ, false)}${dome(236, 74, 21, TQ, false)}${peshtoq(176, 120, 58, 74)}${wall(262, 120, 38, 26)}`;
// Xiva: Kalta minor, Islomxoʻja minorasi, qalʼa devori
const XIVA = `${wall(0, 120, 300, 24)}${minar(214, 120, 104, 12, { band: [KB, OQ, TQ, OQ, KB, OQ, TQ], cap: TQ })}<path d="M54 120l7-62h50l7 62z" fill="${TQ}"/>${[66, 80, 94, 108].map((y, i) => `<path d="M${58 - i * 1.4} ${y}h${56 + i * 2.8}" stroke="${[KB, OQ, KB, OL][i]}" stroke-width="6" stroke-dasharray="${i % 2 ? '6 4' : ''}"/>`).join('')}<rect x="59" y="52" width="54" height="7" fill="${OQ}"/>${dome(262, 88, 15, TQ)}${peshtoq(160, 120, 46, 58)}`;
export const SCENE_REGISTON = REGISTON, SCENE_BUXORO = BUXORO, SCENE_XIVA = XIVA;

/** Bosh sahifa manzarasi (1200×360): osmon, quyosh, tut daraxtlari, uch shahar meʼmorchiligi */
export function panorama() {
  const tut = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0l1-30h4l1 30z" fill="#8a4b20"/><circle cx="0" cy="-42" r="18" fill="#3f9d57"/><circle cx="-13" cy="-33" r="12" fill="#2f8a49"/><circle cx="13" cy="-34" r="12" fill="#52b06a"/></g>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".85"><ellipse cx="0" cy="0" rx="34" ry="12"/><circle cx="-12" cy="-8" r="13"/><circle cx="8" cy="-12" r="16"/></g>`;
  const note = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse cx="0" cy="0" rx="8" ry="6" transform="rotate(-20)"/><path d="M5.5 -2V-32l16 6v7l-12-4.500V-2z"/></g>`;
  return `<svg class="pano" viewBox="0 0 1200 360" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="pnS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>`
    + `<rect width="1200" height="360" fill="url(#pnS)"/><circle cx="640" cy="84" r="60" fill="${OL}" opacity=".25"/><circle cx="640" cy="84" r="42" fill="${OL}"/>${cloud(500, 74, 1)}${cloud(800, 52, 1.3)}${cloud(1110, 92, 1)}`
    + `<g opacity=".5"><g transform="translate(430 146) scale(1.25)">${XIVA}</g></g><g transform="translate(560 62) scale(2.05)">${REGISTON}</g>`
    + `<path d="M0 316Q300 286 620 306T1200 300V360H0Z" fill="var(--hill)"/><path d="M0 338Q340 314 700 332T1200 326V360H0Z" fill="var(--hill2)"/>${tut(520, 316, 1.05)}${tut(1184, 312, 1.2)}${note(735, 74, '#e0527f', 1)}${note(905, 44, TQD, 1.2)}${note(1052, 78, '#f08a24', 1)}</svg>`;
}

/** Sarlavha ostidagi koshin hoshiya va ravoqchalar */
export const FRIZ = `<svg class="friz" aria-hidden="true" width="100%" height="26"><defs><pattern id="mgF" width="48" height="26" patternUnits="userSpaceOnUse"><path d="M0 0h48v9q-6 1 -8.500 6T24 26Q17 20 8.500 15T0 9z" fill="${KB}"/><path d="M0 0h48v3H0z" fill="${OL}"/>${star8(24, 11, 4.2, OL)}${star8(24, 11, 2, KB)}<circle cx="6" cy="7" r="1.8" fill="${OQ}"/><circle cx="42" cy="7" r="1.800" fill="${OQ}"/></pattern></defs><rect width="100%" height="26" fill="url(#mgF)"/></svg>`;
/** Sahifa pastidagi shahar silueti */
export const SILUET = `<svg class="siluet" viewBox="0 0 1200 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g transform="translate(60 0) scale(1.080)">${BUXORO}</g><g transform="translate(436 0) scale(1.080)">${REGISTON}</g><g transform="translate(812 0) scale(1.080)">${XIVA}</g></svg>`;

const B = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
export const BRAND = 'Musiqa Olami', TAGLINE = 'Musiqiy ertaklar olamiga sayohat';
/** Sarlavhadagi logotip: belgi + nom */
export const LOGO = `<img class="lmark" src="${B}brand/mark.webp" width="372" height="338" alt="">`;
export const logoFull = (cls = '') => `<img class="lfull ${cls}" src="${B}brand/logo.webp" width="641" height="708" alt="${BRAND}">`;

/** Boʻlim darvozalari (bosh sahifa) */
export const gate = ({ href, c, n, d, pic }) => `<a class="gate" href="${href}" style="--c:${c}"><span class="gate-a"><span class="gate-i">${pic}</span></span><b>${n}</b><small>${d}</small></a>`;
