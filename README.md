# 🎵 Musiqiy ertaklar olamiga sayohat

**Maktabgacha yoshdagi (5-7 yosh) bolalar uchun oʻzbek tilidagi musiqiy kvest-oʻyin.**

Pedagoglar paneli, ota-onalar kabineti va administrator interfeysi bilan toʻliq tizim.

- **Sayt (production):** https://music-game-fa36.vercel.app
- **Batafsil texnik hujjat:** [app/README.md](app/README.md)

---

## 🎯 Rollar

| Rol | Sahifa | Vazifasi |
|-----|--------|---------|
| 👶 **Bola** | `index.html` | Oʻyin oʻynash (hisob ochmay, anonim) |
| 👩‍🏫 **Pedagog** | `admin.html` | Guruh boshqarish, natijalarni baholash |
| 👨‍👩‍👧 **Ota-ona** | `ota-ona.html` | Faqat oʻz farzandining natijasi |
| 👨‍💼 **Administrator** | `administrator.html` | Pedagoglarni tasdiqlash, tizim boshqarish |

---

## 🏗️ Qanday ishlaydi

```
Brauzer ──► Vercel (statik sayt: app/dist)
   │
   └──────► Supabase (bulut): Auth, Postgres + RLS, Edge Functions
                                              └─► ai  ──► Claude / Gemini / Groq / ... (universal ulagich)
                                              └─► tts ──► ovoz AI (ixtiyoriy)
```

- **Frontend:** Vite, oddiy JavaScript (frameworksiz)
- **Backend:** Supabase. Barcha huquq qoidalari bazada (Row Level Security)
- **AI agentlar:** suhbatdosh qahramon (mikrofon + tugmalar, ovozli javob), kontent agenti (topshiriq va bekat yaratadi), murabbiy (motivatsiya, statistika, nazorat). Faqat `ai` Edge Function orqali, kalit serverda turadi. Provayder secret bilan tanlanadi: [app/README.md](app/README.md), 2-boʻlim
- **Mahalliy server:** Supabase'ning kerakli qismlari Windows'da, `D:\mq-server` papkasida

---

## 💻 Mahalliy ishlash (localhost)

Docker kerak emas. Server bir marta sozlangan (`D:\mq-server`).

```bash
cd app
npm install              # bir marta
npm run server:start     # yoki app\server\start-server.bat ni ikki marta bosing
```

| Sahifa | Manzil |
|---|---|
| Oʻyin | http://localhost:54380/ |
| Pedagog paneli | http://localhost:54380/admin.html |
| Ota-onalar | http://localhost:54380/ota-ona.html |
| Administrator | http://localhost:54380/administrator.html |

**Kod oʻzgarsa:** `npm run server:build`, soʻng sahifani yangilang (serverni toʻxtatish shart emas).

**AI mahalliy serverda:** `D:\mq-server\functions.env` fayliga `ANTHROPIC_API_KEY=sk-ant-...` (yoki `AI_PROVIDER=...`, `AI_API_KEY=...`, `AI_MODEL=...`) qatorlarini yozing va serverni qayta ishga tushiring.

Boshqa buyruqlar (zaxira nusxa, administrator yaratish va h.k.): [app/README.md](app/README.md), 6-boʻlim.

---

## 🚀 Production'ga chiqarish

`main` branch'ga push qilinsa, **Vercel saytni avtomatik qayta yigʻadi**. GitHub Actions esa testlarni ishga tushiradi.

```bash
git add .
git commit -m "Oʻzgarish tavsifi"
git push
```

### Vercel sozlamalari (Dashboard → Settings)

| Sozlama | Qiymat |
|---|---|
| Framework | Vite |
| Root Directory | `app` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Xavfsizlik sarlavhalari (nosniff, iframe taqiqi, Permissions-Policy) va kesh qoidalari [app/vercel.json](app/vercel.json) faylida. Vercel faqat Root Directory ichidagi `vercel.json` ni oʻqiydi.

