// Xatolar jurnali (mijoz tomoni): ushlanmagan xatolarni log_client_error() orqali yuboradi.
// Shaxsiy maʼlumot yuborilmaydi. Bir sahifada koʻpi bilan 5 ta, bir xil xato faqat bir marta.
// Begona skriptlar (brauzer kengaytmalari) va maʼnosiz xabarlar eʼtiborga olinmaydi (errfilter.js).
import { sb, NET } from './supabase.js';
import { shouldReport } from './errfilter.js';

const VER = (() => { try { return new URL(import.meta.url).pathname.split('/').pop(); } catch { return ''; } })();

export function installErrorLog(page) {
  if (!sb || typeof window === 'undefined') return;
  const sent = new Set();
  let left = 5;
  const send = (message, stack) => {
    const m = String(message || '').slice(0, 300), s = String(stack || '').slice(0, 2000);
    if (!left || sent.has(m) || NET.offline || !shouldReport(m, s, location.origin)) return;
    sent.add(m); left--;
    const where = page + (location.hash ? ':' + location.hash.slice(1).split('-')[0] : '');
    sb.rpc('log_client_error', { page: where, message: m, stack: s || null, ver: VER, ua: navigator.userAgent.slice(0, 200) }).then(() => { }, () => { });
  };
  addEventListener('error', e => send(e.message || e.error?.message, e.error?.stack || (e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : '')));
  addEventListener('unhandledrejection', e => { const r = e.reason; send(r?.message || String(r), r?.stack || ''); });
}
