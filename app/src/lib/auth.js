// Kirish, roʻyxatdan oʻtish, parolni tiklash oynasi (pedagog, ota-ona va administrator sahifalari uchun umumiy).
import { sb } from './supabase.js';
import { esc, errText, page } from './util.js';
import { LOGO } from './art.js';

// Emailsiz login (administrator sahifasida, masalan «admin») Auth'da shu domendagi ichki manzilga aylanadi.
// server/admin-login.mjs hisobni xuddi shu domen bilan yaratadi.
const LOGIN_DOMAIN = 'mq.local';
const loginEmail = v => { const id = String(v || '').trim().toLowerCase(); return id.includes('@') ? id : `${id}@${LOGIN_DOMAIN}`; };

const ROLE = {
  admin: {
    title: 'Administrator', lead: 'Pedagoglarni tasdiqlash, bekatlar (kontent), umumiy sozlamalar va barcha guruhlar natijalari.',
    other: ['admin.html', 'Pedagog paneli'], login: true
  },
  teacher: {
    title: 'Pedagog paneli', lead: 'Musiqa rahbarlari va tarbiyachilar uchun: guruhlar, bolalar natijalari, baholash jurnali.',
    note: 'Roʻyxatdan oʻtgach, hisobingizni administrator tasdiqlaydi. Shundan soʻng guruh ochib, bolalarni qoʻsha olasiz.',
    other: ['ota-ona.html', 'Ota-onalar kabineti']
  },
  parent: {
    title: 'Ota-onalar kabineti', lead: 'Farzandingizning musiqiy sayohatdagi yutuqlari va pedagog tavsiyalari.',
    note: 'Roʻyxatdan oʻtgach, pedagog bergan 8 belgili kod orqali farzandingizni ulaysiz.',
    other: ['admin.html', 'Pedagoglar uchun kirish']
  }
};

