# 🚂 Railway.app Deployment Guide

**Musiqiy ertaklar olamiga sayohat**ni Railway.app'da deploy qilish uchun to'liq qo'llanma.

---

## ✨ Nima bu Railway.app?

- **Bepul hosting** Docker konteyneriga
- **GitHub'dan avtomatik deploy**
- **PostgreSQL, Redis** bepul tier
- **Custom domain** qoʻshish mumkin
- **Environment variables** easy setup

---

## 🚀 Deploy qilish - 5 daqiqa

### **1️⃣ Railway'ga kirib oching**

👉 https://railway.app/login

**GitHub bilan login:**
- "Login with GitHub" tugmasi
- Authorize qiling

### **2️⃣ Yangi Project yaratish**

1. **Dashboard**'da `+ New Project` bosing
2. **"Deploy from GitHub repo"** tanlang
3. **GitHub'da authorize** qiling (agar so'rasa)
4. **MusicGame** repo'ni topib tanlang
5. **Deploy** tugmasini bosing

Railway **avtomatik:**
- Repository'ni clone qiladi
- Dockerfile'ni topadi
- Build qiladi
- Deploy qiladi

---

### **3️⃣ Environment Variables qo'shish**

**Railway Dashboard'da:**

1. **"Variables"** tab'iga o'ting
2. Quyidagi variabllarni qo'shing:

```env
# Supabase (Supabase -> Project Settings -> API dan oling)
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Claude API (Anthropic'dan oling)
ANTHROPIC_API_KEY=sk-ant-v0-...

# AI on/off
VITE_AI=on

# Voice providers
VITE_VOICE_PROVIDERS=claude,browser
```

3. **Save** qiling

---

### **4️⃣ Deploy Status tekshirish**

**Deployments** tab'da:

```
Status: Deploying...
  ↓ (1-2 daqiqa)
Status: ✅ Success!
```

---

### **5️⃣ Public URL olish**

**Settings** → **Domains** bo'limida:

```
Your app is live at:
https://musiqiy-app-production.up.railway.app
```

---

## 🎯 Tugallanganidan keyin

**Boshqa shaxslar:**
```
https://musiqiy-app-production.up.railway.app
```

ga oching va:
- 👶 Oʻyin oynashishi mumkin
- 👩‍🏫 Pedagoglar login qilishi mumkin
- 👨‍👩‍👧 Ota-onalar kabineti
- 👨‍💼 Administrator paneli

**Barcha sahifalar ochiladi!** ✅

---

## 🔧 Qoʻshimcha Sozlamalar

### **Custom Domain (ixtiyoriy)**

Agar o'z domain'ingiz bo'lsa:

1. **Railway**: Settings → Domains → Add Domain
2. **Domain Provider'da**: CNAME record qo'shing:
   ```
   CNAME → railway-production.up.railway.app
   ```
3. **Railway'da** domain'ni verify qiling

### **Database (PostgreSQL)**

Railway **bepul PostgreSQL** bilan keladi (5GB).

Uni qoʻshish uchun:
1. **+ New Service** → **Provision PostgreSQL**
2. Database **avtomatik** `DATABASE_URL` variablga chiqadi
3. App **avtomatik** ulanadi

### **Monitoring va Logs**

**Railway Dashboard'da:**
- **Deployments** - har deploy'ning status
- **Logs** - real-time loglari koʻrish
- **Metrics** - CPU, Memory, Network

---

## 🐛 Muammolarni hal qilish

### Deploy failed

```
❌ Build failed
```

**Tekshiring:**
1. `app/Dockerfile` syntax'i to'g'ri?
2. `app/package.json` mavjudmi?
3. `npm ci` muvaffaqiyatli?

**Logs'da xatalarni koʻring:**
- **Railway**: Logs tab → error xabar

### App crashed

```
❌ Exited with code 1
```

**Tekshiring:**
1. `VITE_SUPABASE_URL` to'g'rimi?
2. `VITE_SUPABASE_ANON_KEY` to'g'rimi?
3. Database ulanganmi?

**Lo'g'da xatalarni koʻring:**
```
Error: Cannot connect to Supabase
```

---

## 📊 Free Tier Limitlari

| Resurs | Limit |
|--------|-------|
| **Compute** | 500 hours/month |
| **Memory** | 512 MB |
| **Disk** | 1 GB |
| **PostgreSQL** | 5 GB |
| **Bandwidth** | Cheksiz |

**Yetarli!** 🎉

---

## 💡 Maslahat

1. **Environment variables'ni tekshiring** - hato yo'q?
2. **Docker locally test qiling** - `docker-compose up` bilan
3. **GitHub'ga push qiling** - Railway avtomatik deploy qiladi
4. **Logs'ni monitoring qiling** - muammolarni topish uchun
5. **Custom domain qoʻshing** - professional bo'lishi uchun

---

## 🎓 Keyingi Qadamlar

- [ ] Railway'ga deploy qiling
- [ ] Public URL olding
- [ ] Sahifalarni brauzerda tekshirding
- [ ] Environment variables'ni set qildingiz
- [ ] Testlarni o'tkazdingiz
- [ ] Custom domain qoʻshingiz (ixtiyoriy)

---

## 📚 Ko'proq ma'lumot

- [Railway.io Docs](https://docs.railway.app)
- [Docker on Railway](https://docs.railway.app/deploy/docker)
- [Environment Variables](https://docs.railway.app/develop/variables)

---

**Deploy jarayonida muammo bo'lsa, Railway'ning support'iga yozing!** 🚂

Happy Deploying! 🚀
