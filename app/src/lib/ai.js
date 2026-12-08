// Claude yordamchisi: Supabase Edge Function «ai» ni chaqiradi (kalit serverda).
import { sb } from './supabase.js';

export const aiEnabled = !!sb && import.meta.env.VITE_AI !== 'off';

export async function callAI(kind, body = {}) {
  if (!aiEnabled) throw { code: 'not_configured' };
  const { data, error } = await sb.functions.invoke('ai', { body: { kind, ...body } });
  if (error) {
    let code = 'network';
    try { const j = await error.context.json(); code = j.error || code; } catch { /* javob JSON emas */ }
    throw { code };
  }
  return data;
}

export function aiMsg(e) {
  switch (e?.code) {
    case 'daily_limit': return 'Bugungi Claude soʻrovlari limiti tugadi. Ertaga yana urinib koʻring.';
    case 'busy': return 'Claude hozir band. Birozdan soʻng qayta urinib koʻring.';
    case 'refused': return 'Claude bu soʻrovga javob bermadi. Boshqacha yozib koʻring.';
    case 'invalid_json': return 'Claude yaroqli topshiriq qaytarmadi. Mavzuni aniqroq yozib, qayta urinib koʻring.';
    case 'forbidden': return 'Bu imkoniyat sizning rolingiz uchun yopiq.';
    case 'auth_required': return 'Avval tizimga kiring.';
    case 'ai_not_configured': case 'not_configured': return 'Claude hali sozlanmagan (administrator ANTHROPIC_API_KEY ni qoʻshishi kerak).';
    default: return 'Claude bilan bogʻlanib boʻlmadi. Qayta urinib koʻring.';
  }
}
