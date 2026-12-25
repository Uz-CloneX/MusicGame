// Service worker: oʻyin internetsiz ham ochilsin (bogʻchada internet uzilib qolsa).
// Build paytida vite.config.js (mq-sw plagini) boshiga VERSION, BASE va PRECACHE qoʻshib, dist/sw.js qilib chiqaradi.
// Sahifalar: avval tarmoq (yangi versiya darhol kelsin), boʻlmasa keshdan. /assets/* (nomida xesh bor): keshdan.
// Supabase va boshqa API soʻrovlariga tegilmaydi.
/* global VERSION, BASE, PRECACHE */
const CACHE = 'mq-' + VERSION;
const FONTS = 'mq-fonts';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mq-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });

async function page(req) {
  try {
    const r = await timeout(fetch(req), 6000);
    if (r.ok) { const c = await caches.open(CACHE); c.put(req, r.clone()); }
    return r;
  } catch {
    const c = await caches.open(CACHE), u = new URL(req.url);
    return (await c.match(req, { ignoreSearch: true })) ||
      (await c.match(u.pathname === BASE ? BASE + 'index.html' : u.pathname)) ||
      (await c.match(BASE + 'index.html')) || Response.error();
  }
}

async function asset(req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone());
  return r;
}

// Google Fonts: keshdan darhol, fonda yangilanadi
async function font(req) {
  const c = await caches.open(FONTS), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
  return hit || net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return e.respondWith(font(req));
  if (u.origin !== self.location.origin) return;
  if (req.mode === 'navigate') return e.respondWith(page(req));
  if (u.pathname.startsWith(BASE + 'assets/') || PRECACHE.includes(u.pathname)) return e.respondWith(asset(req));
  // qahramon rasmlari, cholgʻu ovozlari va qahramonlar nutqi: roʻyxat (.json) — avval tarmoq, fayllar — keshdan
  if (u.pathname.startsWith(BASE + 'heroes/') || u.pathname.startsWith(BASE + 'samples/') || u.pathname.startsWith(BASE + 'voice/')) return e.respondWith(u.pathname.endsWith('.json') ? page(req) : asset(req));
});
