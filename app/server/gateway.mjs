// Shlyuz: sayt va API uchun yagona kirish nuqtasi (faqat 127.0.0.1, standart port 54380).
//   /              → dist-local/ (sayt)
//   /auth/v1/*     → Supabase Auth (GoTrue)      /auth/v1/admin/* yopiq
//   /rest/v1/*     → PostgREST                    (RLS bazada)
//   /functions/v1/<nom> → Deno funksiyalari (ai, tts)
// Har bir IP uchun soʻrovlar cheklanadi, xavfsizlik sarlavhalari qoʻshiladi.
//   /storage/v1/*  → «learn» savati (Supabase Storage ning kichik oʻrnini bosuvchisi, fayllar MQ_HOME/storage da)
import http from 'node:http';
import { createReadStream, statSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, normalize, extname, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { PORT, SITE, HOME } from './lib.mjs';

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
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=(), payment=()');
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

/* ---------- «learn» savati: yuklash, ochiq oʻqish, oʻchirish ---------- */
// Yoʻl: <mavzu uuid>/<uuid>.<kengaytma>. Turi kengaytmadan aniqlanadi (SVG va HTML qabul qilinmaydi).
const STORE = join(HOME, 'storage', 'learn');
const LEARN_TYPES = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf',
  mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', weba: 'audio/webm', mp4: 'video/mp4', webm: 'video/webm'
};
const LEARN_MAX = 20 * 1024 * 1024;
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const OBJ = new RegExp(`^(${UUID})/(${UUID})\\.([a-z0-9]{2,5})$`);
const parseObj = p => { const m = OBJ.exec(p); return m && LEARN_TYPES[m[3]] ? { topic: m[1], file: `${m[2]}.${m[3]}`, type: LEARN_TYPES[m[3]] } : null; };

// Huquq bazada tekshiriladi: foydalanuvchining oʻz JWT si bilan learn_can_edit(mavzu)
function canEdit(req, topic) {
  return new Promise(ok => {
    const body = JSON.stringify({ topic });
    const r = http.request({ host: '127.0.0.1', port: PORT.rest, method: 'POST', path: '/rpc/learn_can_edit', headers: {
      'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
      ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}), ...(req.headers.apikey ? { apikey: req.headers.apikey } : {})
    } }, res => { let t = ''; res.on('data', c => { t += c; }); res.on('end', () => ok(res.statusCode === 200 && t.trim() === 'true')); });
    r.on('error', () => ok(false)); r.end(body);
  });
}
function readBody(req, max) {
  return new Promise((ok, fail) => {
    const parts = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > max) { fail(Object.assign(new Error('too_large'), { status: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => ok(Buffer.concat(parts))); req.on('error', fail);
  });
}

async function storage(req, res) {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname.slice('/storage/v1/object/'.length));
  if (req.method === 'GET' || req.method === 'HEAD') {
    const o = path.startsWith('public/learn/') && parseObj(path.slice('public/learn/'.length));
    const file = o && join(STORE, o.topic, o.file);
    let st = null; try { st = file && statSync(file); } catch { /* */ }
    if (!st?.isFile()) return json(res, 404, { error: 'not_found' });
    // Range: brauzer audio/video ni boʻlaklab soʻraydi (oldinga surish)
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let a = 0, b = st.size - 1, code = 200;
    if (m && (m[1] || m[2])) {
      a = m[1] ? +m[1] : Math.max(0, st.size - +m[2]); b = m[1] && m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1; code = 206;
      if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
    }
    res.writeHead(code, { 'Content-Type': o.type, 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable',
      ...(code === 206 ? { 'Content-Range': `bytes ${a}-${b}/${st.size}` } : {}) });
    if (req.method === 'HEAD') return res.end();
    return createReadStream(file, { start: a, end: b }).pipe(res);
  }
  if (req.method === 'POST' || req.method === 'PUT') {
    const o = path.startsWith('learn/') && parseObj(path.slice('learn/'.length));
    if (!o) return json(res, 400, { error: 'bad_path', message: 'Fayl turi yoki nomi notoʻgʻri' });
    if (!await canEdit(req, o.topic)) return json(res, 403, { error: 'forbidden', message: 'new row violates row-level security policy' });
    const dir = join(STORE, o.topic), file = join(dir, o.file);
    if (existsSync(file) && req.headers['x-upsert'] !== 'true') return json(res, 409, { error: 'Duplicate', message: 'The resource already exists' });
    let buf;
    try { buf = await readBody(req, LEARN_MAX); } catch (e) { return json(res, e.status || 400, { error: 'too_large', message: 'Fayl 20 MB dan katta' }); }
    if (!buf.length) return json(res, 400, { error: 'empty' });
    mkdirSync(dir, { recursive: true }); writeFileSync(file, buf);
    return json(res, 200, { Key: `learn/${o.topic}/${o.file}`, Id: randomUUID() });
  }
  if (req.method === 'DELETE' && path === 'learn') {
    let list;
    try { list = JSON.parse(String(await readBody(req, 64 * 1024))).prefixes; } catch { return json(res, 400, { error: 'bad_json' }); }
    if (!Array.isArray(list) || list.length > 100) return json(res, 400, { error: 'bad_request' });
    const done = [];
    for (const p of list) {
      const o = parseObj(String(p)); if (!o || !await canEdit(req, o.topic)) continue;
      const file = join(STORE, o.topic, o.file);
      if (existsSync(file)) { rmSync(file, { force: true }); done.push({ name: `${o.topic}/${o.file}`, bucket_id: 'learn' }); }
    }
    return json(res, 200, done);
  }
  return json(res, 405, { error: 'method_not_allowed' });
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
    if (url.startsWith('/storage/v1/object/')) {
      if (!allowed(ip, 'rest')) return json(res, 429, { error: 'too_many_requests' }, { 'Retry-After': '10' });
      return storage(req, res).catch(() => { if (!res.headersSent) json(res, 500, { error: 'internal' }); });
    }
    if (!allowed(ip, 'static')) return json(res, 429, { error: 'too_many_requests' });
    serveStatic(req, res);
  });
  srv.requestTimeout = 120000;
  srv.headersTimeout = 20000;
  return new Promise((ok, fail) => { srv.once('error', fail); srv.listen(PORT.gateway, '127.0.0.1', () => ok(srv)); });
}
