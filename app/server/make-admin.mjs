// Roʻyxatdan oʻtgan foydalanuvchini administrator qiladi (server ishlab turgan boʻlishi kerak).
// Ishlatish: node server/make-admin.mjs sizning@email.uz
import { secrets, psql } from './lib.mjs';

const email = String(process.argv[2] || '').trim();
if (!/^[^\s@']+@[^\s@']+$/.test(email)) { console.error('Ishlatish: node server/make-admin.mjs sizning@email.uz'); process.exit(1); }
try {
  psql(secrets(), `select public.bootstrap_admin('${email}')`);
  console.log(`${email} endi administrator. Pedagog panelini yangilang.`);
} catch (e) {
  console.error(/user_not_found/.test(String(e.stderr)) ? 'Bunday email bilan roʻyxatdan oʻtilmagan. Avval admin.html da roʻyxatdan oʻting.' : String(e.stderr || e.message));
  process.exit(1);
}
