# 🐳 Docker Setup - Musiqiy ertaklar olamiga sayohat

Bu dokumentda Docker bilan loyhaningiz qanday ishlatilishini o'rganishingiz mumkin.

## 📋 Talablar

- Docker Desktop yoki Docker Engine (Linux)
- Docker Compose >= 1.29
- 2GB RAM (minimum)
- 500MB disk maydoni

## 🚀 Tez Boshlash

### 1. `.env` faylini yarating

Ildiz papkasida `.env.example` dan nusxa oling:

```bash
cp .env.example .env
```

Zaruriy qiymatlarni to'ldiring:

```env
ANTHROPIC_API_KEY=sk-...  # Claude API kalitingiz
VITE_SUPABASE_URL=http://localhost:54380
VITE_SUPABASE_ANON_KEY=test-anon-key
```

### 2. Konteynerlarni ishga tushiring

```bash
docker-compose up -d
```

Barcha xizmatlar 30-60 soniyada tayyor bo'ladi.

### 3. Sahifalarni oching

| Sahifa | URL |
|--------|-----|
| **Oʻyin** | http://localhost:54380 |
| **Pedagog paneli** | http://localhost:54380/admin.html |
| **Ota-onalar kabineti** | http://localhost:54380/ota-ona.html |
| **Administrator** | http://localhost:54380/administrator.html |

---

## 📝 Foydalanish

### Konteynerlarni boshlash/to'xtatish

```bash
# Ishga tushirish
docker-compose up -d

# To'xtatish
docker-compose down

# Loglarni koʻrish
docker-compose logs -f app

# Muayyan xizmatning logi
docker-compose logs -f postgres
```

### Mahalliy ishga tushirish (Development)

Vite dev serveri bilan ishlamasa:

```bash
# Dev profili bilan ishga tushiring
docker-compose --profile dev up -d

# Brauzerga oching
# http://localhost:5173
```

### Database bilan ishlash

PostgreSQL CLI'da kirib ulaning:

```bash
docker-compose exec postgres psql -U postgres -d musiqiy_kvest
```

Yoki GUI alati (DBeaver, pgAdmin) orqali:
- **Host:** localhost
- **Port:** 5432
- **User:** postgres
- **Password:** postgres_dev_password
- **Database:** musiqiy_kvest

### Build qayta qilish

Kod oʻzgargach konteyner qayta build qiling:

```bash
docker-compose build --no-cache
docker-compose up -d
```

---

## 🔧 Sozlamalar

### Oʻrtamni oʻzgartirish

`.env` faylida o'zgartirish qiling va konteynerlarni restart qiling:

```bash
docker-compose restart app
```

### Xizmatlarning port raqamlarini oʻzgartirish

`docker-compose.yml` da portlarni o'zgartiring:

```yaml
ports:
  - "8080:54380"  # Yangi port: 8080
  - "3000:5173"
```

### PostgreSQL parolini oʻzgartirish

`.env` da `POSTGRES_PASSWORD` ni oʻzgartiring va `docker-compose down` keyin `up` qiling (barcha ma'lumotlar o'chiriladi).

---

## 🧪 Testlar

Konteyner ichida testlarni ishga tushiring:

```bash
docker-compose exec app npm test
```

Yoki development konteynerida:

```bash
docker-compose --profile dev exec dev npm test
```

---

## 📦 Build va Joylash

### Production build

```bash
docker-compose build --no-cache app
docker tag musiqiy-musicgame-app:latest your-registry/musiqiy-app:latest
docker push your-registry/musiqiy-app:latest
```

### Docker Hub'ga joylamoq

```bash
# Login qiling
docker login

# Tag qiling
docker tag musiqiy-musicgame-app uzclonex/musiqiy-app:latest

# Push qiling
docker push uzclonex/musiqiy-app:latest
```

---

## 🔐 Xavfsizlik

**Oʻnimportant:** Dev parollari faqat lokal develop uchun! 

Production'da:
- Kuchli PostgreSQL parolini o'rnatish
- `.env` faylni .gitignore'ga qoʻshish (hech qachon push qilmang)
- API kalitlarni environment variables orqali joylashtirish
- HTTPS'ni yoqish

---

## 🐛 Muammolarni hal qilish

### "Port already in use" xatosi

```bash
# Erkin portni topish
netstat -ano | findstr :54380  # Windows
lsof -i :54380  # macOS/Linux

# Yoki boshqa port ishlatish
docker-compose up -d -p "new_port:54380"
```

### Database ulanmadi

```bash
# PostgreSQL xizmatni restart qiling
docker-compose restart postgres
docker-compose logs postgres

# Yoki qayta build qiling
docker-compose down -v  # Barcha ma'lumotlarni o'chirish
docker-compose up -d
```

### Konteyner to'xtab qoldi

```bash
docker-compose logs app  # Xatolarni koʻrish
docker-compose restart app
```

---

## 📚 Qoʻshimcha ma'lumot

- [Docker dokumentatsiyasi](https://docs.docker.com)
- [Docker Compose faylida](https://docs.docker.com/compose/compose-file)
- [Supabase Docker setup](https://supabase.com/docs/guides/docker)

---

## ✅ Tekshirish ro'yxati

- [ ] `.env` fayli to'ldirilgan
- [ ] `docker-compose up -d` muvaffaqiyatli
- [ ] Sahifalar `localhost:54380` da ochiladi
- [ ] Database ulanadi
- [ ] Testlar o'tadi

Tayyor! 🎉
