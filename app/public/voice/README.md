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

Kalit: gitignored `deploy/supabase/ai.env` dagi `AI_API_KEY` (Gemini). **Bepul tarifda har bir TTS modeli kuniga
atigi 10 ta soʻrov beradi** (4 ta model navbat bilan ishlatiladi — kuniga ~35–40 ta gap). Toʻliq paket (~514 gap)
uchun Google AI Studio'da toʻlovni yoqish kerak — narxi butun paket uchun taxminan 1–2 dollar.
Toʻlov yoqilgach: `supabase secrets unset TTS_PROVIDER` (tts funksiyasini yoqish) va `npm run voice -- --cloud=on`.

Matn oʻzgarsa (masalan, `src/game/guidetext.js`), kalit ham oʻzgaradi — `npm run voice` yangi gapni yozadi;
eskilarini `npm run voice -- --prune` oʻchiradi.
