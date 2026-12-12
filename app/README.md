# Musiqiy ertaklar olamiga sayohat — production versiya

Maktabgacha yoshdagi (5–7 yosh) bolalar uchun oʻzbek tilidagi musiqiy kvest-oʻyin. Unda pedagog paneli va ota-onalar kabineti bor.

| Sahifa | Kim uchun | Kirish |
|---|---|---|
| `index.html` | Bolalar | Guruh kodi, oʻz rasmi va (ixtiyoriy) 4 ta rasmdan iborat parol. Mehmon rejimi ham bor |
| `admin.html` | Pedagoglar va administrator | Email va parol. Pedagogni administrator tasdiqlaydi |
| `ota-ona.html` | Ota-onalar | Email va parol, soʻng pedagog bergan 8 belgili kod bilan farzandni ulash |
| `administrator.html` | Administrator | Login (yoki email) va parol. Login bilan kiriladigan hisob serverda yaratiladi: `npm run server:admin-login` |

**Texnologiyalar:** Vite (statik sayt, Vercel) va Supabase: Auth, Postgres + RLS, Edge Functions. Claude esa Edge Function orqali ishlaydi.

## Rollar va huquqlar

- **Administrator:** pedagoglarni tasdiqlaydi yoki bloklaydi, rollarni oʻzgartiradi. Bekatlar (kontent) va umumiy sozlamalarni boshqaradi, barcha guruhlarni koʻradi.
- **Pedagog:** tasdiqlangandan keyin guruh ochadi va bolalarni qoʻshadi. Rasmli parol qoʻyadi, ota-ona kodini beradi. Natijalarni koʻradi, baholaydi va Claude tahlilidan foydalanadi. Faqat **oʻz** guruhlarini koʻradi.
- **Ota-ona:** faqat ulangan farzandining natijalari, pedagog bahosi va izohini koʻradi. Farzand nomidan uyda oʻynatishi mumkin.
- **Bola:** hisob ochmaydi. Anonim sessiya bilan guruh kodi va rasmini tanlab kiradi. Natijasi faqat `submit_result` funksiyasi orqali yoziladi.

Hamma qoidalar bazada (Row Level Security) bajariladi, brauzerga ishonilmaydi. Masalan: PIN xeshi va ota-ona kodi hech kimga toʻgʻridan-toʻgʻri koʻrinmaydi. PIN 5 marta xato terilsa, bola 15 daqiqaga bloklanadi. Kodlarni taxmin qilish urinishlari cheklangan. `supabase/migrations/` va `tests/db.test.mjs` ga qarang.

## 1. Supabase loyihasini sozlash

