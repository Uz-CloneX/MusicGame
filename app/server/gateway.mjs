// Shlyuz: sayt va API uchun yagona kirish nuqtasi (faqat 127.0.0.1, standart port 54380).
//   /              → dist-local/ (sayt)
//   /auth/v1/*     → Supabase Auth (GoTrue)      /auth/v1/admin/* yopiq
//   /rest/v1/*     → PostgREST                    (RLS bazada)
//   /functions/v1/<nom> → Deno funksiyalari (ai, tts)
// Har bir IP uchun soʻrovlar cheklanadi, xavfsizlik sarlavhalari qoʻshiladi.
import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { join, normalize, extname, sep } from 'node:path';
import { PORT, SITE } from './lib.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const HOP = new Set(['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade', 'host']);
const MAX_BODY = 1024 * 1024;

// IP boʻyicha cheklov: [daqiqadagi soʻrovlar soni]
const LIMITS = { auth: 60, fn: 30, rest: 600, static: 600 };
const buckets = new Map();
function allowed(ip, kind) {
  const key = kind + ':' + ip, now = Date.now(), lim = LIMITS[kind];
  let b = buckets.get(key);
  if (!b) { b = { t: lim, at: now }; buckets.set(key, b); }
  b.t = Math.min(lim, b.t + (now - b.at) / 60000 * lim); b.at = now;
  if (b.t < 1) return false;
  b.t -= 1; return true;
}
setInterval(() => { const old = Date.now() - 10 * 60000; for (const [k, b] of buckets) if (b.at < old) buckets.delete(k); }, 60000).unref();

function security(res, req) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (req.headers['x-forwarded-proto'] === 'https') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
}
const json = (res, status, body, extra = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', ...extra }); res.end(JSON.stringify(body)); };

function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'method_not_allowed' });
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(SITE, p));
  if (!file.startsWith(SITE + sep)) return json(res, 400, { error: 'bad_path' });
  let st;
  try { st = statSync(file); } catch { st = null; }
  if (!st || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Sahifa topilmadi'); }
  const ext = extname(file), html = ext === '.html';
  res.writeHead(200, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Content-Length': st.size,
    'Cache-Control': html ? 'no-cache' : p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
    ...(html ? { 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'" } : {})
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

function proxy(req, res, port, path, ip) {
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) if (!HOP.has(k)) headers[k] = v;
  headers['x-forwarded-for'] = ip;
  headers['x-forwarded-proto'] = req.headers['x-forwarded-proto'] || 'http';
  headers['x-mq-client-ip'] = ip; // GoTrue: GOTRUE_RATE_LIMIT_HEADER
  const up = http.request({ host: '127.0.0.1', port, method: req.method, path, headers }, r => {
    const h = {};
    for (const [k, v] of Object.entries(r.headers)) if (!HOP.has(k)) h[k] = v;
    res.writeHead(r.statusCode, h);
    r.pipe(res);
  });
  up.on('error', () => { if (!res.headersSent) json(res, 502, { error: 'service_unavailable' }); else res.destroy(); });
  let size = 0;
  req.on('data', c => { size += c.length; if (size > MAX_BODY) { up.destroy(); if (!res.headersSent) json(res, 413, { error: 'too_large' }); req.destroy(); } });
  req.pipe(up);
}

export function startGateway() {
  const srv = http.createServer((req, res) => {
    // Mijoz manzili faqat soketdan olinadi: oldida proksi yoʻq, shuning uchun IP sarlavhalariga ishonilmaydi
    const ip = String(req.socket.remoteAddress || '').slice(0, 64);
    security(res, req);
    const url = req.url || '/';
    if (url.startsWith('/auth/v1/')) {
      if (/^\/auth\/v1\/admin(\/|$|\?)/.test(url)) return json(res, 403, { error: 'forbidden' });
      if (!allowed(ip, 'auth')) return json(res, 429, { error: 'too_many_requests' }, { 'Retry-After': '30' });
      return proxy(req, res, PORT.auth, url.slice('/auth/v1'.length), ip);
    }
    if (url.startsWith('/rest/v1/')) {
      if (!allowed(ip, 'rest')) return json(res, 429, { error: 'too_many_requests' }, { 'Retry-After': '10' });
      return proxy(req, res, PORT.rest, url.slice('/rest/v1'.length), ip);
    }
    if (url.startsWith('/functions/v1/')) {
      if (!allowed(ip, 'fn')) return json(res, 429, { error: 'too_many_requests' }, { 'Retry-After': '30' });
      return proxy(req, res, PORT.fn, url.slice('/functions/v1'.length), ip);
    }
    if (!allowed(ip, 'static')) return json(res, 429, { error: 'too_many_requests' });
    serveStatic(req, res);
  });
  srv.requestTimeout = 120000;
  srv.headersTimeout = 20000;
  return new Promise((ok, fail) => { srv.once('error', fail); srv.listen(PORT.gateway, '127.0.0.1', () => ok(srv)); });
}
