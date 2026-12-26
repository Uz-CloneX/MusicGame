# Loyiha rejasi — «Musiqiy ertaklar olamiga sayohat»

Yangilangan: 2026-12-23

## Bajarilgan

| Bosqich | Mazmuni | Holat |
|---|---|---|
| 0 | Asos: oʻyin, pedagog va ota-ona panellari, bulut (Supabase + Vercel) | ✅ |
| 1 | Pilotga tayyorgarlik: bolalarni roʻyxat bilan qoʻshish, kartochkalar, tez baholash, bayonnoma, oflayn rejim | ✅ |
| 2 | Sunʼiy intellekt (Gemini, bepul): gapiradigan qahramon, topshiriq yaratish, murabbiy | ✅ |
| 3 | Roʻyxatdan oʻtishda emailni tasdiqlash | ✅ |
| 4 | Pilot vositalari: pilot rejasi, tajriba sifati, ota-ona roziligi xatlari | ✅ (pilotni pedagoglar oʻtkazadi) |
| 5 | Dissertatsiya tahlili: Vilkokson, Mann–Uitni, Spirmen, diagramma, natijalar matni, Excel | ✅ |
| 6a | Jonli qahramonlar (hozirgi rasmlar): koʻz qisish, nafas olish, gapirganda ogʻiz matnga mos qimirlaydi, bosh va qoʻl harakati | ✅ |
| 6b | Realistik qahramon rasmlarini ulash mexanizmi (`public/heroes`, `npm run heroes`) | ✅ kod tayyor — rasmlar kutilmoqda |
| 7 | «Uskunalar»: 11 ta milliy cholgʻu (chalish), «Qaysi cholgʻu?», ritm va aks-sado oʻyinlari; «Bastakor» (nota yoʻlida kuy yaratish, «Notani top»); «DJ pulti» (looplar, effektlar, bolaning oʻz kuyi) | ✅ — haqiqiy ovoz yozuvlari kutilmoqda (`public/samples/README.md`) |
| 8 | «Oʻrganish»: pedagog mavzular tuzadi; rasm, audio, video, PDF yuklaydi (20 MB gacha); notalarni soʻz bilan yozadi (nota yoʻlida koʻrinadi, chalinadi, «Bastakor»da ochiladi); AI qiziqarli maʼlumotlar va AI izohlar (pedagog tekshirib saqlaydi); bola mavzuni qahramon bilan muhokama qiladi | ✅ |
| 9 | 5 ta yangi sayohat (25 bekat) va 3 ta yangi oʻyin turi: «Qaysi cholgʻu?», «Kuyni takrorla», «Notani top» | ✅ |
| 10 | Pilotga oxirgi tayyorgarlik: M1–M5 boʻyicha 1/2/3 ball tavsiflari va tekshirish usuli (bayonnoma, «Tez baholash», Excel); taklif etilgan pilot sanalari; tadqiqotchi ismi va telefoni rozilik xatida (telefon alohida jadvalda, faqat pedagoglar oʻqiydi); rubob va qoʻshnay uchun fizik modelli sintez | ✅ — mezon tavsiflari taklif: dissertatsiyadagi shkala bilan solishtirib, kerak boʻlsa `supabase/functions/_shared/content.js` (`CRIT_DESC`, `CRIT_HOW`) da oʻzgartiriladi |
| 11 | «Uskunalar» ikki boʻlimga ajratildi: **Milliy cholgʻular** (14 ta: dutor, rubob, tanbur, gʻijjak, sato, chang, nay, qoʻshnay, surnay, karnay, doira, nogʻora, qayroq, changʻovuz) va **Zamonaviy cholgʻular** (13 ta: fortepiano, sintezator, akkordeon, gitara, elektrogitara, arfa, skripka, fleyta, klarnet, saksofon, truba, ksilofon, baraban). Har bir cholgʻuning haqiqiy surati (Wikimedia Commons, muallif va litsenziya sahifada), haqiqiyga oʻxshash chizmasi (klavishlar, torlar, teshiklar, klapanlar, plastinkalar) va oʻz ovozi: 22 ta cholgʻuda haqiqiy yozuvlar (CC0/CC BY, `CREDITS.md`). Yangi oʻyinlar: «Qaysi zamonaviy cholgʻu?», «Milliymi yoki zamonaviymi?»; «Bastakor»da 14 ta cholgʻu | ✅ — rubob, qoʻshnay, sato, qayroq uchun haqiqiy yozuv hali yoʻq (sintez); sintezatorning ovozi tabiatan sintez |
| 12 | **Zamonaviy cholgʻular 36 taga yetdi** (+23: alt, violonchel, kontrabas, bas-gitara, ukulele, organ, pikkolo, goboy, fagot, garmonika, valtorna, trombon, tuba, marimba, glokenshpil, qoʻngʻiroqlar, litavra, uchburchak, tamburin, konga, marakas, kastanyet, gong) — har birida haqiqiy surat, chizma va haqiqiy yozuv (VSCO 2 CE, Freesound CC0). **Har bir cholgʻuda 3 ta namuna kuy/ritm** (milliy — oʻzbekona kuylar, zamonaviy — mashhur bolalar kuylari, zarbli — usullar). Yangi boʻlim **«DJ va elektron uskunalar»** (6 ta, haqiqiysidek ishlaydi): DJ pulti (2 deka: jog/scratch, CUE, SYNC, KEY LOCK, SLIP, REV, Q, hot cue, beat loop, roll, beat jump, sempler; mikser: TRIM, 3 polosali EQ (kill), filtr, krossfeyder, Beat FX, quloqchin CUE/SPLIT, VU, REC — miksni yuklab olish; ekranda toʻlqin shakli va zarb toʻri, garmonik kalitlar), vinil pleyer (motor, igna, 33/45, pitch, scratch), DJ mikser, sempler (MPC: 16 pad, 3 bank, REC/OVER DUB, NOTE REPEAT, metronom), drum-mashina (TR-808: 16 qadam, 10 cholgʻu, accent, shuffle), launchpad (8×8, takt boʻyicha kvantlangan kliplar, sahnalar, mute/solo). Har uskunada 3 ta namuna. Eski oddiy pult — «Loop studiyasi» (`#uskunalar-loop`) | ✅ |
| 13 | **DJ uskunalari: tuzatishlar va MIDI** — haqiqiy MIDI kontroller ulanadi (Web MIDI): pad kontroller notalari 36–51 → MPC padlari (kuch/velocity bilan), GM baraban notalari → 808, Launchpad (programmer rejimi) tugmalari va chiroqlari; istalgan DJ kontroller — MIDI LEARN (bogʻlashlar brauzerda saqlanadi, jog — scratch/tempo turtkisi). Kompyuter klaviaturasi bilan boshqarish (har uskunada roʻyxat). Sempler, 808 va Launchpad'da ham audio yozib olish. Load lock. Tuzatildi: vinil motori DJ pultga «yuqib» qolardi; 45 ayl/daq plastinka almashganda 33 ga tushardi; qaytib kirganda pad rejimi eski holatda qolardi; TRANS effekti 16 s dan keyin jim boʻlardi va tempo oʻzgarishiga ergashmasdi; REV bilan trek boshiga yetganda deka jim «chalinib» qolardi; yuklanish paytida uskuna qotib turardi; 808 tutqichi tez burilganda eski ovoz qolardi; NOTE REPEAT ikkinchi padda ritmni qayta boshlardi. | ✅ |
| 14 | **Toʻliq cholgʻular** (1-qism) — har bir kuyli cholgʻu sahifasida «Toʻliq cholgʻu — haqiqiy diapazon» paneli: fortepiano 88 klavish (Lya0–Do8), gitara 6 tor × 19 parda, elektrogitara 22 parda, bas, ukulele, dutor, rubob, tanbur — pardali dasta; sato, gʻijjak, skripka, alt, violonchel, kontrabas — pardasiz dasta; arfa (diatonik, 47 tor), chang; ksilofon, marimba, glokenshpil, qoʻngʻiroqlar, litavra — plastinkalar; puflab chalinadiganlar — oʻz diapazonida. Barmoqni surib glissando, kompyuter klaviaturasi (A…K, Z/X — oktava). Yangi yozuvlar (VSCO 2 CE, CC0): fortepiano +18 (endi 88 klavishning har biri yozuvdan ±2 yarim tonda), arfa +17, ksilofon +4, skripka +8, fleyta +6, klarnet +7, truba +5. | ✅ |
| 15 | **Chalishni oʻrganamiz** (Oʻrganish → katta karta, cholgʻu sahifasida «🎓 Chalishni oʻrganish» tugmasi): har bir cholgʻuda (50 ta) **30 ta dars**, 3 darajaga boʻlingan. Kuyli zamonaviy cholgʻular — oʻz davri/uslubiga mos kuylar (barokko, mumtoz, romantik, xalq, bolalar, marsh, jaz, bas, zamonaviy; 103 ta kuy, ommaviy mulk yoki ilova uchun yozilgan), haqiqiy diapazoniga koʻchiriladi; milliy cholgʻular — 30 ta oʻzbekona kuy (ilova uchun yozilgan); zarbli cholgʻular va karnay — 30 ta usul (milliy) yoki 30 ta dunyo ritmi (zamonaviy). Dars turlari: 👂 Tingla (notalar yorishadi), 👣 Qadamma-qadam (yonib turgan notani bosish, dastada tor/parda koʻrsatiladi, 2 xatodan keyin yordam), 🎵 Birga chal (metronom, 3 tezlik, aniqlik → 1–3 yulduz). Yulduzlar qurilmada saqlanadi, «Navbatdagi» kuy belgilanadi. | ✅ |
| 16 | **DJ maktabi** (#djmaktab; «Chalishni oʻrganamiz» va DJ pulti sahifasidan havola): 13 ta interaktiv dars haqiqiy DJ pultida — trek tanlash/LOAD/chalish, pauza va CUE, kanal feyderi, ikki deka, krossfeyder, tempo, SYNC, EQ (LOW/HI), filtr, halqa, hot cue va drop, BEAT FX, birinchi miks. Kerakli tugma sariq miltillaydi, dars pult holatini kuzatib oʻzi keyingi qadamga oʻtadi; yulduzlar. **DJ treklari 20 taga yetdi** (+14: texno, trep, drum-n-bas, reggeton, lo-fi, dabstep, fank, UK garaj, afrobits, trans, sintveyv, pop, oʻzbek EDM, rok — ilova uchun yozilgan, yangi baraban/bas naqshlari). | ✅ |
| 17 | **Ustaxona yangiliklari** (#ustaxona): 🎙 Ovoz laboratoriyasi — 5 soniyalik mikrofon yozuvi (faqat qurilmada qoladi), 6 effekt (sincap, gigant, robot, aks-sado, teskari) va oʻz ovozidan 8 klavishli «ovoz pianinosi»; 🎼 Orkestr dirijyori — 6 kuy, 4 musiqachi (kuy, ikkinchi ovoz, bas, ritm) cholgʻusini tanlash/oʻchirish, temp va «dirijyor tayoqchasi» (bosish orqali temp); 🎲 Sehrli zar — pentatonik tasodifiy kuy, notalarni qulflash, 6 cholgʻu, 10 tagacha saqlash; «Kuy yasash»ga 7 zamonaviy cholgʻu; darslar va studiyalarga tezkor havolalar. Mahalliy serverda mikrofonga ruxsat (Vercel bilan bir xil). | ✅ |
| 18 | **Zamonaviy sayohatlar va shartli oʻyinlar** (#xarita-kosmos, #xarita-orkestr, #xarita-sahna; 3 × 5 bekat, migratsiya 20261223000000_maps2.sql `node scripts/gen-maps2.mjs` dan, bulutga qoʻllandi): 4 ta yangi topshiriq turi — «Qaysi biri?» (baland/past, tez/sekin, kuchli, uzun; kamida N ta toʻgʻri), «Zarbni ushla» (sanoq + metronom, kamida N% zarb), «Kuyni chal» (darsdagi kuyning boshi, koʻpi bilan N ta xato), «Blits» (har savolga vaqt). Har topshiriqda «🎯 Shart» va «📘 Avval oʻrganing» (learn havolasi: #chal-…, #djmaktab-…, #uskuna-…, #ustaxona); darsdan «↩ Topshiriqqa qaytish» (oʻsha topshiriqdan davom), dars sahifalarida «🎯 Topshiriqqa oʻtish». Muharrirda yangi turlar va havola maydoni; AI generator va ertakchi izohi yangi turlarni biladi. | ✅ |
| 18a | **Milliy cholgʻular uslubidagi kuylar va «Yangi kuy yaratishni oʻrganamiz»**: 18 ta yangi oʻzbekona kuy (ilova uchun yozilgan) — torli (rubob, dutor, tanbur, chang), puflama (nay, qoʻshnay, surnay) va kamonli (sato, gʻijjak) cholgʻular uchun 6 tadan; bu cholgʻularda darslar 36 taga yetdi. #kuyyarat — 8 ta bastakorlik darsi (pentatonika, tonika, savol-javob, kuy chizigʻi, naqsh, ritm, doira usuli va bezak, 16 notali kuy → «Mening kuylarim» / Bastakor). Bastakorga sato qoʻshildi. YouTube yozuvlari va mualliflik asarlari ishlatilmadi (mualliflik huquqi va YouTube shartlari). | ✅ |
| 18b | **Yoʻlboshchi qahramonlar — Barchinoy va Alpomish** («Alpomish» dostoni qahramonlari bolalar qiyofasida, SVG; src/lib/guideart.js): birinchi kirishda «Kim bilan sayohat qilasan?» tanlovi (qizlar — Barchinoy, doira; oʻgʻil bolalar — Alpomish, doʻmbira; localStorage mq-guide), keyin har bir sahifada pastki burchakda qahramon nima qilish va nimani oʻrganishni emotsiya bilan (quvonch, hayrat, oʻylash, maqtash, dalda, raqs) ovoz chiqarib aytadi (src/game/companion.js, matnlar src/game/guidetext.js); boʻlimlardagi umumiy soʻzlovchi va «Suhbat» ham tanlangan qahramon (qahramon kaliti «guide»); bekat va ertak qahramonlari oʻzgarmaydi. AI suhbatda har qahramonning oʻz feʼli (HER.p). **Pilot uchun:** metodikada «yoʻlboshchi qahramon» sifatida koʻrsatilsin (pilot 2027-01-04 dan boshlanadi). | ✅ |
| 18c | **Qahramonlarning oʻzbekcha ovozi** (Gemini TTS): ovoz paketi public/voice (scripts/gen-voice.mjs, `npm run voice`; Barchinoy — «Leda», Alpomish — «Puck», bekat qahramonlari — oʻz ovozlari; kalit «ovoz+matn», _shared/voicekey.js), brauzer avval paketdan oʻynaydi (voice.js «cloud» provayderi), soʻng — brauzer ovozi. Edge Function «tts» (Gemini + Storage «tts» keshi, alohida kunlik limit tts_consume, migratsiya 20261226000000_tts.sql) tayyor, lekin **bepul tarifda oʻchiq** (TTS_PROVIDER=off): Gemini bepul tarifi har TTS modeliga kuniga 10 ta soʻrov beradi. Hozir paketda 38 / 514 gap (asosiy sahifalar). Toʻlov yoqilsa — toʻliq paket ≈ 1–2 $, keyin tts funksiyasi yoqiladi. | ⏳ |
| 18d | **AI hamma boʻlimda va har boʻlimda boshqacha gap**: yoʻlboshchi matnlari qaytadan yozildi (147 sahifa × 2 qahramon, takrorsiz; test tekshiradi), kuy darslari kuyning oʻzi haqida; «Suhbat» har sahifada — salomi, savollari va AI konteksti shu boʻlimga oid (src/game/places.js), mehmon va AI band paytida tayyor javoblar; AI zaxira modellari (_shared/llm.js chatWithFallback: bola suhbatida tez modellar birinchi); ovoz Gemini Live orqali (_shared/livetts.js), «tts» funksiyasi yoqilgan, AI javobi ovozi umumiy keshga yozilmaydi. | ✅ |
| 18e | **Yangi dizayn va jonli qahramonlar** («redesign» tarmogʻi): «Musiqa Olami» logotipi, milliy meʼmorchilik (milliy.js, milliy.css); fotosuratdan kesilgan Barchinoy va Alpomish 50 ta cholgʻu + 6 DJ uskunasini chaladi, musiqaga raqsga tushadi (src/lib/stage, `npm run heroes:rig`). Eski koʻrinish: backup-eski-dizayn-2026-12-27. | ⏳ |

## Keyingi bosqichlar (kelishilgan tartibda)

> **Muhim:** pilot boshlangach oʻyinni katta oʻzgartirmaslik kerak — aks holda tajriba guruhi pilot davomida har xil oʻyin bilan shugʻullangan boʻlib chiqadi va natijalarni solishtirish buziladi. Katta yangiliklar pilotdan **oldin** yoki **keyin** chiqariladi (yoki pilot vaqtida faqat alohida, sinov rejimida yoqiladi).

### 6b. Realistik qahramonlar

- Barcha qahramonlar (Aziza, Zumrad, Dehqon bobo, Ali bobo, chol, usta) yangidan, realistikroq koʻrinishda.
- Gapirganda ogʻiz ovozga mos harakatlanadi, koʻz qisadi, quvonadi, qoʻl silkitadi. Jonlantirish mexanizmi 6a bosqichida tayyorlangan, yangi rasmlar shunga ulanadi.
- **Kerak boʻladi — rasmlar.** Har bir qahramon uchun bir xil oʻlcham va holatda, fonsiz (PNG) rasmlar toʻplami:
  - asosiy rasm: koʻzlar ochiq, ogʻiz yopiq;
  - koʻzlar yumuq;
  - 3 xil ochiq ogʻiz: kichik, katta va «o» shakli;
  - quvonch holati.

  Rasmlarni rassom chizishi yoki AI rasm vositasida yaratish mumkin. Har bir rasmda qahramon bir xil turishi kerak, faqat yuz qismi oʻzgaradi. Batafsil koʻrsatma alohida beriladi.

### 7. «Uskunalar» boʻlimi — ✅ bajarildi (11–14-qatorlar)

- 14 ta milliy va 36 ta zamonaviy cholgʻu, 6 ta DJ uskunasi; haqiqiy suratlar, ochiq litsenziyali haqiqiy ovoz yozuvlari (VSCO 2 CE, Freesound CC0, Wikimedia Commons), toʻliq diapazon.
- Haligacha sintez ovozida: rubob, qoʻshnay, sato, qayroq (ochiq litsenziyali sifatli yozuv topilmadi). Tadqiqotchi yozib bersa, `public/samples/README.md` boʻyicha ulanadi.

### 19. Pilotdan oldingi yakuniy tekshiruv — ⏳ hozir bajarilmoqda (2026-12-23)

- Pedagog qoʻllanmasiga 14–18-qatorlardagi yangi boʻlimlar qoʻshildi (Chalishni oʻrganamiz, DJ maktabi, Ustaxona, zamonaviy sayohatlar, shartli oʻyinlar).
- Butun ilovaning regressiya sinovi (barcha `ui-*` skriptlari), jonli saytdagi barcha sahifalar, yuklanish tezligi va maxsus imkoniyatlar (axe) tekshiruvi.
- Pilot uchun qaror (tadqiqotchiniki): tajriba guruhi faqat asosiy xaritani oʻynaydimi yoki qoʻshimcha sayohatlar ham ochiq qoladimi (Sozlamalar → «Qoʻshimcha sayohatlar bolalarga koʻrinsin»).

### 8. «Oʻrganish» boʻlimi — ✅ bajarildi

- Pedagog yoki administrator **mavzular** tuzadi va tahrirlaydi (mavzuni faqat uni tuzgan pedagog yoki administrator oʻzgartira oladi).
- Har bir mavzuga **fayllar** (rasm, PDF, video), **musiqa** (audio) va **notalar** biriktiriladi.
- **AI qiziqarli maʼlumotlar** tayyorlaydi; pedagog ularni koʻrib chiqib, tasdiqlaydi.
- **AI bilan chat-muhokama** mavzu boʻyicha; bola savol beradi, qahramon javob beradi.
- **AI izohlar:** mavzu, musiqa yoki nota boʻyicha tushuntirishlar.

### 9. Beshta yangi sayohat — ✅ bajarildi

- 5 ta yangi xarita, har birida 5 tadan bekat (jami 25), oʻz qahramoni, osmoni va manzarasi bor: **Maqomlar saroyi** (Ali bobo), **Xalq qoʻshiqlari qishlogʻi** (Zumrad), **Cholgʻular vodiysi** (Usta), **Bayram kuylari** (Dehqon bobo), **Raqs va ritm oroli** (Bogʻbon).
- Xaritalar orasida «Sayohatlar» kartochkasi orqali oʻtiladi; har birining mozaikasi, mukofoti va unvoni alohida («Maqom bilimdoni», «Ritm ustasi» va h.k.).
- 3 ta yangi oʻyin turi: **«Qaysi cholgʻu?»** (11 ta cholgʻu ovozini rasmdan tanish), **«Kuyni takrorla»** (aks-sado: tinglab, rangli tugmalarda chalish), **«Notani top»** (nota yoʻlidagi nota nomini topish).
- Administrator bekatlarni sayohat boʻyicha koʻradi, yangi bekatni istalgan sayohatga qoʻshadi yoki koʻchiradi, yangi oʻyin turlarini tahrirlaydi.
- **Tadqiqot uchun:** natija koʻrsatkichlari (mezonlar M1–M5, oʻtilgan bekatlar, oʻrtacha natija, AI hisobotlari) faqat asosiy xaritani hisoblaydi; qoʻshimcha sayohatlar «Statistika»da alohida kartochkada koʻrsatiladi. Oʻyin vaqti, faol kunlar va pilotdagi «tajriba sifati» esa barcha sayohatlardagi urinishlardan olinadi — bu bolaning oʻyindagi umumiy shugʻullanishi (Excel «Izoh» varagʻida ham shunday yozilgan).
- **Pilot uchun kalit:** administrator paneli → «Sozlamalar» → «Qoʻshimcha sayohatlar bolalarga koʻrinsin» belgisini olib tashlasa, bolalar faqat asosiy xaritani koʻradi (natijalar oʻchmaydi, keyin yana yoqish mumkin). Shuning uchun yangi sayohatlar pilot natijalarini buzmaydi (lekin pilot davomida ularni ochib qoʻyish-qoʻymaslikni pedagoglar bilan kelishing: ular ham bolaga qoʻshimcha mashgʻulot beradi).

### Pilot va dissertatsiya bilan bogʻliq (doimiy)

**Holat (2026-12-21):** pilot rejasi bulutga saqlangan — **04.01.2027 – 28.02.2027** (8 hafta): aniqlovchi diagnostika 04.01, oraliq 01.02, nazorat 26.02; tajriba guruhida haftasiga kamida 2 kun oʻyin. Sanalarni administrator paneli → Tadqiqot → «Pilot rejasi» → «Sanalarni oʻzgartirish» orqali oʻzgartirish mumkin. Namuna sifatida kiritilgan (haqiqiysiga almashtirish kerak): tadqiqotchi «Tadqiqotchi F.I.Sh. (namuna)», tel. «+998 00 000 00 00» (Pilot rejasi → «Sanalarni oʻzgartirish»); «Dutor» — tajriba guruhi; «Nazorat guruhi (namuna)» — nazorat guruhi, bolasiz (Guruhlar boʻlimida nomini oʻzgartirish, Tadqiqot → 1-jadvalda guruh turini almashtirish mumkin). Hali qilinmagan: bolalar roʻyxati, pedagoglarni roʻyxatdan oʻtkazish, rozilik xatlari.

- Pilot sanalarini kiritish, guruhlarni tajriba va nazorat guruhiga ajratish, rozilik xatlari, aniqlovchi diagnostika (tadqiqotchi va pedagoglar).
- Dissertatsiyadagi diagnostika mezonlari va baholash shkalasini bayonnomaga kiritish (mezonlar kelgach).
- Pilot davomida chiqqan xatolarni tuzatish va pedagoglar taklifi boʻyicha yaxshilashlar.
