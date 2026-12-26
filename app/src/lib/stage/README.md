# Jonli sahna (CharacterStage)

| Fayl | Vazifasi |
|---|---|
| `perf.js` | Musiqa «quloqlari»: nota hodisalari (`onNote`) va `AnalyserNode` (bas / oʻrta / yuqori, zarb, temp) |
| `instrig.js` | `RIGS`: cholgʻu id → ushlash holati, qoʻl nuqtalari, zarb nuqtalari, effekt |
| `character.js` | `CharacterRig`: rasm qatlamlari + ikki boʻgʻimli qoʻl (IK) |
| `stage.js` | `CharacterStage`: ikki qahramon, holatlar, yakka ijro, «Birga / Navbat bilan», zarrachalar |
| `stageplan.js` | Qaysi sahifada sahna bor; «ovozidan top» topshiriqlarida cholgʻu yashiriladi |
| `rigdata.js` | Skript yaratadi — qoʻlda oʻzgartirilmaydi |

Holatlar: `idle` (jim) → `groove` (musiqa bor, raqs) → `playing` (cholgʻu notasi keldi) → `celebrate` (toʻgʻri javob).
Ovoz toʻxtasa, silliq `idle` ga qaytadi. Koʻrinmagan sahna va yashirin sahifada hisob toʻxtaydi.

## Yangi cholgʻu qoʻshish
`instruments.js` ga qoʻshilsa, oilasiga qarab profil oʻzi tanlanadi. Aniqroq boʻlishi uchun `RIGS` ga bir qator yozing:
`w` — kengligi, `x, y` — yelkalar oʻrtasidan siljishi, `rot` — burchak, `h0 / h1` — chap / oʻng qoʻl nuqtasi (chizma koordinatasida),
`lane` — nota balandligiga qarab qoʻl yoʻli, `hits` — zarb nuqtalari, `at` — ogʻizga tegadigan nuqta.

## Qahramon rasmini almashtirish
1. Yangi rasmni `design/heroes-original.png` ga qoʻying (oq fon, qoʻllar tanadan ajralgan, bosh toʻliq koʻringan). Kattaroq rasm — tiniqroq natija.
2. `scripts/heroes-rig.mjs` dagi `SRC` da kesim nuqtalarini yangi rasm piksellariga moslang: `box`, `head`, `arm.cut`, `root / elbow / hand`, `eyes`, `mouth`.
3. `npm run heroes:rig` — qatlamlar `public/heroes/rig/`, kichik kadrlar `public/heroes/<qahramon>/` ga chiqadi.

Test: `node --test tests/stage.test.mjs`.
