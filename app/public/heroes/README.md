# Realistik qahramon rasmlari

Bu papkaga rasm qoʻyilsa, oʻyindagi qahramon SVG chizma oʻrniga shu rasm bilan koʻrinadi. Jonlantirish (koʻz qisish, gapirganda ogʻiz harakati, quvonch) avtomatik ishlaydi.

## Papkalar

Har bir qahramon uchun alohida papka ochiladi:

| Papka | Qahramon |
|---|---|
| `aziza` | Aziza (bosh qahramon, sayohat boshlovchisi) |
| `zumrad` | Zumrad |
| `dehqon` | Dehqon bobo |
| `bobo` | Ali bobo |
| `chol` | Chol |
| `usta` | Usta |
| `barchin` | Barchinoy — qizlar tanlaydigan yoʻlboshchi (atlas koʻylak, zarli nimcha, gulli doʻppi, mayda kokillar, doira) |
| `alpomish` | Alpomish — oʻgʻil bolalar tanlaydigan yoʻlboshchi (yoʻl-yoʻl chopon, belbogʻ, chust doʻppi, orqasida doʻmbira) |

Yoʻlboshchilar uchun rasm boʻlmasa, ularning SVG chizmasi emotsiyalari bilan ishlaydi (quvonch, hayrat, oʻylash, maqtash, dalda, raqs). Rasm qoʻyilsa, emotsiyalardan faqat «quvonch» (`joy.png`) koʻrinadi.

## Har bir papkadagi fayllar

| Fayl | Nima tasvirlangan | Majburiymi |
|---|---|---|
| `base.png` | Koʻzlar ochiq, ogʻiz yopiq (oddiy holat) | **ha** |
| `blink.png` | Koʻzlar yumuq | yoʻq, lekin boʻlsa qahramon koʻz qisadi |
| `m1.png` | Ogʻiz biroz ochiq («e», «i» tovushlari) | tavsiya etiladi |
| `m2.png` | Ogʻiz katta ochiq («a» tovushi) | tavsiya etiladi |
| `m3.png` | Ogʻiz dumaloq («o», «u» tovushlari) | tavsiya etiladi |
| `joy.png` | Quvonch: tabassum, qoʻl koʻtarilgan | yoʻq (bola bekatni oʻtganda koʻrinadi) |

## Rasmlarga talablar

1. **Hamma kadrlar bir xil oʻlchamda**, masalan 600×1000 piksel (tik turgan qahramon, boʻyi eniga nisbatan taxminan 5:3).
2. **Qahramon hamma kadrlarda aynan bir joyda va bir xil holatda turadi.** Faqat koʻz, ogʻiz yoki qoʻl oʻzgaradi. Aks holda gapirganda qahramon «sakraydi».
3. **Fon shaffof** (PNG yoki WebP, alfa kanali bilan).
4. Har bir fayl **500 KB dan kichik**. Telefonda tez yuklanishi uchun WebP formati qulayroq.
5. Hamma fayllar bitta formatda: yo hammasi `.png`, yo hammasi `.webp`.
6. Qahramon toʻliq boʻyi bilan, oyogʻi rasm pastki chetiga yaqin turishi kerak.

## Rasmni qanday tayyorlash mumkin

- **Rassom orqali:** avval `base` chiziladi, qolgan kadrlar shu rasmdan nusxa olinib, faqat yuz qismi qayta chiziladi.
- **AI rasm vositasi orqali:** avval bitta `base` rasm yaratiladi. Qolgan kadrlar shu rasmni tahrirlash yoʻli bilan (inpainting) qilinadi, faqat koʻz yoki ogʻiz qismi oʻzgartiriladi. Har bir kadrni yangidan yaratilsa, qahramon har safar boshqacha chiqadi, bu yaramaydi.

## Rasmlarni qoʻshgandan keyin

```
npm run heroes
```

Bu buyruq rasmlarni tekshiradi (oʻlcham, format, shaffoflik, hajm) va `heroes.json` roʻyxatini yangilaydi. Xato boʻlsa, sababini oʻzbekcha yozadi. Keyin oʻzgarishlarni GitHub'ga yuboring: sayt avtomatik yangilanadi.
