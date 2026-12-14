# Musiqiy ertaklar olamiga sayohat — production versiya

Maktabgacha yoshdagi (5–7 yosh) bolalar uchun oʻzbek tilidagi musiqiy kvest-oʻyin. Unda pedagog paneli va ota-onalar kabineti bor.

| Sahifa | Kim uchun | Kirish |
|---|---|---|
| `index.html` | Bolalar | Guruh kodi, oʻz rasmi va (ixtiyoriy) 4 ta rasmdan iborat parol. Mehmon rejimi ham bor |
| `admin.html` | Pedagoglar va administrator | Email va parol. Pedagogni administrator tasdiqlaydi |
| `ota-ona.html` | Ota-onalar | Email va parol, soʻng pedagog bergan 8 belgili kod bilan farzandni ulash |
| `administrator.html` | Administrator | Login (yoki email) va parol. Login bilan kiriladigan hisob serverda yaratiladi: `npm run server:admin-login` |

**Texnologiyalar:** Vite (statik sayt, Vercel) va Supabase: Auth, Postgres + RLS, Edge Functions. AI agentlar Edge Function orqali ishlaydi (Claude yoki boshqa provayder, 2-boʻlimga qarang).

## Rollar va huquqlar

- **Administrator:** pedagoglarni tasdiqlaydi yoki bloklaydi, rollarni oʻzgartiradi. Bekatlar (kontent) va umumiy sozlamalarni boshqaradi, barcha guruhlarni koʻradi.
- **Pedagog:** tasdiqlangandan keyin guruh ochadi va bolalarni qoʻshadi. Rasmli parol qoʻyadi, ota-ona kodini beradi. Natijalarni koʻradi, baholaydi va AI tahlilidan foydalanadi. Faqat **oʻz** guruhlarini koʻradi.
- **Ota-ona:** faqat ulangan farzandining natijalari, pedagog bahosi va izohini koʻradi. Farzand nomidan uyda oʻynatishi mumkin.
- **Bola:** hisob ochmaydi. Anonim sessiya bilan guruh kodi va rasmini tanlab kiradi. Natijasi faqat `submit_result` funksiyasi orqali yoziladi.

Hamma qoidalar bazada (Row Level Security) bajariladi, brauzerga ishonilmaydi. Masalan: PIN xeshi va ota-ona kodi hech kimga toʻgʻridan-toʻgʻri koʻrinmaydi. PIN 5 marta xato terilsa, bola 15 daqiqaga bloklanadi. Kodlarni taxmin qilish urinishlari cheklangan. `supabase/migrations/` va `tests/db.test.mjs` ga qarang.

## 1. Supabase loyihasini sozlash

