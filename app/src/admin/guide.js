// «Qoʻllanma» boʻlimi: pedagog (va administrator) uchun bosqichma-bosqich koʻrsatma.
// Panelda oʻqiladi va «Chop etish» bilan qogʻozga chiqariladi.
// Matnlar panel va oʻyindagi haqiqiy tugma/boʻlim nomlariga mos boʻlishi kerak — ularni oʻzgartirsangiz, shu yerni ham yangilang.

import { page } from '../lib/util.js';
const url = name => `<b class="gd-url">${location.origin}${page(name)}</b>`;
const step = (n, title, body) => `<section class="gd-step"><h3><span class="gd-n">${n}</span>${title}</h3>${body}</section>`;
const ul = items => `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
const b = s => `<b>«${s}»</b>`;

function guideHtml(admin) {
  const parts = [
    step(1, 'Roʻyxatdan oʻtish', ul([
      `Pedagog panelini oching: ${url('admin.html')} va ${b('Roʻyxatdan oʻtish')}ni tanlang: ism-familiya, email va kamida 8 belgili parol.`,
      'Emailga kelgan havolani bosib, manzilni tasdiqlang.',
      'Yangi hisob administrator (tadqiqotchi) tasdiqlaguncha kutish holatida turadi. Tasdiqlangach, panelga kira olasiz.'
    ])),
    step(2, 'Guruh va bolalarni qoʻshish', ul([
      `${b('Guruhlar va bolalar')} boʻlimida guruh yarating. Har bir guruhga 6 belgili <b>guruh kodi</b> beriladi.`,
      `Bolalarni bittadan yoki ${b('Roʻyxat bilan qoʻshish')} orqali bir yoʻla qoʻshing (har qatorda bitta ism). Har bir bolaga oʻz rasmi (belgisi) beriladi.`,
      `${b('Parol')} — bola uchun 4 ta rasmdan iborat parol (ixtiyoriy). Kichik bolalar uchun parolsiz qoldirish ham mumkin.`,
      `${b('Chop etish varagʻi')} — har bir bola uchun kartochka: guruh kodi, bolaning rasmi va ota-ona kodi. Kesib, bolalarga yoki ota-onalarga bering.`
    ])),
    step(3, 'Bola oʻyinga qanday kiradi', ul([
      `Planshet yoki kompyuterda oʻyinni oching: ${url('')}, yuqoridagi ${b('Oʻyinchi')} tugmasini bosing.`,
      'Guruh kodini kiriting, roʻyxatdan bolaning rasmini tanlang va (boʻlsa) rasmli parolni bosing.',
      `Bitta qurilmada bolalar navbat bilan oʻynasa, har safar ${b('Oʻyinchi')} orqali almashtiring. Pedagog oʻzi ham panelda ${b('Oʻyinga kiritish')} tugmasi bilan bola nomidan oʻynatishi mumkin.`,
      '«Mehmon» rejimidagi natijalar faqat shu qurilmada qoladi va tadqiqotga kirmaydi — bolalar albatta oʻz nomi bilan kirsin.',
      'Internet uzilsa ham oʻyin davom etadi: natijalar qurilmada saqlanadi va internet qaytganda oʻzi yuboriladi.'
    ])),
    step(4, 'Oʻyinda nimalar bor', ul([
      '<b>Yoʻlboshchi qahramon</b> — oʻyin birinchi ochilganda «Kim bilan sayohat qilasan?» oynasi chiqadi: qizlar <b>Barchinoy</b>ni (doira chaladi), oʻgʻil bolalar <b>Alpomish</b>ni (doʻmbira chaladi) tanlaydi — ikkalasi ham «Alpomish» dostoni qahramonlari, bolalar qiyofasida. Tanlangan qahramon pastki chap burchakda turadi va har bir sahifada (xarita, cholgʻular, darslar, ustaxona…) nima qilish va nimani oʻrganishni emotsiya bilan (quvonch, hayrat, oʻylash, maqtash, dalda, raqs) ovoz chiqarib aytib beradi; boʻlimlardagi tushuntirishlar va «Suhbat» ham shu qahramon nomidan. Qahramonni bosish — gapni qayta eshitish; «🔇 Jim» — ovozni oʻchirish; «⇄ Qahramon» — almashtirish. Tanlov shu qurilmada eslab qolinadi: bitta planshetda bolalar navbat bilan oʻynasa, har bola «⇄ Qahramon» bilan oʻzinikini tanlashi mumkin.',
      '<b>Jonli sahna</b> — cholgʻu sahifalari, chalish darslari, qoʻshimcha sayohatlar, Ustaxona va topshiriqlarda Barchinoy bilan Alpomish koʻrinadi: musiqa chalinsa raqsga tushadi, cholgʻu ovozi chiqsa oʻsha cholgʻuni «chaladi». Qahramonni bosish — oʻzi yakka chalib beradi; «▶ Chalib ber» / «▶ Raqs kuyi»; «👫 Birga» yoki «🔁 Navbat bilan». «Ovozidan top» topshiriqlarida ular cholgʻuni koʻrsatmaydi, faqat raqsga tushadi.',
      `<b>Sayohat</b> — asosiy xarita («Musiqiy ertaklar olami»): bekatlar, qahramonlar, topshiriqlar, yulduzlar va mozaika. Tadqiqot natijalari aynan shu xaritadan olinadi.`,
      '<b>Qoʻshimcha sayohatlar</b> — Maqomlar saroyi, Xalq qoʻshiqlari qishlogʻi, Cholgʻular vodiysi, Bayram kuylari, Raqs va ritm oroli, shuningdek zamonaviy sayohatlar: Kosmik musiqa stansiyasi, Simfonik orkestr shahri, Yulduzlar sahnasi. Ularni administrator yopib qoʻyishi mumkin.',
      '<b>Shartli oʻyinlar</b> (zamonaviy sayohatlarda): «Qaysi biri?» (baland/past, tez/sekin, kuchli, uzun), «Zarbni ushla» (metronom bilan), «Kuyni chal» (darsdagi kuy), «Blits» (vaqt bilan cholgʻu topish). Har birida 🎯 <b>shart</b> yozilgan (masalan, «kamida 3 tasini toping»); bajarilmasa, bola qayta urinadi. 📘 <b>«Avval oʻrganing»</b> tugmasi tegishli darsga olib boradi, darsdan «↩ Topshiriqqa qaytish» bilan oʻsha topshiriqqa qaytiladi.',
      '<b>Uskunalar</b> — uch boʻlim: <b>milliy cholgʻular</b> (14 ta), <b>zamonaviy cholgʻular</b> (36 ta) va <b>DJ va elektron uskunalar</b> (6 ta: DJ pulti, vinil pleyer, DJ mikser, sempler, drum-mashina, launchpad — haqiqiysidek ishlaydi). Har bir cholgʻuning haqiqiy surati, chizmasi, oʻz ovozi va 3 ta namuna kuyi/ritmi bor; bola uni ekranda chaladi. Oʻyinlar: «Qaysi milliy cholgʻu?», «Qaysi zamonaviy cholgʻu?», «Milliymi yoki zamonaviymi?», shuningdek «Bastakor» (nota yoʻlida kuy tuzish) va kichkintoylar uchun «Loop studiyasi».',
      '<b>Oʻrganish</b> — 7 ta boʻlim (Tinglaymiz, Kuylaymiz, Ritm va harakat, Cholgʻular olami, Musiqa savodi, Ijod qilamiz, Musiqa va madaniyat) va ulardagi tayyor mavzular, shuningdek siz tuzgan mavzular.',
      '<b>Chalishni oʻrganamiz</b> (Oʻrganish → katta karta yoki cholgʻu sahifasidagi «🎓 Chalishni oʻrganish») — har bir cholgʻuda 30 ta dars (milliy kuy cholgʻularida 36 ta: rubob, dutor, tanbur, chang; nay, qoʻshnay, surnay; sato, gʻijjak — har biriga oʻz uslubidagi 6 ta kuy), 3 darajada: «Tingla», «Qadamma-qadam» (yonib turgan notani bosish) va «Birga chal» (metronom bilan). Yulduzlar shu qurilmada saqlanadi. Kuylar — xalq va klassik meros hamda ilova uchun yozilgan oʻzbekona kuylar.',
      '<b>Yangi kuy yaratishni oʻrganamiz</b> (#kuyyarat; Oʻrganish va «Chalishni oʻrganamiz» sahifalarida) — 8 ta bastakorlik darsi: beshta sehrli nota (pentatonika), kuyning uyi (tonika), savol-javob, tepalik (kuy chizigʻi), naqsh A-A-B-A, ritm, oʻzbekona usul (doira + bezak) va 16 notali birinchi kuy. Bola kataklarga nota qoʻyadi, ilova qoidani tekshirib maslahat beradi; kuyni rubob, qoʻshnay, sato va boshqa milliy cholgʻular chaladi. Oxirgi darsdagi kuy «Mening kuylarim»ga saqlanadi yoki Bastakorda ochiladi.',
      '<b>DJ maktabi</b> — haqiqiy DJ pultida 13 ta bosqichma-bosqich dars (trek yuklash, krossfeyder, tempo, SYNC, EQ, halqa, effektlar, birinchi miks) va 20 ta zamonaviy trek.',
      '<b>Musiqa ustaxonasi</b> — erkin ijod: kuy yasash kataklari, cholgʻular sahnasi, 🎙 Ovoz laboratoriyasi (bola oʻz ovozini yozib, effektlar bilan tinglaydi va «ovoz pianinosi»da chaladi; yozuv hech qayerga yuborilmaydi), 🎼 Orkestr dirijyori va 🎲 Sehrli zar (tasodifiy kuy yaratish).',
      '<b>Suhbat</b> — har bir boʻlimda ochiq va shu boʻlim haqida boshlanadi. Guruh kodi bilan kirgan bola AI bilan erkin gaplashadi (mikrofon, tugmalar yoki yozib; bu suhbatlar sizga koʻrinadi), mehmon rejimida qahramon tayyor javoblardan gapiradi: boʻlim haqida, qiziq maʼlumot, topishmoqlar, cholgʻular va musiqa soʻzlari.'
    ])),
    step(5, 'Bolalarni kuzatish', ul([
      `${b('Statistika')} — guruh boʻyicha umumiy natijalar, eng qiyin topshiriqlar, faollik.`,
      `${b('Nazorat')} — kim qachon qaysi bekatni oʻtgani.`,
      `${b('Murabbiy')} — ogohlantirishlar (masalan, «3 kundan beri kirmagan», «qiynalyapti»), mezonlar dinamikasi va bolalarning qahramon bilan suhbatlari.`,
      `${b('Baholash')} — har bir bolani etnomadaniy rivojlanishning 5 mezoni boʻyicha baholash (1 — boshlangʻich, 2 — oʻrta, 3 — yuqori). Bu baho ota-onaga ham koʻrinadi.`
    ])),
    step(6, 'Ota-onalar', ul([
      `Ota-ona kabinetida (${url('ota-ona.html')}) roʻyxatdan oʻtadi va siz bergan 8 belgili ${b('Ota-ona kodi')} bilan farzandini ulaydi.`,
      'Ota-ona faqat oʻz farzandining natijalari, sizning bahoingiz va izohingizni koʻradi; uyda farzandi bilan oʻynashi ham mumkin.'
    ])),
    step(7, 'Pilot sinov (tadqiqot)', ul([
      `${b('Tadqiqot')} boʻlimida har bir guruhni <b>tajriba</b> yoki <b>nazorat</b> guruhi deb belgilang. Tajriba guruhi oʻyin bilan shugʻullanadi, nazorat guruhi odatdagi mashgʻulotlarda qoladi.`,
      `${b('Rozilik xatlari')} — har bir bola uchun ota-ona roziligi varagʻi. Pilotdan <b>oldin</b> tarqatib, imzolatib oling.`,
      `Diagnostika uch bosqichda: <b>aniqlovchi</b> (boshida), <b>oraliq</b> va <b>nazorat</b> (oxirida). ${b('Tez baholash')} bilan butun guruhni bitta jadvalda baholash qulay.`,
      `Kuzatuv bayonnomasini ${b('Boʻsh blank (chop etish)')} bilan qogʻozda toʻldirib, keyin panelga kiriting. Bayonnoma oxirida «Baholash mezonlari va shkalasi» sahifasi bor: har bir mezon qanday tekshirilishi va 1, 2, 3 ball qachon qoʻyilishi yozilgan. «Tez baholash» jadvalida M1–M5 ustiga sichqonchani olib borsangiz ham shu tavsif chiqadi.`,
      '«Pilot rejasi» kartochkasi joriy haftani, keyingi diagnostika kunini va tajriba guruhi bolalari haftasiga yetarlicha oʻynayotganini koʻrsatadi.',
      '<b>Muhim:</b> pilot davomida oʻyin sharoitini oʻzgartirmang (bekatlarni qoʻshmang yoki oʻchirmang). Nazorat guruhi bolalari oʻyinni oʻynamasligi kerak.'
    ])),
    step(8, 'Oʻrganish: boʻlimlar va mavzular', ul([
      `${b('Oʻrganish')} boʻlimida mavzular 7 ta boʻlimga ajratilgan. Har bir boʻlim xalqaro standartlar (AQSh NCAS, Buyuk Britaniya EYFS), Kodály, Orff va Dalcroze yondashuvlari hamda «Ilk qadam» dasturiga tayanadi.`,
      '<b>Tayyor mavzular</b> avtomatik qoʻshilgan: qahramon hikoyasi, «Bilasizmi?» faktlari, nota mashqlari, «Mashq qilamiz» tugmalari (oʻyindagi mashqqa olib boradi) va siz uchun dars rejasi (maqsad, mashgʻulot bosqichlari, savollar, kuzatish mezoni). «Koʻrish» tugmasi bilan oching.',
      'Oʻz mavzuingizni yarating, boʻlimini tanlang, matn yozing va fayl yuklang (rasm, audio, video, PDF — 20 MB gacha). «Mashq havolasi» bilan mavzuni oʻyindagi mashqqa bogʻlang.',
      'Notalarni soʻz bilan yozing (masalan: <i>Do Re Mi - | Fa Sol</i>) — ular nota yoʻlida koʻrinadi va chalinadi.',
      '✨ tugmalari bilan AI qiziqarli maʼlumotlar va izohlar tayyorlaydi; ularni oʻqib, keraklisini saqlaysiz. Mavzuni «Faol» qilsangiz, bolalarga koʻrinadi.'
    ]))
  ];
  if (admin) parts.push(step(9, 'Administrator uchun', ul([
    `${b('Foydalanuvchilar')} — yangi pedagoglarni tasdiqlash, bloklash, rolini oʻzgartirish.`,
    `${b('Bekatlar')} — bekatlarni sayohatlar boʻyicha tahrirlash, yangi bekat va topshiriqlar (AI yordamida ham). Har bir topshiriqqa «Avval oʻrganing» havolasini qoʻshish mumkin (masalan, <i>#chal-fortepiano-yulduzcha</i>, <i>#djmaktab-5</i>, <i>#uskuna-doira</i>); shartli oʻyinlarda shartni (savollar soni, kerakli toʻgʻri javoblar, xatolar chegarasi) shu yerda oʻzgartirasiz.`,
    `${b('Sozlamalar')} — bekatlarni tartib bilan ochish, qoʻshimcha sayohatlarni yopish, Azizaning salomi, namunaviy bekatlarni tiklash va <b>zaxira nusxa</b> (pilot davomida haftasiga bir marta oling).`,
    `${b('Tadqiqot')} → «Pilot rejasi» — pilot va diagnostika sanalarini, tadqiqotchi ismi va telefonini kiritish (rozilik xatida chiqadi; telefonni faqat pedagoglar koʻradi). Birinchi marta ochilganda sanalar taklif sifatida toʻldirilgan boʻladi. Natijalar Excel faylga dissertatsiya jadvallari koʻrinishida yuklanadi.`
  ])));
  parts.push(`<section class="gd-step gd-faq"><h3>Tez-tez soʻraladigan savollar</h3>${ul([
    '<b>Bola rasmli parolni unutdi.</b> «Guruhlar va bolalar» → bolaning qatoridagi «Parol» — yangisini qoʻying yoki olib tashlang.',
    '<b>Guruh kodi begonaga tarqalib ketdi.</b> Guruh kartochkasidagi «Yangi kod» tugmasini bosing; eski kod ishlamay qoladi.',
    '<b>Natija koʻrinmayapti.</b> Bola oʻz nomi bilan kirganini tekshiring (mehmon emas). Internet boʻlmagan boʻlsa, «Oʻyinchi» tugmasida ⏳ belgisi turadi — internet qaytgach natija oʻzi yuboriladi. Panelda «↻ Yangilash»ni bosing.',
    '<b>Ovoz chiqmayapti.</b> Qurilma ovozini va brauzer ruxsatini tekshiring; oʻyindagi «Ovoz» tugmasi qahramonning gapirishini yoqadi. Qahramonlar oʻzbekcha ovozi oldindan yozib olingan (Barchinoy va Alpomishning asosiy sahifalardagi gaplari); hali yozilmagan gaplar faqat matn boʻlib chiqadi yoki qurilmada oʻzbekcha/turkcha ovoz boʻlsa, shu ovozda oʻqiladi. AI suhbat javobi avval matn boʻlib chiqadi, ovozi taxminan 10 soniyadan keyin eshitiladi. Sahifa ochilgach birinchi marta ekranni bosish kerak — brauzer ovozni faqat shundan keyin ruxsat beradi.',
    '<b>Ovoz laboratoriyasi yozmayapti.</b> Brauzer mikrofonga ruxsat soʻraydi — «Ruxsat berish»ni bosing. Rad etilgan boʻlsa, manzil satridagi qulf belgisi orqali mikrofonni yoqing.',
    '<b>Pilot paytida qoʻshimcha sayohatlar kerakmi?</b> Tadqiqot natijalari faqat asosiy xaritadan olinadi. Tajriba guruhi faqat asosiy xaritani oʻynashi kerak boʻlsa, administrator «Sozlamalar»da qoʻshimcha sayohatlarni yopadi; «Uskunalar», «Oʻrganish» va «Ustaxona» ochiq qoladi.'
  ])}</section>`);
  return `<div class="gd">${parts.join('')}</div>`;
}

export function aGuide(admin) {
  return `<div class="row" style="justify-content:space-between;margin-bottom:12px"><p class="mut" style="margin:0">Pilotni oʻtkazadigan pedagoglar uchun qisqa koʻrsatma. Chop etib, guruhda saqlab qoʻyish mumkin.</p><button class="btn tq sm" data-act="guidePrint">Chop etish</button></div>
  <div class="card">${guideHtml(admin)}</div>`;
}
export const guidePrintHtml = admin => `<div class="gd-print"><h1>Musiqiy ertaklar olamiga sayohat — pedagog qoʻllanmasi</h1>${guideHtml(admin)}</div>`;
