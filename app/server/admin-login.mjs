// Login va parol bilan kiriladigan administrator hisobini yaratadi yoki parolini almashtiradi (server ishlab turgan boʻlishi kerak).
// Ishlatish: npm run server:admin-login -- <login> <parol>
// Kirish: http://localhost:54380/administrator.html. Login Auth'da <login>@mq.local manziliga aylanadi (src/lib/auth.js bilan bir xil).
// Parol bazaga bcrypt xeshi sifatida toʻgʻridan-toʻgʻri yoziladi, shuning uchun 8 belgidan qisqasi ham qabul qilinadi.
import { randomBytes } from 'node:crypto';
import { PORT, secrets, psql } from './lib.mjs';

const LOGIN_DOMAIN = 'mq.local';
const [login = '', password = ''] = process.argv.slice(2);
const id = login.trim().toLowerCase();
if (!/^[a-z0-9._-]{3,40}$/.test(id) || !password) {
  console.error('Ishlatish: npm run server:admin-login -- <login> <parol>   (login: 3–40 ta lotin harfi, raqam yoki . _ -)');
  process.exit(1);
}
const email = `${id}@${LOGIN_DOMAIN}`;
const s = secrets();
const q = v => `'${String(v).replace(/'/g, "''")}'`;

try {
  let uid = psql(s, `select id from auth.users where lower(email) = ${q(email)}`).trim();
  if (!uid) {
    // Hisobni Auth oʻzi yaratadi (profil trigger orqali paydo boʻladi); vaqtinchalik parol keyin almashtiriladi
    const r = await fetch(`http://127.0.0.1:${PORT.auth}/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.serviceKey}` },
      body: JSON.stringify({ email, password: randomBytes(24).toString('base64url'), email_confirm: true, user_metadata: { role: 'teacher', full_name: 'Administrator' } })
    });
    const u = await r.json().catch(() => ({}));
    if (!r.ok || !u.id) throw new Error(`hisob yaratilmadi: ${u.msg || u.message || r.status}`);
    uid = u.id;
  }
  psql(s, `update auth.users set encrypted_password = extensions.crypt(${q(password)}, extensions.gen_salt('bf', 10)), updated_at = now() where id = ${q(uid)};
select public.bootstrap_admin(${q(email)});`);
} catch (e) {
  console.error('Bajarilmadi:', String(e.stderr || e.message).trim());
  console.error('Server ishlab turganini tekshiring: npm run server:start');
  process.exit(1);
}
console.log(`Tayyor: administrator «${id}». Kirish: http://localhost:${PORT.gateway}/administrator.html`);
if (password.length < 8) console.log('Diqqat: parol qisqa. Sayt faqat shu kompyuterda ishlagani uchun yaraydi; internetga chiqarishdan oldin almashtiring.');