export function mountAuth(el, { role, mode = 'login', onSignedIn }) {
  const R = ROLE[role];
  let msg = '', busy = false, sentTo = '';
  const here = location.origin + location.pathname;

  function form() {
    const err = msg ? `<p class="note" role="alert">${esc(msg)}</p>` : '';
    const dis = busy ? 'disabled' : '';
    if (mode === 'sent') return `<h2>Pochtangizni tekshiring</h2><p><b>${esc(sentTo)}</b> manziliga havola yubordik. Havolani bosgach, shu sahifaga qaytasiz.</p><p class="mut small">Xat kelmasa, «Spam» papkasini ham koʻring.</p><button class="btn ghost" data-a="login">Kirish oynasiga qaytish</button>`;
    if (mode === 'register') return `<h2>Roʻyxatdan oʻtish</h2>${err}<form data-f="register" class="aform">
      <label class="f">Ism va familiya<input type="text" name="full_name" required minlength="2" maxlength="120" autocomplete="name"></label>
      ${role === 'teacher' ? '<label class="f">Taʼlim muassasasi<input type="text" name="organization" maxlength="160" placeholder="masalan: 12-son DMTT" autocomplete="organization"></label>' : ''}
      <label class="f">Email<input type="email" name="email" required autocomplete="email"></label>
      <label class="f">Parol (kamida 8 belgi)<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>
      <label class="ck" style="white-space:normal"><input type="checkbox" name="consent" required> Shaxsiy maʼlumotlarim va ${role === 'parent' ? 'farzandim' : 'guruhdagi bolalar'} natijalari taʼlim maqsadida qayta ishlanishiga roziman</label>
      <p class="mut small">${esc(R.note)}</p>
      <button class="btn tq" ${dis}>${busy ? 'Yuborilmoqda…' : 'Roʻyxatdan oʻtish'}</button></form>
      <p class="small">Hisobingiz bormi? <button class="link" data-a="login">Kirish</button></p>`;
    if (mode === 'forgot') return `<h2>Parolni tiklash</h2>${err}<form data-f="forgot" class="aform">
      <label class="f">Email<input type="email" name="email" required autocomplete="email"></label>
      <button class="btn tq" ${dis}>Havola yuborish</button></form><p class="small"><button class="link" data-a="login">← Kirish</button></p>`;
    if (mode === 'recovery') return `<h2>Yangi parol</h2>${err}<form data-f="recovery" class="aform">
      <label class="f">Yangi parol (kamida 8 belgi)<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>
      <button class="btn tq" ${dis}>Saqlash</button></form>`;
    if (R.login) return `<h2>Kirish</h2>${err}<form data-f="login" class="aform">
      <label class="f">Login<input type="text" name="login" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
      <label class="f">Parol<input type="password" name="password" required autocomplete="current-password"></label>
      <button class="btn tq" ${dis}>${busy ? 'Kirilmoqda…' : 'Kirish'}</button></form>`;
    return `<h2>Kirish</h2>${err}<form data-f="login" class="aform">
      <label class="f">Email<input type="email" name="email" required autocomplete="email"></label>
      <label class="f">Parol<input type="password" name="password" required autocomplete="current-password"></label>
      <button class="btn tq" ${dis}>${busy ? 'Kirilmoqda…' : 'Kirish'}</button></form>
      <p class="small"><button class="link" data-a="forgot">Parolni unutdingizmi?</button></p>
      <p class="small">Hisobingiz yoʻqmi? <button class="link" data-a="register">Roʻyxatdan oʻtish</button></p>`;
  }

  function render() {
    el.innerHTML = `<div class="auth"><div class="auth-side"><a class="logo" href="${page('')}">${LOGO}<span>Musiqiy ertaklar<br>olamiga sayohat</span></a><h1>${esc(R.title)}</h1><p>${esc(R.lead)}</p><a class="chip" href="${page(R.other[0])}">${esc(R.other[1])} →</a></div>
      <div class="auth-card card">${form()}</div></div>`;
    const f = el.querySelector('input');
    if (f && !busy) f.focus();
  }

  async function submit(kind, fd) {
    busy = true; msg = ''; render();
    try {
      if (kind === 'login') {
        const email = R.login ? loginEmail(fd.get('login')) : fd.get('email').trim();
        const { data, error } = await sb.auth.signInWithPassword({ email, password: fd.get('password') });
        if (error) throw error;
        busy = false; return onSignedIn(data.session);
      }
      if (kind === 'register') {
        const email = fd.get('email').trim();
        const { data, error } = await sb.auth.signUp({
          email, password: fd.get('password'),
          options: {
            emailRedirectTo: here,
            data: { role, full_name: fd.get('full_name').trim(), organization: (fd.get('organization') || '').trim() }
          }
        });
        if (error) throw error;
        busy = false;
        if (data.session) return onSignedIn(data.session);
        sentTo = email; mode = 'sent'; return render();
      }
      if (kind === 'forgot') {
        const email = fd.get('email').trim();
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here });
        if (error) throw error;
        busy = false; sentTo = email; mode = 'sent'; return render();
      }
      if (kind === 'recovery') {
        const { data, error } = await sb.auth.updateUser({ password: fd.get('password') });
        if (error) throw error;
        busy = false; const { data: s } = await sb.auth.getSession(); return onSignedIn(s.session || data);
      }
    } catch (e) {
      busy = false; msg = errText(e); if (R.login) msg = msg.replace(/^Email/, 'Login'); render();
    }
  }

  el.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { e.preventDefault(); mode = b.dataset.a; msg = ''; render(); } };
  el.onsubmit = e => { const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault(); if (!busy) submit(f.dataset.f, new FormData(f)); };
  render();
}

// Kirgan foydalanuvchining holatiga qarab koʻrsatiladigan ekranlar
export function statusScreen(el, profile, onSignOut) {
  const map = {
    pending: ['Hisobingiz tekshirilmoqda', 'Administrator hisobingizni tasdiqlagach, panel ochiladi. Odatda bu bir ish kunida bajariladi. Tasdiqlangach, sahifani yangilang.'],
    blocked: ['Hisob vaqtincha yopilgan', 'Hisobingiz administrator tomonidan bloklangan. Savollar boʻlsa, taʼlim muassasangiz administratoriga murojaat qiling.']
  };
  const [h, p] = map[profile.status] || ['Kirish mumkin emas', ''];
  el.innerHTML = `<div class="auth"><div class="auth-card card" style="grid-column:1/-1;max-width:560px;margin:auto"><h2>${esc(h)}</h2><p>${esc(p)}</p><p class="mut small">${esc(profile.full_name)}</p><div class="row"><button class="btn tq" data-a="reload">Yangilash</button><button class="btn ghost" data-a="out">Chiqish</button></div></div></div>`;
  el.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'reload') location.reload(); else onSignOut(); };
}
