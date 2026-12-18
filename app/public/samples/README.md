# Cholgʻu ovozlarini yozib olish

Bu papkaga yozib olingan haqiqiy cholgʻu ovozlari qoʻyiladi. Fayl boʻlmasa, «Uskunalar» boʻlimi
cholgʻularni kompyuter sintezi bilan chaladi. Fayl qoʻyilsa — oʻsha cholgʻu haqiqiy ovozda chalinadi.

## Papkalar

Har cholgʻu uchun alohida papka (nomi aynan shunday):

| Papka | Cholgʻu | Nima yozish kerak |
|---|---|---|
| `dutor` | Dutor | notalar C3 … C4 |
| `rubob` | Rubob | notalar C4 … C5 |
| `tanbur` | Tanbur | notalar G3 … G4 |
| `gijjak` | Gʻijjak | notalar C4 … C5 (har biri ~2 soniya, kamon bilan) |
| `chang` | Chang | notalar C4 … C5 |
| `nay` | Nay | notalar C5 … C6 (har biri ~2 soniya) |
| `qoshnay` | Qoʻshnay | notalar G4 … G5 (~2 soniya) |
| `surnay` | Surnay | notalar C5 … C6 (~2 soniya) |
| `karnay` | Karnay | `As2`, `F3`, `As3` (past, oʻrta, baland) |
| `doira` | Doira | `bum` (oʻrtasiga), `tak` (chetiga), `shiq` (halqachalar) |
| `nogora` | Nogʻora | `dum` (katta), `tak` (kichik) |

## Fayl nomlari

- Nota — lotin harfi va oktava: `C4.mp3`, `D4.mp3`, `E4.mp3` … (C = Do, D = Re, E = Mi, F = Fa, G = Sol, A = Lya, B = Si).
- Diyez — `s` bilan: `Fs4.mp3` (Fa diyez). Bemol — `b` bilan: `Bb3.mp3`.
- Hamma notani yozish shart emas: har 3–4 notadan bittasi yetarli, oradagilar avtomatik hosil qilinadi
  (±6 yarim tongacha). Lekin qancha koʻp boʻlsa, shuncha tabiiy eshitiladi.
- Zarbli cholgʻularda — zarb nomi: `bum.mp3`, `tak.mp3`, `shiq.mp3`.

## Qoʻshimcha fayllar (ixtiyoriy)

- `demo.mp3` — haqiqiy ijrodan 10–20 soniyalik parcha. Cholgʻu sahifasida «🎧 Haqiqiy ijroni tinglang»
  tugmasi paydo boʻladi. Hajmi 400 KB dan kichik (mono, 64 kbit/s yetarli).
- `demo.txt` — parcha haqida bir qator izoh: qayerda yozilgan, kim ijro etgan, litsenziya.
- `credit.txt` — nota/zarb yozuvlari muallifi (bir qator). Cholgʻu sahifasida kichik yozuv bilan
  koʻrsatiladi. CC BY litsenziyasidagi yozuvlar uchun **shart**.

Hozir qaysi yozuvlar qayerdan olingani — `CREDITS.md` faylida.

## Yozish boʻyicha maslahatlar

1. Jim xonada, telefon yoki mikrofonni cholgʻudan 30–50 sm uzoqlikda tuting.
2. Har nota uchun bitta toza zarb/tovush; boshida jimlik boʻlmasin (kesib tashlang).
3. Hamma fayllar taxminan bir xil balandlikda boʻlsin.
4. Uzunligi: chertma va zarbli — 1–2 soniya, puflama va kamonli — 2–3 soniya.
5. Format: MP3 (128 kbit/s yetarli), OGG, M4A yoki WAV. Bir fayl 300 KB dan kichik boʻlsin.

## Qoʻshgandan keyin

```
npm run samples
```

Skript fayllarni tekshiradi, kamchiliklarni aytadi va `samples.json` roʻyxatini yangilaydi.
Keyin oʻzgarishlarni GitHub ga yuborsangiz, sayt yangi ovozlar bilan ishlaydi.
Cholgʻu sahifasining yuqorisida «🎙 Haqiqiy ovoz yozuvi» yoki «Ovoz: sintez» degan yozuv qaysi biri ishlayotganini koʻrsatadi.