1. [supabase.com](https://supabase.com) da yangi loyiha oching.
2. **SQL Editor** da quyidagi ikki faylni ketma-ket ishga tushiring (yoki `supabase db push`):
   - `supabase/migrations/20261208000000_init.sql`: jadvallar, RLS, funksiyalar;
   - `supabase/migrations/20261208000100_seed_stations.sql`: 5 ta namunaviy bekat.
3. **Authentication → Sign In / Providers:**
   - **Email** yoqilgan boʻlsin (tasdiqlash xati bilan);
   - **Allow anonymous sign-ins** ni yoqing (bolalar kirishi uchun shart).
4. **Authentication → URL Configuration:**
   - *Site URL*: saytingiz manzili: `https://music-game-fa36.vercel.app`;
   - *Redirect URLs*: `https://music-game-fa36.vercel.app/admin.html`, `https://music-game-fa36.vercel.app/ota-ona.html` (mahalliy ishlash uchun `http://localhost:5173/*` ham).
5. Tavsiya: **Authentication → Attack Protection** da CAPTCHA va parolni sizib chiqqanlar roʻyxatidan tekshirishni yoqing. Real foydalanuvchilar uchun oʻz SMTP serveringizni ulang (standart pochta limiti kichik).

### Birinchi administrator

`admin.html` da oddiy pedagog sifatida roʻyxatdan oʻting va emailni tasdiqlang. Soʻng **SQL Editor** da:

```sql
select public.bootstrap_admin('sizning@email.uz');
```

Bu funksiyani faqat SQL Editor (yoki `service_role`) chaqira oladi, saytdan chaqirib boʻlmaydi. Keyingi pedagoglarni panelning «Foydalanuvchilar» boʻlimida tasdiqlaysiz.

## 2. Claude (Edge Function)

Claude toʻrt joyda ishlaydi:

- ertak qahramoni bolaning javobiga izoh beradi;
- bitta bola natijalari tahlil qilinadi;
- guruh boʻyicha xulosa chiqariladi;
- bekat muharririda yangi topshiriqlar yaratiladi.

API kaliti **faqat serverda** saqlanadi:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase secrets set ANTHROPIC_API_KEY=<kalitingiz>
npx supabase secrets set ALLOWED_ORIGINS=https://music-game-fa36.vercel.app
npx supabase functions deploy ai
npx supabase functions deploy tts
```

- Model: `claude-opus-5-5`. Uni `ANTHROPIC_MODEL` secret bilan oʻzgartirish mumkin.
- **Server-side fallback** yoqilgan (`server-side-fallback-2026-07-01`). Asosiy model band boʻlsa, Anthropic soʻrovni avtomatik ravishda zaxira modelga yoʻnaltiradi.
- Kunlik limit: pedagog 200 ta, bola 40 ta soʻrov (`ai_consume` funksiyasi).
- Claude'ga bolalarning ismlari yuborilmaydi, faqat natijalar va baholar ketadi. Promptlar serverda bazadagi maʼlumotdan tuziladi (`supabase/functions/_shared/prompts.js`).
- Claude'ni oʻchirish uchun saytni `VITE_AI=off` bilan build qiling.

## 3. Ovoz (TTS)

Ovoz manbalari `VITE_VOICE_PROVIDERS` dagi tartibda tanlanadi:

| Nomi | Qachon ishlaydi |
|---|---|
| `claude` | Sahifa claude.ai ichida ochilganda (sinov bosqichi) |
| `remote` | `supabase/functions/tts` ga ovoz AI provayderi ulanganda |
| `browser` | Qurilmada oʻzbekcha ovoz oʻrnatilgan boʻlsa |

Yangi ovoz AI qoʻshish uchun `supabase/functions/tts/index.ts` dagi `PROVIDERS` ga bitta funksiya yozing. Keyin `TTS_PROVIDER` secret ni qoʻying va `VITE_VOICE_PROVIDERS=remote,claude,browser` bilan build qiling. Faylda namuna bor.

## 4. Mahalliy ishga tushirish

```bash
npm install
cp .env.example .env.local   # VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY ni yozing
npm run dev                  # http://localhost:5173
npm test                     # baza/RLS testlari (PGlite) va prompt testlari
npm run build
```

Bekatlar namunasini oʻzgartirsangiz (`supabase/functions/_shared/content.js`), seed faylini qayta yarating: `npm run seed`.

## 5. Vercel'ga joylash

1. Vercel loyihasi GitHub repo'ga ulangan: `main` ga har push'da sayt avtomatik qayta yigʻiladi. Testlarni GitHub Actions (`.github/workflows/test.yml`, repo ildizida) tekshiradi.
2. **Settings → Build and Deployment:** Framework *Vite*, Build Command `cd app && npm run build`, Output Directory `app/dist`.
3. Supabase manzili va ochiq (publishable) kalit `.env.production` faylida turadi, shuning uchun Vercel'da Environment Variables shart emas. **Settings → Environment Variables** da shu nomdagi oʻzgaruvchi (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, ixtiyoriy `VITE_AI`, `VITE_VOICE_PROVIDERS`) qoʻyilsa, u ustun turadi.
4. Oʻzgaruvchilar build paytida saytga yoziladi: ularni oʻzgartirsangiz, **Deployments → Redeploy** qiling.

> `service_role` kalitini hech qachon saytga, `.env` ga yoki Vercel'ga yozmang. `ANTHROPIC_API_KEY` Vercel'da kerak emas: u Supabase secrets'da turadi.

## 6. Oʻz kompyuterida server (Docker va Supabase bulutisiz)

Supabase'ning kerakli qismlari Windows'da administrator huquqisiz alohida dasturlar sifatida ishlaydi. Ular `D:\mq-server` papkasida turadi:

- PostgreSQL 17;
- Supabase Auth (manba koddan yigʻilgan);
- PostgREST;
- Deno (funksiyalar);
- Node shlyuzi: sayt va API bitta manzilda.

```bash
npm run server:setup     # bir marta: baza, rollar, migratsiyalar, sayt build
npm run server:start     # yoki server\start-server.bat ni ikki marta bosing
npm run server:build     # kod oʻzgargach saytni qayta yigʻish (serverni toʻxtatish shart emas)
npm run server:test      # toʻliq zanjir sinovi (vaqtinchalik hisoblar bilan)
npm run server:admin -- sizning@email.uz   # roʻyxatdan oʻtgan pedagogni administrator qilish
npm run server:admin-login -- admin <parol>   # login bilan kiriladigan administrator: yaratish yoki parolni almashtirish
npm run server:backup              # bazaning zaxira nusxasi (oxirgi 30 tasi saqlanadi)
npm run server:backup-schedule     # har kuni 18:00 da avtomatik nusxa (boshqa vaqt: -- 13:30, oʻchirish: -- off)
npm run server:restore -- --check  # oxirgi nusxani tekshirish (hech narsa oʻzgarmaydi)
npm run server:restore             # bazani oxirgi nusxadan tiklash (avval server oynasini yoping)
```

Server ishga tushgach sahifalar shu manzillarda ochiladi:

| Sahifa | Manzil |
|---|---|
| Oʻyin | `http://localhost:54380/` |
| Pedagog paneli | `http://localhost:54380/admin.html` |
| Ota-onalar | `http://localhost:54380/ota-ona.html` |
| Administrator | `http://localhost:54380/administrator.html` |

- Barcha xizmatlar, shlyuz ham, faqat `127.0.0.1` da tinglaydi. Sayt internetga chiqmaydi va faqat shu kompyuterda ochiladi.
- Mahalliy server uchun sayt `dist-local/` papkasiga yigʻiladi, `npm run build` esa `dist/` ga (Vercel uchun). Ikkalasi bir-biriga xalal bermaydi.
- Administrator sahifasining sessiyasi alohida saqlanadi, shuning uchun bitta brauzerda pedagog va administrator bir vaqtda kirib turishi mumkin. `server:admin-login` parolni bazaga toʻgʻridan-toʻgʻri yozadi va qisqa parolni ham qabul qiladi. Sayt internetga chiqarilsa, kuchli parol qoʻying.
- Zaxira nusxalar `D:\mq-server\backups` papkasida, natijalar `D:\mq-server\logs\backup.log` faylida. Agar C: va D: bitta diskda boʻlsa, disk buzilishidan faqat boshqa qurilmadagi nusxa saqlaydi: `npm run server:backup -- --copy-to E:\mq-zaxira` (fleshka yoki tashqi disk). Tiklashda joriy baza oʻchirilmaydi, `postgres_eski_<vaqt>` nomi bilan qoladi.
- Maxfiy kalitlar `D:\mq-server\secrets.json` faylida turadi, faylni faqat joriy Windows foydalanuvchisi oʻqiy oladi.
- Email tasdiqlash oʻchiq, chunki pochta serveri ulanmagan. Shu sababli «Parolni unutdim» ishlamaydi. Pedagoglarni baribir administrator tasdiqlaydi.
- Claude uchun `D:\mq-server\functions.env` faylini yarating va unga `ANTHROPIC_API_KEY=...` qatorini yozing (ixtiyoriy: `ANTHROPIC_BASE_URL`, `ANTHROPIC_MODEL`). Soʻng serverni qayta ishga tushiring.
- Loglar `D:\mq-server\logs\` papkasida. Xizmat yiqilsa, avtomatik qayta ishga tushadi.

## Tuzilma

```
index.html, admin.html, ota-ona.html   sahifalar
src/game/        oʻyin (xarita, bekatlar, ustaxona, bolalar kirishi)
src/admin/       pedagog va administrator paneli
src/parent/      ota-onalar kabineti
src/lib/         supabase, auth, ovoz, AI, audio sintez, SVG rasmlar, yordamchilar
supabase/migrations/        sxema, RLS, RPC, seed
supabase/functions/ai/      Claude Edge Function
supabase/functions/tts/     ovoz AI uchun ulanish nuqtasi
supabase/functions/_shared/ kontent va promptlar (brauzer bilan umumiy)
tests/                      node --test
```
