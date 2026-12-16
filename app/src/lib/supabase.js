// Supabase mijozi. Kalitlar .env dan (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) olinadi.
// Anon/publishable kalit ochiq boʻlishi mumkin: maʼlumotlar RLS qoidalari bilan himoyalangan.
import { createClient } from '@supabase/supabase-js';

// 'same-origin': API sayt bilan bir manzilda (oʻz kompyuterdagi server, server/gateway.mjs)
const RAW_URL = import.meta.env.VITE_SUPABASE_URL || '';
export const SUPABASE_URL = RAW_URL === 'same-origin' ? location.origin : RAW_URL;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
// URL notoʻgʻri boʻlsa (masalan, Vercel'da URL oʻrniga kalit yozilgan) createClient yiqiladi va sahifa
// "Yuklanmoqda…"da qotib qoladi — shuning uchun "sozlanmagan" xabarini koʻrsatamiz.
export const configured = /^https?:\/\/[^/]+/.test(SUPABASE_URL) && Boolean(SUPABASE_KEY);

// Sekin internetda soʻrov cheksiz osilib qolmasin: 25 soniyadan soʻng xato (oʻyin natijasi navbatga tushadi).
// AI (Edge Function) javobi uzoqroq boʻlishi mumkin — unga 2 daqiqa.
const timedFetch = (url, opts = {}) => {
  if (opts.signal || typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') return fetch(url, opts);
  const u = typeof url === 'string' ? url : url?.url || String(url);
  // fayl yuklash (Oʻrganish boʻlimi, 20 MB gacha) — 5 daqiqa
  return fetch(url, { ...opts, signal: AbortSignal.timeout(u.includes('/storage/v1/') ? 300000 : u.includes('/functions/v1/') ? 120000 : 25000) });
};

// Emaildagi havola ishlamasa (eskirgan, ishlatilgan) Supabase sahifaga #error_code=... bilan qaytaradi.
// Mijoz manzilni oʻqib ulgurmasidan oldin olib qolamiz — kirish oynasi buni tushunarli xabar qilib koʻrsatadi.
export const AUTH_LINK_ERROR = (() => {
  const h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
  return h.get('error_code') || q.get('error_code') || h.get('error') || q.get('error') || '';
})();

export const sb = configured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      global: { fetch: timedFetch },
      // administrator.html sessiyasini alohida saqlaydi (<html data-auth-key>); pedagog va ota-ona sahifalari umumiy
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: document.documentElement.dataset.authKey || 'mq-auth' }
    })
  : null;

// Bazadagi natija qatorini ilova ichidagi koʻrinishga oʻtkazish
export const mapResult = r => ({
  student: r.student_id, station: r.station_id, score: r.score, best: r.best, tries: r.tries,
  ts: r.ts || [], hist: r.hist || [], at: Date.parse(r.updated_at) || Date.now()
});

export async function getProfile(uid) {
  const { data, error } = await sb.from('profiles').select('id, role, status, full_name, organization').eq('id', uid).maybeSingle();
  if (error) throw error;
  return data;
}

// Internet holati. offline boʻlsa oʻyin serverga soʻrov yubormaydi (sessiya yangilanishi uzoq kutib qoladi),
// keshdan ishlaydi va natijalarni darhol navbatga yozadi.
export const NET = { offline: false };
export async function reachable(ms = 4000) {
  if (!configured) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
    // ochiq kalit manzilda: bulut 401 qaytarmaydi (konsolda xato chiqmaydi) va qoʻshimcha CORS soʻrovi ketmaydi
    await fetch(SUPABASE_URL + '/auth/v1/health?apikey=' + encodeURIComponent(SUPABASE_KEY), { cache: 'no-store', signal });
    return true; // har qanday HTTP javob — server bor
  } catch { return false; }
}

// Oxirgi yuklangan maʼlumot qurilmada saqlanadi: internet boʻlmasa oʻyin shundan foydalanadi
export const cacheGet = key => { try { return JSON.parse(localStorage.getItem('mq-cache:' + key) || 'null'); } catch { return null; } };
export const cacheSet = (key, v) => { try { localStorage.setItem('mq-cache:' + key, JSON.stringify(v)); } catch { /* xotira toʻla */ } };

export async function loadStations({ all = false } = {}) {
  let q = sb.from('stations').select('*').order('ord');
  if (!all) q = q.eq('active', true);
  const { data, error } = await q;
  const key = all ? 'stations-all' : 'stations';
  if (error) { const c = cacheGet(key); if (c) return c; throw error; }
  cacheSet(key, data || []);
  return data || [];
}

export async function loadSettings() {
  const { data, error } = await sb.from('settings').select('lock, welcome, extra_maps').eq('id', 1).maybeSingle();
  if (error) return cacheGet('settings') || {};
  cacheSet('settings', data || {});
  return data || {};
}