1. [supabase.com](https://supabase.com) da yangi loyiha oching.
2. Migratsiyalarni qoʻllang: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push --remote` (yoki **SQL Editor** da ketma-ket):
   - `supabase/migrations/20261208000000_init.sql`: jadvallar, RLS, funksiyalar;
   - `supabase/migrations/20261208000100_seed_stations.sql`: 6 ta namunaviy bekat;
   - `supabase/migrations/20261213000000_agents.sql`: AI agentlar uchun urinishlar jurnali (`activity`), suhbat jurnali (`chat_log`) va «Xotira bogʻi» bekati;
   - `supabase/migrations/20261214000000_research.sql`: tadqiqot — tajriba/nazorat guruhlari va bosqichli diagnostika (`assessments`).
3. Auth sozlamalari `deploy/supabase/config.toml` da (anonim kirish, sayt manzillari, parol uzunligi, anonim kirish limiti, email tasdiqlash). Qoʻllash:
   ```bash
   npx supabase link --project-ref <ref> --workdir deploy
   npx supabase config diff --workdir deploy   # avval koʻrib chiqing
   npx supabase config push --workdir deploy
   ```
   `supabase/config.toml` esa faqat mahalliy ishga tushirish uchun (localhost) — uni bulutga yubormang.
4. Tavsiya: **Authentication → Attack Protection** da CAPTCHA'ni yoqing.

### Email (SMTP)

Roʻyxatdan oʻtishda **email tasdiqlash yoqilgan** (`deploy/supabase/config.toml`: `enable_confirmations = true`, `email_sent = 60` xat/soat). Pedagog yoki ota-ona emaildagi havolani bosgach kira oladi; pedagogni bundan tashqari administrator ham tasdiqlaydi. Kirish oynasida:
- tasdiqlanmagan email bilan kirishga urinilsa — «Xatni qayta yuborish» tugmasi chiqadi (Supabase bitta emailga daqiqasiga bir martadan koʻp yubormaydi);
- havola eskirgan yoki ishlatilgan boʻlsa — tushunarli xabar chiqadi va yangi xat soʻrash mumkin;
- band email bilan qayta roʻyxatdan oʻtilsa — «allaqachon roʻyxatdan oʻtilgan» deyiladi.

Oʻchirish kerak boʻlsa (masalan, xatlar kelmay qolsa): `enable_confirmations = false` qilib, `config push --workdir deploy`. Supabase'ning oʻz bepul pochtasi soatiga 2 ta xat yuboradi — tasdiqlash faqat oʻz SMTP (pastda) bilan ishlaydi.

Oʻz SMTP xizmatingizni ulash (masalan, **Brevo** — bepul tarifda kuniga 300 xat, domen shart emas, oddiy Gmail manzilni yuboruvchi sifatida tasdiqlash mumkin):

1. Brevo'da roʻyxatdan oʻting → **Senders** da yuboruvchi emailni tasdiqlang → **SMTP & API → SMTP** boʻlimidan *Login* va yangi SMTP kalitni oling.
2. `deploy/supabase/.env` faylini toʻldiring (namuna: `.env.example`; fayl gitga kirmaydi): `SMTP_USER`, `SMTP_PASS`, `SMTP_SENDER`.
3. `npx supabase config diff --workdir deploy`, soʻng `npx supabase config push --workdir deploy`. SMTP va oʻzbekcha xat shablonlari (`deploy/supabase/templates/`) bulutga yoziladi; bepul tarifda shablon faqat oʻz SMTP bilan oʻzgaradi.
   - Brevo → **Security → Authorized IPs** da **SMTP keys** uchun bloklashni oʻchiring (*Deactivate for SMTP keys*): Supabase xatlarni oʻzgaruvchan IP manzillardan yuboradi, bloklash yoqilsa «Error sending recovery email» chiqadi.
   - Brevo SMTP kaliti **90 kun ishlatilmasa** oʻchadi: shunda yangi kalit yaratib, `.env` ga yozing va `config push` qiling.
4. «Parolni unutdingizmi?» orqali sinov xati yuborib tekshiring.

### Birinchi administrator

`admin.html` da oddiy pedagog sifatida roʻyxatdan oʻting. Soʻng **SQL Editor** da (yoki `npx supabase db query --remote "select public.bootstrap_admin('...')"`):

```sql
select public.bootstrap_admin('sizning@email.uz');
```

Bu funksiyani faqat SQL Editor (yoki `service_role`) chaqira oladi, saytdan chaqirib boʻlmaydi. Keyingi pedagoglarni panelning «Foydalanuvchilar» boʻlimida tasdiqlaysiz.

## 2. AI agentlar (Edge Function `ai`)

Uchta agent bor:

| Agent | Kim uchun | Nima qiladi |
|---|---|---|
| **Suhbatdosh** (qahramon) | Bola | Oʻyindagi 💬 tugmasi. Bola mikrofon bilan gapiradi (`uz-UZ`, Chrome/Edge) yoki tayyor tugmalardan tanlaydi. Qahramon qisqa javob beradi va uni ovoz chiqarib oʻqiydi. Bolalar uchun xavfsizlik qoidalari promptda; manzil, telefon va havolalar matndan olib tashlanadi. Suhbatlar `chat_log` ga yoziladi (60 kun saqlanadi) va pedagog «Murabbiy» boʻlimida koʻradi |
| **Kontent agenti** | Administrator | Bekat muharririda «✨ AI bilan topshiriq» va «✨ AI bilan bekat yaratish». 6 xil oʻyin turi: savol-javob, saralash, ritm, xotira oʻyini (juftini top), tovushlar ketma-ketligi, toʻgʻri/notoʻgʻri. Yaratilgan bekat qoralama (oʻchiq) holda saqlanadi, pedagog tekshirib yoqadi |
| **Murabbiy** | Bola, pedagog, ota-ona | Har topshiriq natijasi va vaqti `activity` ga yoziladi. Bolaga: kunlik maqsad, ketma-ket kunlar, nishonlar va «keyingi qadam». Pedagogga: «Murabbiy» boʻlimi (M1–M5 koʻnikmalar, haftalik dinamika, ogohlantirishlar, tavsiya etilgan daraja, CSV). Ota-onaga: haftalik xulosa va uy mashqlari. Statistika AI'siz ham ishlaydi; AI faqat matnli hisobot yozadi |

### Universal ulagich: qaysi AI ishlatiladi

API kaliti **faqat serverda** (Supabase secrets) saqlanadi. Provayder secret'lar bilan tanlanadi, kod oʻzgarmaydi:

| Provayder | Secret'lar |
|---|---|
| Claude (standart) | `ANTHROPIC_API_KEY`, ixtiyoriy `AI_MODEL` (standart `claude-opus-5-5`) |
| Google Gemini (bepul tarif bor) | `AI_PROVIDER=gemini`, `AI_API_KEY`, `AI_MODEL` |
| Groq (bepul tarif bor) | `AI_PROVIDER=groq`, `AI_API_KEY`, `AI_MODEL` |
| OpenRouter | `AI_PROVIDER=openrouter`, `AI_API_KEY`, `AI_MODEL` |
| OpenAI | `AI_PROVIDER=openai`, `AI_API_KEY`, `AI_MODEL` |
| Ollama (oʻz kompyuterida, faqat mahalliy server) | `AI_PROVIDER=ollama`, `AI_MODEL`, ixtiyoriy `AI_BASE_URL` |
| Boshqa OpenAI-mos xizmat | `AI_PROVIDER=openai`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` |

Model nomlari tez-tez yangilanadi, joriy nomni provayder saytidan oling. Bepul tariflarning limiti kichik va maʼlumotlardan foydalanish shartlari boshqacha boʻlishi mumkin: ulashdan oldin provayder shartlarini oʻqing.

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase secrets set ANTHROPIC_API_KEY=<kalitingiz>          # yoki: AI_PROVIDER=gemini AI_API_KEY=... AI_MODEL=...
npx supabase secrets set ALLOWED_ORIGINS=https://music-game-fa36.vercel.app
npx supabase functions deploy ai
npx supabase functions deploy tts
```

**Kalitni chatga yoki terminalga yozmasdan ulash (tavsiya):**
1. `deploy/supabase/ai.env.example` dan `deploy/supabase/ai.env` nusxasini oling (gitignore'da), `AI_API_KEY=` ga kalitni qoʻying, `AI_MODEL` ni boʻsh qoldiring.
2. `npm run ai:check` — kalitni tekshiradi (ekranga chiqarmaydi), mos modelni tanlab faylga yozadi, oʻzbekcha suhbat va topshiriq yaratishni sinaydi.
3. `npm run ai:connect` — secrets'ni Supabase'ga yozadi va `ai` funksiyasini qayta joylaydi.

- Claude uchun **server-side fallback** yoqilgan (`server-side-fallback-2026-07-01`): soʻrov rad etilsa, Anthropic uni avtomatik ravishda zaxira modelga yoʻnaltiradi.
- Kunlik limit: pedagog 200 ta, bola 40 ta, ota-ona 20 ta soʻrov (`ai_consume` funksiyasi).
- AI'ga bolalarning ismlari yuborilmaydi, faqat natijalar va baholar ketadi. Promptlar serverda bazadagi maʼlumotdan tuziladi (`supabase/functions/_shared/prompts.js`).
- Kalit qoʻyilmasa, sayt ishlayveradi: AI tugmalari «AI ulanmagan» deydi, murabbiy statistikasi va nishonlar baribir ishlaydi.
- AI'ni butunlay oʻchirish uchun saytni `VITE_AI=off` bilan build qiling.

### Tadqiqot (pilot sinov)

Guruhni tayyorlash («Guruhlar va bolalar»): **«Roʻyxat bilan qoʻshish»** butun guruhni bir yoʻla kiritadi (har qatorda bitta ism; raqamlar oʻzi olib tashlanadi, guruhda bor ism qayta qoʻshilmaydi). Har bir bolaga alohida rasm beriladi (26 ta rasm). **«Chop etish varagʻi»** har bir bola uchun kesiladigan kartochka chiqaradi: rasmi, guruh kodi, uyda oʻynash yoʻli va ota-ona kodi.

Pedagog panelidagi **«Tadqiqot»** boʻlimi:

0. **Pilot rejasi** (administrator kiritadi, pedagoglar koʻradi; `settings.pilot`, migratsiya `20261215000000_pilot.sql`): pilot boshlanishi/tugashi, aniqlovchi/oraliq/nazorat diagnostikasi kunlari va tajriba guruhidagi bola haftasiga kamida necha kun oʻynashi kerakligi. Karta joriy haftani, keyingi diagnostikagacha qolgan kunni, muddati oʻtgan va baholanmagan bolalarni koʻrsatadi. **Tajriba sifati:** tajriba guruhida rejaga muvofiq oʻynayotganlar, soʻnggi 7 kunda oʻynamaganlar, rejadan orqada qolganlar roʻyxati; **nazorat guruhidan oʻyinga kirgan** bolalar haqida ogohlantirish (solishtirishni buzadi). Kun — bola oʻyinda kamida bitta topshiriq bajargan kun (`activity`). Hisoblar `src/lib/pilot.js`, testlari `tests/pilot.test.mjs`.
   Guruhlar jadvalidagi **«Rozilik xatlari»** har bir bola uchun ota-ona roziligi varagʻini chiqaradi (tajriba va nazorat guruhi uchun matn farq qiladi; qanday maʼlumot saqlanishi, kim koʻrishi, ixtiyoriylik, imzo joyi).
1. Guruhlarni **tajriba** (oʻyin bilan shugʻullanadi) va **nazorat** (odatdagi mashgʻulotlar) guruhlariga ajratish.
2. **Bosqichli diagnostika:** **«Tez baholash»** jadvalida butun guruh bir sahifada baholanadi (har mezon uchun 1·2·3 tugmalari, bitta «Saqlash»); izoh yozish uchun oddiy koʻrinishdagi katakchani bosing. Jadval ostida **diagnostika bayonnomasi** chop etiladi: boʻsh blank (kuzatishda qoʻlda toʻldirish uchun) yoki saqlangan baholar bilan (dissertatsiya ilovasi uchun). Har bir bolani aniqlovchi, oraliq (ixtiyoriy) va nazorat bosqichlarida M1–M5 mezonlari boʻyicha baholash (1 — boshlangʻich, 2 — oʻrta, 3 — yuqori). Oʻyindagi natija tavsiya sifatida koʻrinadi. Baholarni faqat pedagog va administrator koʻradi (`assessments` jadvali, RLS).
3. **Natijalar:** darajalar taqsimoti, mezonlar boʻyicha oʻrtacha ball va oʻsish, tajriba va nazorat guruhlarini Pirson χ² mezoni bilan solishtirish, samaradorlik koeffitsienti.
   - **Diagramma:** mezonlar boʻyicha oʻrtacha ball (aniqlovchi va nazorat bosqichlari), har guruh alohida panelda; oq fonli **PNG rasm** qilib yuklab olinadi (dissertatsiya yoki taqdimot uchun).
   - **Noparametrik mezonlar** (ballar tartibli shkalada): guruh ichidagi oʻzgarish — **Vilkokson T-mezoni** (umumiy va har bir mezon boʻyicha); tajriba va nazorat guruhlari farqi — **Mann–Uitni U-mezoni** (aniqlovchi bosqich, nazorat bosqichi va oʻsish boʻyicha). Kichik tanlanmada p aniq usulda hisoblanadi (teng ranglar hisobga olinadi), kattasida normal yaqinlashuv bilan. Samara kattaligi: r = |Z| / √N.
   - **Oʻyin va natija bogʻliqligi (Spirmen ρ, tajriba guruhida):** oʻyindagi faollik (faol kunlar, oʻtilgan bekatlar, oʻyin vaqti, oʻrtacha natija) ↔ oʻsish; oʻyindagi mezon natijasi ↔ pedagogning nazorat bosqichidagi bahosi (oʻyinning diagnostik muvofiqligi).
   - **Natijalar matni:** hisoblangan raqamlardan tuzilgan, dissertatsiyaning natijalar boʻlimi uchun qoralama (nusxalash tugmasi bilan).
4. **Excel (.xlsx) eksport:** «Xulosa» (dissertatsiya jadvallari, jumladan 4-jadval — Vilkokson, 5-jadval — Mann–Uitni, 6–7-jadvallar — Spirmen va natijalar matni), «Bolalar» (har bir bola: diagnostika + oʻyin maʼlumotlari) va «Izoh» (metodika) varaqlari. Bolalar standart holatda anonim kod (`B-XXXXXX`) bilan beriladi.

Hisob-kitoblar `src/lib/research.js` va `src/lib/stats.js` da, diagramma `src/lib/rxchart.js` da; testlari `tests/research.test.mjs` va `tests/stats.test.mjs` da (aniq p qiymatlari barcha joylashuvlarni toʻliq sanash bilan solishtiriladi).

### Zaxira nusxa (bulut)

Supabase bepul tarifida yuklab olinadigan zaxira yoʻq. Administrator **«Sozlamalar» → «Zaxira nusxani yuklab olish»** tugmasi bilan barcha maʼlumotni (guruhlar, bolalar, natijalar, urinishlar jurnali, diagnostika, bekatlar, foydalanuvchilar roʻyxati) bitta JSON faylga oladi; pilot davomida haftasiga bir marta. PIN xeshlari va ota-ona kodlari faylga tushmaydi (ular RLS bilan yopiq; kodlarni qayta yaratish mumkin). Tiklash kerak boʻlsa, fayldagi jadvallar SQL orqali qaytariladi.

**Internet uzilsa:** bolaning natijasi qurilmada navbatga yoziladi (`src/lib/outbox.js`, `localStorage` → `mq-outbox`), bola odatdagidek davom etadi, «Oʻyinchi» tugmasida ⏳N koʻrinadi. Internet tiklanganda (yoki har daqiqada, sahifa ochilganda) navbat tartib bilan yuboriladi. Umumiy planshetda boshqa bola kirgan boʻlsa, uning natijasi oʻsha bola qayta kirganda yoki pedagog hisobidan oʻynalganda yuboriladi. Supabase soʻrovlari 25 soniyada (AI — 2 daqiqada) uziladi.

**Internet umuman yoʻq boʻlsa:** service worker (`src/sw.js`, build paytida `dist/sw.js` ga fayllar roʻyxati bilan yigʻiladi) sayt fayllari va shriftlarni keshga oladi, bekatlar, sozlamalar, bolalar roʻyxati va natijalar esa `localStorage` da (`mq-cache:*`) saqlanadi. Qurilmada sayt bir marta internet bilan ochilgan boʻlsa, keyin internetsiz ham ochiladi va oxirgi oʻyinchi bilan davom etadi; natijalar navbatga tushadi. Ishga tushishda server 3 soniya ichida javob bermasa, oʻyin darhol keshdan ishlaydi.

Diqqat: PostgREST bitta soʻrovga koʻpi bilan 1000 qator qaytaradi (`max_rows`), `.limit()` buni oshirmaydi. Katta jadvallar (`activity`, natijalar) `src/lib/paged.js` dagi `selectAll` bilan sahifalab oʻqiladi.

## 3. Ovoz (TTS)

Ovoz manbalari `VITE_VOICE_PROVIDERS` dagi tartibda tanlanadi:

| Nomi | Qachon ishlaydi |
|---|---|
| `claude` | Sahifa claude.ai ichida ochilganda (sinov bosqichi) |
| `remote` | `supabase/functions/tts` ga ovoz AI provayderi ulanganda |
| `browser` | Qurilmada oʻzbekcha ovoz oʻrnatilgan boʻlsa |
| `browser_tr` | Oʻzbekcha ovoz yoʻq, lekin turkcha ovoz bor boʻlsa (zaxira) |

Bola mikrofoni brauzerning Web Speech API'si orqali ishlaydi (Chrome, Edge, Android). Mikrofon boʻlmasa yoki ruxsat berilmasa, bola tugmalar bilan suhbatlashadi.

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

1. Vercel loyihasi GitHub repo'ga ulangan: `main` ga har push'da sayt avtomatik qayta yigʻiladi. Testlarni GitHub Actions (`.github/workflows/test.yml`, repo ildizida) tekshiradi. `keepalive.yml` har 2 kunda Supabase bazasiga kichik soʻrov yuboradi (bepul tarifda loyiha 7 kun ishlatilmasa pauzaga tushadi) va saytni tekshiradi; xato boʻlsa, GitHub repo egasiga xat yuboradi.
2. **Settings → Build and Deployment:** Framework *Vite*, Build Command `cd app && npm run build`, Output Directory `app/dist`.
3. Supabase manzili va ochiq (publishable) kalit `.env.production` faylida turadi, shuning uchun Vercel'da Environment Variables shart emas. **Settings → Environment Variables** da shu nomdagi oʻzgaruvchi (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, ixtiyoriy `VITE_AI`, `VITE_VOICE_PROVIDERS`) qoʻyilsa, u ustun turadi.
4. Oʻzgaruvchilar build paytida saytga yoziladi: ularni oʻzgartirsangiz, **Deployments → Redeploy** qiling.

> `service_role` kalitini hech qachon saytga, `.env` ga yoki Vercel'ga yozmang. AI kalitlari (`ANTHROPIC_API_KEY`, `AI_API_KEY`) Vercel'da kerak emas: ular Supabase secrets'da turadi.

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
- AI uchun `D:\mq-server\functions.env` faylini yarating va unga 2-boʻlimdagi secret'larni `NOM=qiymat` koʻrinishida yozing (masalan `ANTHROPIC_API_KEY=...` yoki `AI_PROVIDER=ollama` va `AI_MODEL=...`). Soʻng serverni qayta ishga tushiring.
- Loglar `D:\mq-server\logs\` papkasida. Xizmat yiqilsa, avtomatik qayta ishga tushadi.

## Tuzilma

```
index.html, admin.html, ota-ona.html   sahifalar
src/game/        oʻyin (xarita, bekatlar, ustaxona, bolalar kirishi)
src/admin/       pedagog va administrator paneli
src/parent/      ota-onalar kabineti
src/lib/         supabase, auth, ovoz, AI, audio sintez, SVG rasmlar, tadqiqot statistikasi, .xlsx, yordamchilar
supabase/migrations/        sxema, RLS, RPC, seed
deploy/supabase/            bulutdagi loyihaning Auth sozlamalari va oʻzbekcha xat shablonlari
supabase/functions/ai/      AI agentlar Edge Function (suhbatdosh, kontent, murabbiy)
supabase/functions/tts/     ovoz AI uchun ulanish nuqtasi
supabase/functions/_shared/ kontent, promptlar, murabbiy (coach.js) va AI ulagich (llm.js); brauzer bilan umumiy
tests/                      node --test
```
