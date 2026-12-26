# Qahramonlar ovozi (ovoz paketi)

Bu papkadagi `*.mp3` fayllar — qahramonlarning oʻzbekcha nutqi (Gemini TTS, `scripts/gen-voice.mjs`):

- yoʻlboshchilar **Barchinoy** (ovoz «Leda») va **Alpomish** (ovoz «Puck») har bir sahifada aytadigan gaplar, salom;
- bekatlardagi ertak qahramonlari nutqi va topshiriqlari (standart bekatlar).

Fayl nomi — «ovoz + matn» kaliti (`supabase/functions/_shared/voicekey.js`); `manifest.json` — mavjud fayllar roʻyxati.
Brauzer gapni avval shu paketdan qidiradi; topilmasa (va `manifest.cloud` = true boʻlsa) Edge Function «tts» orqali yaratadi,
aks holda qurilmadagi brauzer ovozida (boʻlsa) aytadi.

## Yangilash

```
npm run voice          # yetishmayotgan gaplarni yaratadi (bor fayllar tashlab ketiladi)
npm run voice -- --dry # faqat sanaydi
```

Kalit: gitignored `deploy/supabase/ai.env` dagi `AI_API_KEY` (Gemini). Asosiy yoʻl — Gemini **Live** ovoz modeli
(`_shared/livetts.js`): bir vaqtda 3 ta ulanish, daqiqasiga taxminan 8 ta gap. Har bir yozuv qayta eshitib tekshiriladi,
matnga mos kelmasa — qayta yoziladi. Live ishlamasa, oddiy TTS modellari ishlatiladi (bepul tarifda har biriga kuniga 10 ta soʻrov).
Yozish uzilib qolsa, `npm run voice` qolgan joyidan davom etadi.

Matn oʻzgarsa (masalan, `src/game/guidetext.js`), kalit ham oʻzgaradi — `npm run voice` yangi gapni yozadi;
eskilarini `npm run voice -- --prune` oʻchiradi.
