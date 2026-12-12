// AI agentlar: Supabase Edge Function «ai» ni chaqiradi (kalit serverda; provayder secrets orqali tanlanadi).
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
    case 'daily_limit': return 'Bugungi AI soʻrovlari limiti tugadi. Ertaga yana urinib koʻring.';
    case 'busy': return 'AI hozir band. Birozdan soʻng qayta urinib koʻring.';
    case 'refused': return 'AI bu soʻrovga javob bermadi. Boshqacha yozib koʻring.';
    case 'invalid_json': return 'AI yaroqli javob qaytarmadi. Mavzuni aniqroq yozib, qayta urinib koʻring.';
    case 'forbidden': return 'Bu imkoniyat sizning rolingiz uchun yopiq.';
    case 'auth_required': return 'Avval tizimga kiring.';
    case 'empty': return 'Xabar boʻsh. Biror narsa deb yozing yoki gapiring.';
    case 'ai_not_configured': case 'not_configured': return 'AI hali sozlanmagan (administrator AI kalitini qoʻshishi kerak).';
    default: return 'AI bilan bogʻlanib boʻlmadi. Qayta urinib koʻring.';
  }
}
