// Umumiy yordamchilar: DOM, modal oynalar, sana, xato matnlari.
export const $ = s => document.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const p2 = n => String(n).padStart(2, '0');
export const fdt = t => { const d = new Date(t); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const fdShort = t => { const d = new Date(t); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const page = name => import.meta.env.BASE_URL + name; // GitHub Pages ichki yoʻli bilan

function ov() {
  let el = document.getElementById('ov');
  if (!el) { el = document.createElement('div'); el.id = 'ov'; document.body.append(el); }
  return el;
}
let askCb = null, lastFocus = null;
export function modal(html) {
  lastFocus = document.activeElement;
  ov().innerHTML = `<div class="ov" data-act="ovBg"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const f = ov().querySelector('input, select, textarea, button');
  if (f) f.focus();
}
export function close() {
  ov().innerHTML = '';
  if (askCb) { askCb(false); askCb = null; }
  if (lastFocus && lastFocus.isConnected) lastFocus.focus();
}
export const isModalOpen = () => !!ov().innerHTML;
export function ask(text, yes = 'Ha, oʻchirish') {
  return new Promise(r => {
    modal(`<p style="font-weight:800;font-size:18px">${esc(text)}</p><div class="row"><button class="btn pom" data-act="askY">${esc(yes)}</button><button class="btn ghost" data-act="askN">Bekor qilish</button></div>`);
    askCb = r;
  });
}
export function toast(t) { modal(`<p>${esc(t)}</p><button class="btn" data-act="close">Yaxshi</button>`); }

// Modal tugmalari har bir sahifada bir xil ishlaydi
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'close') close();
  else if (a === 'ovBg' && e.target === b) close();
  else if (a === 'askY' || a === 'askN') { const cb = askCb; askCb = null; close(); cb && cb(a === 'askY'); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isModalOpen()) close(); });

// Supabase va RPC xatolarini foydalanuvchiga tushunarli matnga aylantirish
const MSG = {
  'Invalid login credentials': 'Email yoki parol notoʻgʻri.',
  'Email not confirmed': 'Email hali tasdiqlanmagan. Pochtangizdagi havolani bosing.',
  'User already registered': 'Bu email bilan allaqachon roʻyxatdan oʻtilgan. «Kirish» boʻlimidan foydalaning.',
  'Anonymous sign-ins are disabled': 'Bolalar kirishi hali yoqilmagan (administrator Supabase’da anonim kirishni yoqishi kerak).',
  forbidden: 'Bu amal uchun huquqingiz yoʻq.',
  bad_pin: 'PIN 4 ta rasmdan iborat boʻlishi kerak.',
  too_many_attempts: 'Juda koʻp notoʻgʻri urinish. Bir soatdan soʻng qayta urinib koʻring.',
  no_child_session: 'Sessiya muddati tugagan. Qaytadan kiring.',
  cannot_demote_self: 'Oʻzingizni administratorlikdan chiqara olmaysiz.'
};
export function errText(e) {
  const m = String(e?.message || e?.error_description || e?.code || e || '');
  for (const [k, v] of Object.entries(MSG)) if (m.includes(k)) return v;
  if (/only request this after|over_email_send_rate_limit/i.test(m)) return 'Xat yaqinda yuborilgan. Bir daqiqadan soʻng qayta urinib koʻring.';
  if (/rate limit|too many/i.test(m)) return 'Juda koʻp urinish. Birozdan soʻng qayta urinib koʻring.';
  if (/password/i.test(m) && /least|short|weak/i.test(m)) return 'Parol juda oddiy yoki qisqa (kamida 8 belgi).';
  if (/fetch|network|Failed to fetch/i.test(m)) return 'Internet aloqasini tekshiring.';
  return 'Xatolik yuz berdi. Qayta urinib koʻring.';
}

// CSV ni yuklab olish (Excel oʻzbekcha harflarni toʻgʻri koʻrishi uchun BOM bilan)
export function downloadCsv(name, rows) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const txt = '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