**Environment Variables shart emas:** Supabase manzili va ochiq (publishable) kalit [app/.env.production](app/.env.production) faylida turadi va build paytida saytga yoziladi. Vercel'da shu nomdagi oʻzgaruvchi qoʻyilsa, u ustun turadi:

| Nomi | Qiymat |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → publishable/anon kalit |
| `VITE_AI` | `off` qilinsa, AI agentlar oʻchadi (standart: yoqilgan) |
| `VITE_VOICE_PROVIDERS` | `claude,browser,browser_tr` (standart) |

> `VITE_` oʻzgaruvchilari build paytida saytga yoziladi. Ularni oʻzgartirsangiz, **Redeploy** qiling.
> AI kalitlari Vercel'da **kerak emas**: ular Supabase secrets'da turadi.

### Supabase (bir marta)

1. **SQL Editor** da ketma-ket ishga tushiring:
   - [app/supabase/migrations/20261208000000_init.sql](app/supabase/migrations/20261208000000_init.sql)
   - [app/supabase/migrations/20261208000100_seed_stations.sql](app/supabase/migrations/20261208000100_seed_stations.sql)
   - [app/supabase/migrations/20261213000000_agents.sql](app/supabase/migrations/20261213000000_agents.sql)
2. **Authentication → Sign In / Providers:** *Allow anonymous sign-ins* ni yoqing (bolalar kirishi uchun shart).
3. **Authentication → URL Configuration:**
   - Site URL: `https://music-game-fa36.vercel.app`
   - Redirect URLs: `https://music-game-fa36.vercel.app/admin.html`, `https://music-game-fa36.vercel.app/ota-ona.html`
4. **Birinchi administrator:** `admin.html` da roʻyxatdan oʻting, emailni tasdiqlang, soʻng SQL Editor'da:
   ```sql
   select public.bootstrap_admin('sizning@email.uz');
   ```
5. **AI (ixtiyoriy):** Claude yoki bepul tarifli provayder (Gemini, Groq...), toʻliq roʻyxat [app/README.md](app/README.md) 2-boʻlimda.
   ```bash
   cd app
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...      # yoki AI_PROVIDER=gemini AI_API_KEY=... AI_MODEL=...
   npx supabase secrets set ALLOWED_ORIGINS=https://music-game-fa36.vercel.app
   npx supabase functions deploy ai
   npx supabase functions deploy tts
   ```

---

## 🧪 Testlar

```bash
cd app
npm test                 # baza/RLS (PGlite) va prompt testlari
npm run server:test      # mahalliy serverda toʻliq zanjir sinovi
```

---

## 📋 Tuzilma

```
MusicGame/
├── app/                          # Veb-ilova
│   ├── index.html, admin.html, ota-ona.html, administrator.html
│   ├── src/
│   │   ├── game/                 # Oʻyin
│   │   ├── admin/                # Pedagog va administrator paneli
│   │   ├── parent/               # Ota-onalar kabineti
│   │   ├── lib/                  # Supabase, auth, ovoz, AI, audio, SVG rasmlar
│   │   └── styles/
│   ├── supabase/
│   │   ├── migrations/           # Baza sxemasi, RLS, seed
│   │   └── functions/            # ai (AI agentlar), tts, _shared
│   ├── server/                   # Mahalliy Windows server (D:\mq-server)
│   ├── tests/
│   └── vite.config.js
└── .github/workflows/test.yml    # Har push'da testlar
```

---

## 🔐 Xavfsizlik

- Barcha huquq qoidalari bazada (RLS): brauzerga ishonilmaydi
- PIN xeshi va ota-ona kodi hech kimga koʻrinmaydi, urinishlar cheklangan
- AI kaliti faqat serverda (Supabase secrets yoki `D:\mq-server\functions.env`)
- `service_role` kalitini hech qachon saytga, Vercel'ga yoki gitga yozmang

---

## 💬 Bogʻlanish

**Email:** uzclonex@gmail.com
**GitHub:** [@Uz-CloneX](https://github.com/Uz-CloneX)
