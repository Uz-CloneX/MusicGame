# 🎵 Musiqiy ertaklar olamiga sayohat

**Maktabgacha yoshdagi (5-7 yosh) bolalar uchun oʻzbek tilidagi musiqiy kvest-oʻyin** 

Pedagoglar paneli, ota-onalar kabineti va administrator interfeysi bilan to'liq tizim.

---

## 🚀 Tez Boshlash

### Docker bilan (Tavsiya qilinadi)

```bash
# .env faylini yarating
cp .env.example .env

# Konteynerlarni ishga tushiring
docker-compose up -d

# Sahifalarni oching
# http://localhost:54380
```

Batafsil: [DOCKER.md](DOCKER.md)

### Mahalliy ishga tushirish (Windows)

```bash
# Supabase serverini sozla
npm run server:setup     # Bir marta

# Serverni ishga tushir
npm run server:start

# Vite dev serveri (boshqa terminalda)
cd app
npm install
npm run dev
# http://localhost:5173
```

---

## 📋 Loyha Tuzilmasi

```
MusicGame/
├── app/                      # Asosiy veb-ilovasi
│   ├── src/
│   │   ├── game/            # Oʻyin mexanikasi
│   │   ├── admin/           # Pedagog & Administrator
│   │   ├── parent/          # Ota-onalar kabineti
│   │   ├── lib/             # Supabase, auth, ovoz, AI
│   │   └── styles/          # CSS
│   ├── supabase/
│   │   ├── migrations/      # Database sxemasi
│   │   └── functions/       # Claude & TTS Edge Functions
│   ├── tests/               # Testlar
│   ├── public/              # Static fayl
│   ├── server/              # Node.js server
│   ├── Dockerfile           # Docker konfiguratsiyasi
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml        # Multi-container setup
├── .env.example              # Environment template
├── DOCKER.md                 # Docker dokumentatsiyasi
└── README.md                 # Bu fayl

```

---

## 🎯 Rollar va Huquqlar

| Rol | Sahifa | Vazifasi |
|-----|--------|---------|
| **👶 Bola** | `index.html` | Oʻyin oynash (hisob ochmay, anonim) |
| **👩‍🏫 Pedagog** | `admin.html` | Guruh boshqarish, natijalarni baholash |
| **👨‍👩‍👧 Ota-ona** | `ota-ona.html` | Faqat oʻz farzandining natijasi |
| **👨‍💼 Administrator** | `administrator.html` | Pedagoglarni tasdiqlash, tizim boshqarish |

---

## 🏗️ Texnologiya Staki

### Frontend
- **Vite** - Zamonaviy build tool
- **JavaScript (Vanilla)** - Og'ir frameworks bo'lmasdan
- **GitHub Pages** - Bepul joylash

### Backend
- **Node.js >=22** - Server runtime
- **PostgreSQL 17** - Ma'lumotlar bazasi
- **Supabase** - Auth, Edge Functions, RLS
- **Claude AI** - Oʻyin tahlili va yordam

### DevOps
- **Docker & Docker Compose** - Konteynerizatsiya
- **GitHub Actions** - CI/CD

---

## 📦 O'rnatish

### Talablar
- Node.js >= 22
- npm >= 10
- PostgreSQL 17 (yoki Docker)
- Git

### Qadamlar

```bash
# Proyektni clone qiling
git clone https://github.com/uzclonex/MusicGame.git
cd MusicGame

# .env faylini yarating
cp .env.example .env

# npm paketlarini o'rnating
cd app
npm install
cd ..

# Mahalliy serverda testini o'tkazing
npm run test
```

---

## 🧪 Testlar

```bash
cd app

# Barcha testlarni ishga tushir
npm test

# Database/RLS testlari
npm run test -- tests/db.test.mjs

# Prompt testlari
npm run test -- tests/prompt.test.mjs
```

---

## 🔐 Xavfsizlik

- **Row Level Security (RLS)** - Barcha qoidalar bazada
- **PIN xeshi** - Brauzerda ochiq emas
- **Rate limiting** - Kod va PIN urinishlari cheklangan
- **API kalitlar serverda** - Claude API faqat backendda
- **HTTPS tavsiya** - Production'da majburiy

Batafsil: [app/README.md](app/README.md)

---

## 🌍 Joylash

### GitHub Pages'ga

1. Supabase projektini yarating
2. `.env` ni sozlang
3. GitHub Settings → Secrets faylida:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `PAGES_ENABLED=true`
4. `main` ga push qiling - deployment avtomatik ishga tushadi

### Docker Hub'ga

```bash
docker build -t username/musiqiy-app:latest app/
docker push username/musiqiy-app:latest
```

---

## 🛠️ Buyruqlar

```bash
# Development
npm run dev                 # Vite dev server
npm run build              # Production build
npm test                   # Testlar

# Server (Windows lokal)
npm run server:setup       # Birinchi marta: DB va setup
npm run server:start       # Serverni ishga tushir
npm run server:build       # Kod oʻzgargach build
npm run server:test        # To'liq sinov
npm run server:backup      # Zaxira nusxasi
npm run server:restore     # Bazani tiklash

# Docker
docker-compose up -d       # Konteynerlarni ishga tushir
docker-compose down        # To'xtir
docker-compose logs -f app # Loglarni koʻr
```

---

## 📚 Dokumentatsiya

- [app/README.md](app/README.md) - Asosiy loyha dokumentatsiyasi
- [DOCKER.md](DOCKER.md) - Docker sozlamasi va foydalanishi
- [app/supabase/migrations](app/supabase/migrations) - Database sxemasi

---

## 🤝 Hissa qoʻshish

1. Fork qiling
2. Feature branch yarating (`git checkout -b feature/amazing-feature`)
3. O'zgarishlarni commit qiling (`git commit -m 'Add amazing feature'`)
4. Branch'ga push qiling (`git push origin feature/amazing-feature`)
5. Pull Request oching

---

## 📄 Litsenziya

MIT License - Batafsil [LICENSE](LICENSE) ga qarang

---

## 💬 Bog'lanish

**Email:** uzclonex@gmail.com  
**GitHub:** [@Uz-CloneX](https://github.com/Uz-CloneX)

---

## ✅ Tekshirish ro'yxati

- [ ] Proyekt fork qildi/clone qildi
- [ ] `.env` sozlandi
- [ ] `npm install` o'tkazildi
- [ ] `npm run test` o'tkazildi
- [ ] `docker-compose up -d` muvaffaqiyatli
- [ ] `localhost:54380` da sahifalar ochiladi

Tayyor! 🎉

---

**Qo'shimcha:** Bu proyekt pedagoglar va ota-onalar uchun to'liq nazoratlash vositalari bilan ta'lim loyihasiga mo'ljallangan.
