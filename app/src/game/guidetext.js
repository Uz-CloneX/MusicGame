// Yoʻlboshchi qahramon har bir sahifada nima deydi: emotsiya + matn.
// Har bir sahifaning OʻZ gapi bor (qolipdan yasalmaydi): SAY[sahifa] = [emotsiya, Barchinoy, Alpomish].
// quiet — sahifaning oʻzi gapiradi (bekat, mavzu, dars qadamlari): yoʻlboshchi matnni koʻrsatadi, lekin ovoz chiqarmaydi.
import { MAPS, HER } from '../lib/content.js';
import { INST } from '../lib/instruments.js';
import { lessonsFor, SONGS, SONG, RHYTHMS_M, RHYTHMS_Z } from '../lib/songs.js';

export const EMOS = ['joy', 'wow', 'think', 'praise', 'cheer', 'dance'];

export const GREET = {
  barchin: 'Salom! Men Barchinoyman. Doiram bilan seni musiqiy sayohatga olib boraman. Har bir sahifada nima qilishni aytib turaman.',
  alpomish: 'Salom, doʻstim! Men Alpomishman. Doʻmbiram bilan har bir sahifada senga yoʻl koʻrsataman. Botirlar qoʻrqmaydi — ketdik!'
};
export const BYE = { // almashtirilganda
  barchin: 'Endi men, Barchinoy, sen bilanman!', alpomish: 'Endi men, Alpomish, sen bilanman!'
};

const SAY = {
  xarita: ['wow', 'Voy, qara, ertaklar olamining xaritasi ochildi! Har bir doira ichida bitta ertak yashaydi. Birinchisini bos, sandiqda nima borligini bilib olamiz!',
    'Otlarni egarla, safar boshlanadi! Yoʻlimizda oltita ertak bor. Har bekatda topshiriqni yengsang, yulduz seniki boʻladi.'],
  'xarita-maqom': ['think', 'Tss, sekin yur, biz saroydamiz. Bu yerda bobolarimizdan qolgan maqomlar yangraydi. Ularni koʻzingni yumib tinglab koʻr!',
    'Mana saroy darvozasi! Maqom — uzoq yoʻlga oʻxshagan salobatli kuy. Shoshilmasdan tinglagan botir uning sirini topadi.'],
  'xarita-qoshiq': ['joy', 'Qishloqqa keldik, buvijonlar qoʻshiq aytyapti! Alla, lapar, yalla — hammasini shu yerda eshitamiz. Sen ham joʻr boʻl!',
    'Eshityapsanmi, dalada qoʻshiq aytishyapti! Xalq qoʻshigʻini hech kim yozib qoʻymagan, u ogʻizdan ogʻizga oʻtib kelgan.'],
  'xarita-cholgu': ['think', 'Vodiyda cholgʻular yashirinib olibdi! Birini koʻrmaysan, faqat ovozini eshitasan. Qulogʻingni ding qil!',
    'Bu vodiyda har bir togʻ boshqacha aks-sado beradi. Dutormi yo gʻijjakmi? Ovozidan taniganni usta deydilar!'],
  'xarita-bayram': ['dance', 'Bayram boshlandi! Navroʻz, toʻy, sayil — har biriga oʻz kuyi bor. Yangi doʻppingni kiy, ketdik!',
    'Karnay chalindi, demak bayram! Bugun qaysi kuy toʻyga, qaysi biri Navroʻzga yarashishini topamiz.'],
  'xarita-raqs': ['dance', 'Orolga yetib keldik, bu yerda hamma raqsga tushadi! Avval ritmni qarsak bilan ushla, keyin qoʻllaringni qush qanotidek yoz.',
    'Oyogʻing ostida yer ham doʻpillaydi, sezyapsanmi? Ritm — musiqaning yuragi. Depsinib, uni topib koʻramiz!'],
  'xarita-kosmos': ['wow', 'Uch, ikki, bir — uchdik! Koinotda tovushlar goh baland, goh past suzib yuradi. Farqini topsang, yulduz yonadi.',
    'Kosmik kema tayyor, kapitan! Bu yerda oʻyinlarning sharti bor. Avval shartni eshit, keyin tugmani bos.'],
  'xarita-orkestr': ['think', 'Shahar toʻla sozanda! Skripkalar oldinda, barabanlar orqada oʻtiradi. Kim qaysi cholgʻuni chalishini bilib olamiz.',
    'Dirijyor tayoqchasini koʻtardi, hamma jim boʻldi. Orkestrda bitta odam shoshilsa ham kuy buziladi. Diqqat bilan ishlaymiz!'],
  'xarita-sahna': ['joy', 'Parda ochildi, chiroqlar senga qarab turibdi! Bugun sen artistsan. Kuyni oʻrgan, chal va taʼzim qil!',
    'Sahnaga chiqish uchun ham jasorat kerak, botir! Har bekatda bittadan nomer tayyorlaymiz, oxirida katta konsert boʻladi.'],
  mukofot: ['praise', 'Mana, mozaikang yigʻildi! Har bir boʻlagini oʻzing topding. Uni oyingga ham koʻrsat!',
    'Safar tugadi, gʻalaba seniki! Bu mukofotni kuch bilan emas, quloq va sabr bilan yutding.'],
  'mukofot-maqom': ['praise', 'Saroy sovgʻasi seniki boʻldi! Endi maqomni eshitsang, darrov taniysan.', 'Maqom saroyidan yuzing yorugʻ chiqding! Bunday sabrli tinglovchini bobolar ham maqtardi.'],
  'mukofot-qoshiq': ['praise', 'Qishloqdagi hamma qoʻshiqni bilib olding! Bittasini kechqurun oilangga aytib ber.', 'Xalq qoʻshiqlari endi sening xazinangda! Uni doʻstlaringga ham ulash.'],
  'mukofot-cholgu': ['praise', 'Yashiringan cholgʻularning hammasini topding! Quloqlaring juda ziyrak ekan.', 'Vodiyni kezib chiqding, cholgʻular endi senga doʻst! Ovozidan taniydigan boʻlding.'],
  'mukofot-bayram': ['praise', 'Bayram dasturxoniday toʻla mukofot! Kuylarni bayramiga moslashtira olding.', 'Karnaylar senga atab chalinyapti! Bayram kuylarini bittalab topib chiqding.'],
  'mukofot-raqs': ['praise', 'Orolning eng yaxshi raqqosi — sen! Ritmni hech yoʻqotmading.', 'Depsinishing yerni titratdi! Ritm orolining botiri degan nom senga yarashadi.'],
  'mukofot-kosmos': ['praise', 'Yulduzlar senga koʻz qisyapti! Koinot tovushlarini ajrata olding.', 'Kema yerga eson-omon qoʻndi, kapitan! Hamma shartni bajarding.'],
  'mukofot-orkestr': ['praise', 'Butun orkestr oʻrnidan turib, senga qarsak chalyapti!', 'Dirijyor qoʻlingni siqdi! Orkestr shahrida endi seni hamma taniydi.'],
  'mukofot-sahna': ['praise', 'Gullar, qarsaklar, yulduzlar — hammasi senga! Konsert ajoyib oʻtdi.', 'Sahnadan qoʻrqmading, oxirigacha chalding! Haqiqiy artist shunday boʻladi.'],

  uskunalar: ['wow', 'Bu xonada uchta eshik bor: birida milliy cholgʻular, birida zamonaviylari, uchinchisida DJ uskunalari. Qaysi eshikni ochamiz?',
    'Qurol-aslaha emas, cholgʻular ombori bu! Hammasini ushlab, chalib koʻrish mumkin. Avval qaysi boʻlimga kiramiz?'],
  'uskunalar-milliy': ['joy', 'Bu cholgʻularni buvamning buvasi ham chalgan! Oʻn toʻrttasi ham senga intiq. Mening doiramni ham shu yerdan topasan.',
    'Yogʻoch, teri, qamish, mis — bobolarimiz shulardan ovoz yasagan. Rasmni bos, yogʻoch qanday kuylashini eshitasan.'],
  'uskunalar-zamonaviy': ['wow', 'Dunyoning turli burchagidan oʻttiz oltita cholgʻu mehmonga kelibdi! Kattasi ham, choʻntakka sigʻadigani ham bor.',
    'Uzoq yurtlarning cholgʻulari bilan tanishamiz! Birini torlaridan, birini klavishlaridan, birini quvuridan taniysan.'],
  'uskunalar-oyin': ['think', 'Bekinmachoq oʻynaymiz! Milliy cholgʻu yashirinib ovoz beradi, sen esa rasmini topasan.',
    'Ovoz keldi, egasi koʻrinmaydi! Dutorning izidan borasanmi yoki nayning? Javobni rasmlardan tanla.'],
  'uskunalar-oyin-z': ['think', 'Endi zamonaviy cholgʻular bekinadi! Skripkami, truba? Tovushi yumshoqmi yoki jarangdormi — shunga qara.',
    'Bu safar topishmoq qiyinroq, dunyo cholgʻularidan! Avval oʻyla: urib chalindimi, puflabmi yoki chertib?'],
  'uskunalar-farq': ['think', 'Ikkita savatimiz bor: biriga milliy, biriga zamonaviy cholgʻularni solamiz. Ovozini eshit-da, savatini tanla!',
    'Bu cholgʻu bizning yurtdanmi yoki olisdan kelganmi? Tinglab, dadil javob ber!'],
  'uskunalar-bastakor': ['wow', 'Mana senga boʻsh nota yoʻli, xuddi oppoq qogʻozdek! Rangli notalarni qoʻyib chiqsang, u kuyga aylanadi.',
    'Bastakor kuyni quloq bilan emas, avval qalb bilan eshitadi. Notani tepaga qoʻysang ovoz ingichka, pastga qoʻysang yoʻgʻon chiqadi.'],
  'uskunalar-loop': ['dance', 'Kichkintoylar diskotekasi! Bitta tugma — ritm, ikkinchisi — bas, uchinchisi — kuy. Ustma-ust qoʻsh!',
    'Bu yerda musiqa charxpalakka oʻxshab aylanadi. Yangi qatlam qoʻshsang, kuy toʻlib boraveradi.'],
  'uskunalar-dj': ['dance', 'Tugmalar shuncha koʻpki, koʻz qamashadi! Oltita uskuna bor. Boshlashga eng osoni — launchpad.',
    'DJ ham dirijyorga oʻxshaydi, faqat orkestri tugmalar ichida! Pultni xohlaysanmi yoki plastinkani?'],
  'uskunalar-dj-djpult': ['dance', 'Chapda bitta qoʻshiq, oʻngda ikkinchisi, oʻrtada esa ularni qoʻshadigan surgich. Avval chap tomondagi «Play»ni bos!',
    'Ikki otni bir aravaga qoʻshgandek, ikki qoʻshiqni birga haydaymiz! Tezligi teng boʻlsa, ular bir maromda ketadi.'],
  'uskunalar-dj-vinil': ['wow', 'Aylanayotgan qora plastinka! Ustiga barmogʻingni qoʻyib oldinga-orqaga surgin, «vjik-vjik» deydi.',
    'Bu plastinkaning ingichka yoʻlchalarida musiqa yashiringan. Igna oʻsha yoʻldan yurib, ovozni topib oladi.'],
  'uskunalar-dj-mikser': ['think', 'Mikser musiqa oshpaziga oʻxshaydi: basdan ozgina, jarangdan ozgina qoʻshadi. Tutqichlarni burab, taʼmini topamiz!',
    'Bir qoʻshiq ketib, boshqasi kelganini hech kim sezmasa — bu usta DJ! Surgichni sekin-asta sur.'],
  'uskunalar-dj-sempler': ['dance', 'Oʻn oltita rangli pad, har birida bitta tovush yashirin! Barmoqlaring ular ustida raqsga tushsin.',
    'Har bir pad — kichkina nogʻora! Ikki barmoq bilan navbatma-navbat ursang, ritm tezlashadi.'],
  'uskunalar-dj-drummashina': ['think', 'Oʻn oltita katak — oʻn oltita qadam. Katakni yoqsang, chiroq yetib kelganda baraban uradi.',
    'Bu mashina charchamaydi, zarbni bir tekis uraveradi! Birinchi va beshinchi katakka katta baraban qoʻyib koʻr.'],
  'uskunalar-dj-launchpad': ['wow', 'Kamalakdek yongan tugmalar! Har bir ustundan bittasini bossang, qoʻshiq boʻlaklari oʻzi birlashadi.',
    'Tugma bosding — baraban kirdi, yana birini bosding — kuy qoʻshildi. Qoʻshiqni gʻishtma-gʻisht quramiz!'],

  organish: ['think', 'Bilimdonlar bogʻiga kirdik! Bugun nimani bilgimiz kelyapti: tinglashnimi, kuylashnimi yoki nota oʻqishnimi?',
    'Botirga kuch, sozandaga bilim kerak! Shu yerda oʻrgangan narsang sayohatdagi topshiriqlarda yordam beradi.'],
  'organish-tinglash': ['think', 'Bir daqiqa jim turaylik-chi. Soat chiqillaydi, qush sayraydi — hammasi tovush! Baland va past tovushni ajratishni oʻrganamiz.',
    'Yaxshi ovchi ham, yaxshi sozanda ham avval tinglaydi. Kuy quvnoqmi yoki gʻamginmi — shuni sezishni mashq qilamiz.'],
  'organish-kuylash': ['joy', 'Avval qomatni tik tutamiz, chuqur nafas olamiz: aaa! Baqirmasdan, mayin kuylasak, ovozimiz charchamaydi.',
    'Baxshi bobolar tun boʻyi kuylagan, chunki nafasni toʻgʻri olgan. Bu sirni sen ham oʻrganib ol!'],
  'organish-ritm': ['dance', 'Qoʻlingni yuragingga qoʻy: duk-duk, duk-duk. Ana, sening ichingda ham ritm bor! Endi uni qarsakka koʻchiramiz.',
    'Ot choptirsak, tuyogʻi ritm chaladi: taka-tak, taka-tak! Tez va sekin yurishni kuyga moslaymiz.'],
  'organish-cholgu': ['wow', 'Cholgʻular uch oilada yashaydi: torlilar, puflanadiganlar va uriladiganlar. Kim qaysi uydan ekanini bilamizmi?',
    'Nega katta cholgʻu yoʻgʻon, kichigi ingichka ovoz beradi? Shu savolning javobini topib chiqamiz!'],
  'organish-savod': ['think', 'Harflardan soʻz, notalardan kuy tuziladi. Atigi yettita nota bor: do, re, mi, fa, sol, lya, si!',
    'Beshta chiziq — bu notalarning zinapoyasi. Bir pogʻona chiqsang, ovoz ham bir pogʻona koʻtariladi.'],
  'organish-ijod': ['cheer', 'Bu yerda xato javob yoʻq! Yomgʻirni tovush bilan chizamiz, shamolni ovoz bilan koʻrsatamiz.',
    'Yangi kuyni kim oʻylab topadi? Sen! Ertakni soʻzsiz, faqat tovushlar bilan aytib beramiz.'],
  'organish-madaniyat': ['joy', 'Sumalak pishayotganda aytiladigan qoʻshiqni eshitganmisan? Har bayramning, har xalqning oʻz kuyi bor.',
    'Xorazmda lazgi, Buxoroda mavrigi, Fargʻonada yalla! Yurtimizning har bir goʻshasi boshqacha kuylaydi.'],
  'organish-umumiy': ['joy', 'Bu javonni tarbiyachingiz sen uchun yigʻgan. Balki bugun yangi mavzu qoʻshilgandir, qaraymizmi?',
    'Ustozing qoldirgan topshiriqlar shu yerda. Birinchi turganini ochib, boshlab yuboramiz!'],

  chal: ['joy', 'Bugun kimga shogird tushamiz: dutorgami, pianinogami? Tanlaganing kuyni senga nota-nota oʻrgatadi.',
    'Bir kunda hech kim ustoz boʻlmagan. Bitta cholgʻuni tanla, har kuni bittadan kuy oʻrgansak yetadi!'],
  djmaktab: ['dance', 'Oʻn uchta dars, oʻn uchta yangi sir! Birinchi darsda trekni yuklab, ovozini chiqaramiz.',
    'DJ boʻlish uchun ham mashq kerak. Darslarni tartib bilan oʻtsang, oxirida oʻz miksingni qilasan!'],
  kuyyarat: ['wow', 'Kuyni ham xuddi ertakdek oʻylab topsa boʻladi! Beshta sehrli notadan boshlaymiz, ular doim chiroyli jaranglaydi.',
    'Baxshilar kuyni oʻzi toʻqigan, sen ham toʻqiysan! Sakkizinchi darsda oʻn oltita notali kuying tayyor boʻladi.'],
  ustaxona: ['joy', 'Bu yerda hamma narsaga ruxsat! Kataklardan kuy yasa, ovozingni robotnikiga aylantir, sehrli zarni tashla.',
    'Ustaning ustaxonasida tartib bitta — sinab koʻrish! Orkestrga dirijyor boʻlasanmi yoki oʻz ritmingni yasaysanmi?'],
  '?': ['joy', 'Yoʻlda adashib qoldikmi? Hechqisi yoʻq, yuqoridagi tugmalardan birini bos, davom etamiz!',
    'Bu soʻqmoqni xaritada topolmadim. Tepadagi menyudan yoʻlimizni tanlaymiz!']
};

// Dars qadamlari (sahifaning oʻzi gapiradi — bu yerda faqat matn)
const KUY = [
  ['Pentatonika degani — beshta nota. Ularni qaysi tartibda qoʻysang ham quloqqa yoqadi.', 'Beshta nota — beshta botir, hech qaysi biri bir-biriga xalaqit bermaydi. Istagancha joylashtir!'],
  ['Kuy ham sayrdan keyin uyiga qaytadi. Uning uyi — Do notasi.', 'Safar uyda tugaydi, kuy esa Do notasida. Oxirgi katakka eʼtibor ber!'],
  ['Birinchi yarmida men soʻrayman, ikkinchisida sen javob berasan. Kuy bilan suhbat qilamiz!', 'Baxshilar aytishuvidek: savol mendan, javob sendan. Javobing Do bilan yakunlansin.'],
  ['Kuyni tepalik shaklida chizamiz: avval yuqoriga, choʻqqidan keyin pastga.', 'Togʻga chiqamiz! Eng baland nota — choʻqqi, undan keyin sekin tushamiz.'],
  ['Atlasdagi naqsh takrorlangani uchun chiroyli. Kuyda ham toʻrtta notalik naqshni qaytaramiz.', 'Toʻrtta nota oʻylab top, qolganini naqsh oʻzi toʻldiradi: u ikki bor qaytadi, oʻzgaradi, yana qaytadi.'],
  ['Bir nota uzun choʻziladi, biri lip etib oʻtadi. Ritmni almashtirsang, kuy tanib boʻlmas darajada oʻzgaradi!', 'Ot chopganda qadami qisqa, tuya yurganda uzun. Kuyingga qaysi yurish yarashadi?'],
  ['Mening doiramga navbat keldi! Kuyga usul va bezak qoʻshsak, u oʻzbekcha jaranglaydi.', 'Cholgʻuni oʻzing tanla, doira usulini qoʻsh, notaga titroq bezak ber. Kuy darrov jonlanadi!'],
  ['Oʻrgangan sirlaringning hammasi endi bitta kuyda uchrashadi. Unga ism ham qoʻyasan!', 'Mana katta sinov: oʻn oltita nota! Tugatgach, kuyingni saqlab, doʻstlaringga eshittir.']
];
const DJL = [
  ['Avval qoʻshiqni tanlaymiz, keyin uni plastinkaga oʻtqazamiz.', 'Trek — sening oting. Uni egarla, dekaga yukla, keyin yoʻlga sol!'],
  ['Toʻxtash ham sanʼat! Pauza musiqani ushlab turadi, CUE esa boshiga qaytaradi.', 'Botir qayerda toʻxtashni biladi. CUE tugmasi — sening belgilab qoʻygan joying.'],
  ['Feyder ovozning zinapoyasi: yuqoriga sursang kuchayadi, pastga sursang shivirlaydi.', 'Surgichni birdan emas, asta sur, shunda ovoz sakramaydi.'],
  ['Endi ikkala plastinka ham aylanadi! Ular bir-biriga qanday joʻr boʻlishini eshit.', 'Ikki pahlavon maydonga chiqdi: chap deka va oʻng deka. Ikkalasini birga yurgiz!'],
  ['Krossfeyder — ikki qoʻshiq orasidagi koʻprik. Undan sekin oʻtamiz.', 'Surgich chapda — birinchi trek, oʻngda — ikkinchisi. Oʻrtada ikkalasi ham eshitiladi.'],
  ['Qoʻshiqni toshbaqadek sekin ham, quyondek tez ham qilsa boʻladi. Tempo surgichini top!', 'Tezlikni oʻzgartirsang, raqs ham oʻzgaradi. Otni sal tezlatib koʻr-chi!'],
  ['Ikki qoʻshiq qadamini tenglashtirsa, qoʻl ushlashib yurgandek boʻladi. SYNC shunga yordam beradi.', 'Bitta tugma — va ikki trek bir safda! SYNC nima qilganini raqamlardan koʻr.'],
  ['LOW — yoʻgʻon tovushlar, HI — ingichkalari. Birini burab, nima yoʻqolganini top!', 'Basni olib tashlasang, yer titramay qoladi. Qaytarsang — yana gumburlaydi!'],
  ['Filtr ovozni goh suv ostiga, goh osmonga olib chiqadi.', 'Tutqichni chapga bura — ovoz gʻorga kiradi, oʻngga bura — tor teshikdan chiqadi.'],
  ['Halqa — bitta boʻlakni qayta-qayta aytadigan aks-sado.', 'Yoqqan joyini ushlab qol! Halqa uni qoʻyib yubormaydi, oʻzing toʻxtatmaguningcha.'],
  ['Kitobga xatchoʻp qoʻygandek, qoʻshiqqa ham belgi qoʻyamiz.', 'HOT CUE bilan qoʻshiqning eng zoʻr joyiga bir sakrashda yetasan!'],
  ['Aks-sado, uzoq gʻor, qaytgan tovush — effektlar musiqaning ziravori. Koʻp solib yubormaymiz!', 'Bitta zarb oʻnta boʻlib qaytadi! Effektni qisqa vaqtga yoqib, darrov oʻchir.'],
  ['Bugun imtihon emas, bayram: birinchi miksing! Oʻrgangan tugmalaringni birga ishlat.', 'Oxirgi maydon! Ikkinchi trekni tayyorla, tempni tengla, koʻprikdan oʻt.']
];

// Cholgʻu sahifasi: [Barchinoy, Alpomish] — har cholgʻuning oʻz obrazi
const INSTSAY = {
  dutor: ['Oyim tikish tikkanda buvim dutor chalardi. Ikkita ingichka tordan shuncha mayin kuy chiqadi, bosib koʻr!', 'Doʻmbiramning eng yaqin qarindoshi shu! Barmoqlaring tor ustida ot boʻlib yelsin.'],
  rubob: ['Tiniq, jaranglagan ovoz — xuddi buloq suvi toshga tomgandek! Rubob torini bir chertib koʻr.', 'Togʻliklar rubobni yelkaga osib yurgan. Shoʻx kuy chalsang, oyogʻing oʻzi oʻynab ketadi.'],
  tanbur: ['Boʻyi mendan ham baland! Tanbur sekin, oʻychan gapiradi, uni shoshirmaymiz.', 'Uzun dasta — uzun yoʻl. Pastki pardadan yuqorisiga qarab yur, ovoz qanday oʻzgarishini kuzat.'],
  gijjak: ['Gʻijjak yigʻlay ham oladi, kula ham oladi. Notani choʻzib, qaysi birini eshitganingni ayt!', 'Kamon tekkanda tor uygʻonadi. Shamoldek uzun tovush chiqarib koʻramiz!'],
  chang: ['Torlari shuncha koʻpki, sanab adashasan! Choʻpcha tegsa, yomgʻir tomchisidek sachraydi.', 'Ikki choʻpcha — ikki chavandoz. Chapdan oʻngga chopib oʻtsa, butun zinapoya jaranglaydi.'],
  nay: ['Tongda bulbul sayragandek ingichka ovoz! Nayga havo kirib, kuy boʻlib chiqadi.', 'Choʻponlar togʻda nay chalib, qoʻylarni yigʻgan. Sen ham bir chorlab koʻr!'],
  qoshnay: ['Ikki opa-singil yonma-yon turib, baravar kuylaydi. Shuning uchun ovozi titrab eshitiladi.', 'Bitta nafas, ikkita qamish! Tovushiga quloq sol: ikkalasi sal-sal farq qiladi.'],
  surnay: ['Uyda chalsang, qoʻshnilar ham eshitadi! Surnay ochiq maydonni, sayilni yaxshi koʻradi.', 'Pahlavonlar kurashga chiqqanda surnay chalinadi. Baland notani bos, maydon jonlansin!'],
  karnay: ['Boʻyi ikki odamcha keladi! Toʻy boshlanganini butun mahallaga aytadi. Uchta tovushini ketma-ket bos.', 'Qadimda karnay ovozi lashkarga xabar bergan. Bir puflasang, yer larzaga keladi!'],
  doira: ['Bu — mening doiram! Oʻrtasi «bum», cheti «tak» deydi. Qani, bum-bum-tak qilib koʻr!', 'Barchinoyning sirdoshi shu cholgʻu. Halqachalarini silkitsang, tangalar shiqirlagandek boʻladi.'],
  nogora: ['Kattasi — oyi, kichkinasi — bolasi. Biri «dum» desa, ikkinchisi «tak» deb javob beradi.', 'Karnay bilan surnayning eng sodiq hamrohi! Zarbni sekin boshlab, tezlatib bor.'],
  sato: ['Yumshoq, chuqur ovoz, xuddi kechqurun aytilgan ertakdek. Koʻzingni yumib bitta notani tingla.', 'Tanburga oʻxshaydi, lekin kamon bilan kuylaydi. Uni chaladigan ustalar kam, sen bilib qoʻy!'],
  changovuz: ['Kaftga sigʻadigan sehrgar! «Vau-vau» deganda ogʻzing karnay vazifasini bajaradi.', 'Momolarimiz changʻovuz bilan qush va ot ovozini chiqargan. Uch xil tovushini aralashtirib koʻr!'],
  qayroq: ['Toʻrtta tosh barmoqlar orasida raqsga tushadi! Lazgiga chiqqanda men ham qayroq olaman.', 'Oddiy daryo toshi ham cholgʻu boʻla oladi. «Tak» bilan «tirr»ni navbat bilan bos!'],
  fortepiano: ['Oq klavish — qor, qora klavish — tun. Chap tomonda ayiq yuradi, oʻngda qushcha sayraydi!', 'Ichida yuzlab tor yashiringan sandiq bu! Bir barmoq bilan boshla, keyin ikkita tugmani birga bos.'],
  sintezator: ['Bir oʻzi butun orkestr! Hozir kosmik ovoz chiqaradi, tugmani uzoq bosib tur.', 'Toki boʻlsa kuylaydi, boʻlmasa jim. Kelajak cholgʻusini sinab koʻrasanmi?'],
  akkordeon: ['Nafas oladi: ochiladi — ichiga havo tortadi, yopiladi — kuylaydi! Vals chalib koʻramiz.', 'Yelkaga taqib yursa boʻladigan pianino! Bir qoʻl kuyni, ikkinchisi joʻrni chaladi.'],
  gitara: ['Gulxan atrofida qoʻshiq aytganda gitara doim yonimizda. Olti torini tepadan pastga silab oʻt!', 'Doʻmbiramda ikkita tor, bunda oltita! Yoʻgʻonidan ingichkasiga qarab chert, farqini eshit.'],
  elektrogitara: ['Oʻzi jimgina, karnayga ulansa — momaqaldiroq! Rok yulduzlari shuni chaladi.', 'Bitta notani bosib, uning uzoq guvillashini tingla. Kuchi elektrdan!'],
  arfa: ['Malikalar cholgʻusi! Torlariga qoʻl tekkizsang, sharshara oqqandek boʻladi.', 'Qirq yetti tor oldida turganingni tasavvur qil! Barmogʻingni chapdan oʻngga yugurtir.'],
  skripka: ['Eng nozik xonanda! Bitta notani choʻzsang, xuddi ip uzilmay tortilgandek eshitiladi.', 'Bizning gʻijjak bilan uzoq qarindosh: ikkalasi ham kamonsiz gapirmaydi. Ovozlarini solishtir!'],
  fleyta: ['Kapalak uchgandek yengil ovoz! Kumushrang quvurga nafas berilsa, kuy uchib chiqadi.', 'Nayning metall ukasi! Tez-tez uch notani bos, oʻrmonda qushlar uchishadi.'],
  klarnet: ['Pastda baxmaldek yumshoq, tepada quvnoq! Ikkala tomonini ham bosib koʻr.', 'Bir ertakda klarnet mushukning yurishini koʻrsatadi. Sekin bosib, sen ham mushuk boʻlib yur!'],
  saksofon: ['Egri quvur, oltin rang, issiq ovoz! Jaz konsertida hamma undan yakkaxon kutadi.', 'Usta Saks uni oʻylab topganda kulishgan, endi butun dunyo chaladi. Dadil bosaver!'],
  truba: ['Quyosh chiqqandagi tantanali ovoz! Ta-ta-taam deb uch marta bosib koʻr.', 'Qalʼada qoʻriqchi truba chalib xabar bergan. Uchta tugma bilan butun kuy chiqadi!'],
  ksilofon: ['Yogʻoch zinapoya ustida quyoncha sakrayapti: tik-tok, tik-tok! Qisqa plastinkasi ingichka ovoz beradi.', 'Suyakdek quruq, tiniq tovush! Ikki qoʻllab tez-tez urib koʻr.'],
  baraban: ['Butun boshli guruhning yuragi! Katta baraban, kichigi, tarelka — hammasini bitta odam chaladi.', 'Bu yerda ikki qoʻl yetmaydi, oyoqlar ham ishlaydi! «Bum — tak — bum-bum — tak» qilib boshla.'],
  alt: ['Skripkaning salmoqli opasi! Gapirganda sekinroq va iliqroq gapiradi.', 'Orkestrda alt koʻzga tashlanmaydi, lekin usiz kuy boʻshab qoladi. Sodiq doʻst shunaqa boʻladi.'],
  violonchel: ['Oqqush suzayotgan koʻlni tasavvur qil, violonchel shuni chaladi. Notani uzun choʻz!', 'Quchoqlab chalinadigan cholgʻu! Ovozi dadamning ovozidek yoʻgʻon va ishonchli.'],
  kontrabas: ['Fil yurib kelyapti: dum, dum, dum! Kontrabas shuncha yoʻgʻon gapiradi.', 'Uni chalish uchun tik turish kerak, boʻyi bahodirdek! Eng past notani top.'],
  basgitara: ['Qorningda sezadigan ovoz! Bas jim boʻlsa, raqs ham toʻxtab qoladi.', 'U maqtanmaydi, lekin butun guruhni ushlab turadi. Toʻrtta yoʻgʻon torini birma-bir chert.'],
  ukulele: ['Dengiz, qum, quyosh va qoʻgʻirchoqdek kichkina gitara! Tez-tez chertsang, kulib yuborasan.', 'Kichkina boʻlsa ham tili oʻtkir! Orol bolalari bu cholgʻu bilan toʻlqinga qoʻshiq aytadi.'],
  organ: ['Yuzlab quvurlar baravar nafas olyapti! Tugmani qoʻyib yuborma, ovoz butun zalni toʻldiradi.', 'Uyga sigʻmaydigan cholgʻu! Uning uchun alohida bino qurishadi. Bitta nota bosib, kuchini sez.'],
  pikkolo: ['Mitti fleytacha, lekin ovozi hammadan tepada! Chumchuq chirqillagandek bosib koʻr.', 'Oʻzi qalamdek, ovozi osmonga yetadi! Kichkinalar ham kuchli boʻlishini shundan bil.'],
  goboy: ['Oʻrdakcha ertakda goboy boʻlib gapiradi! Biroz burun bilan aytilgandek, juda yoqimli.', 'Butun orkestr undan bitta nota soʻrab, keyin sozlanadi. Oʻsha notani — Lyani topib bos!'],
  fagot: ['Bobojon ertakda fagot boʻlib gapiradi: past, sekin, biroz hazilkash.', 'Quvurini yozib qoʻysang, xonaga sigʻmaydi! Past notalarni sakratib-sakratib bos.'],
  garmonika: ['Choʻntakda yashaydigan musiqachi! Nafas olsang ham, chiqarsang ham kuylayveradi.', 'Uzoq yoʻlga chiqqan yoʻlovchining hamrohi. Poyezd ovozini chiqarib koʻrasanmi? Chuq-chuq!'],
  valtorna: ['Oltin chigʻanoqqa oʻxshaydi! Oʻrmonda tuman ichidan kelayotgan iliq ovoz.', 'Avval ovchilar shoxi boʻlgan, keyin orkestrga kirgan. Uzun notani togʻdan-toqqa yubor!'],
  trombon: ['Quvuri oldinga-orqaga sirgʻanadi, ovozi ham sirpanib ketadi: vuuup!', 'Tugmasi yoʻq, notani qoʻl masofasi bilan topadi. Ana mahorat! Pastdan tepaga chiqib koʻr.'],
  tuba: ['Begemot vals tushsa, tuba chaladi! Um-pa-pa, um-pa-pa.', 'Quchoqqa zoʻrgʻa sigʻadigan mis pahlavon. Eng yoʻgʻon tovushini chiqarib yubor!'],
  marimba: ['Issiq yomgʻir yogʻoch tomga tomchilayapti. Yumshoq bolgʻachasi ovozni erkalaydi.', 'Ksilofonning katta akasi, lekin baqirmaydi. Tagidagi quvurlar ovozni quchoqlab turadi.'],
  glokenshpil: ['Qor parchalari jaranglasa, shunday boʻlardi! Yangi yil ertagini chalib koʻramiz.', 'Bolgʻacha tegdi — yulduzcha uchdi! Temir plastinkalar uzoq jaranglaydi.'],
  qongiroqlar: ['Soat oʻn ikkiga bong urdi, ertak boshlandi! Osilgan uzun quvurlar shunday ovoz beradi.', 'Minora tepasidamiz, pastda butun shahar! Sekin-sekin, tantana bilan ur.'],
  timpani: ['Momaqaldiroq yaqinlashyapti: durrrr! Mis qozonlar notani ham biladi.', 'Podshoh kirib kelganda shu barabanlar gumburlaydi. Sol bilan Doni navbatlab ur!'],
  uchburchak: ['Uch burchakli kichkina jiring! Kutib-kutib, bir marta ursang ham hamma eshitadi.', 'Ushlab ursang ovozi oʻchadi, osib ursang kuylaydi. Nega ekanini oʻylab top!'],
  tamburin: ['Doiramning chet eldagi dugonasi! Silkitsang ham, ursang ham boʻladi.', 'Safarga chiqqan sozandalar tamburin bilan raqsga chorlagan. Kaftingni qizdir!'],
  konga: ['Quyoshli Kubadan salom! Barmoq uchi bilan tegsang — shivir, kaft bilan ursang — chaqiriq.', 'Oʻrmonda uzoqdan gaplashgandek: katta konga soʻraydi, kichigi javob beradi.'],
  marakas: ['Ichida mayda donachalar qochib yuribdi: shiqir-shiqir! Belingni oʻynatib silkit.', 'Ikki qoʻlda ikki shaqildoq! Biri oldinga, biri orqaga — adashmay koʻr-chi.'],
  kastanyet: ['Qizil koʻylakli raqqosa aylanyapti, barmoqlarida ikkita chigʻanoq: chak-chak!', 'Mushtdek yogʻoch, gapi esa oʻqdek tez! Chap va oʻngni almashtirib, ot choptir.'],
  gong: ['Bir marta ur-da, jim tur. Ovoz qachon tugashini eshita olasanmi?', 'Musobaqa boshlanishini gong eʼlon qiladi! Oʻrtasiga ur, keyin chetiga — ikkisi ikki xil.']
};
// «Chalishni oʻrganamiz» — cholgʻu darslari roʻyxati: shu cholgʻuda nimani mashq qilamiz
const TIP = {
  dutor: 'Dutorda avval ochiq torlarni his qilamiz, keyin barmoqlarni tezlatamiz.', rubob: 'Rubob shoʻx kuylarni sevadi, oson raqs kuyidan boshlaymiz.',
  tanbur: 'Tanbur darslarida tovushni oxirigacha tinglab, keyin keyingisini chertamiz.', gijjak: 'Gʻijjakda gap tezlikda emas, tovushni uzmay ulashda.',
  chang: 'Changda ikki qoʻl navbat bilan ishlaydi: oʻng, chap, oʻng, chap.', nay: 'Nay darslarida har jumladan oldin nafas olishni unutmaymiz.',
  qoshnay: 'Qoʻshnayda uzun notalarni bir tekis ushlashni mashq qilamiz.', surnay: 'Surnay kuylari bayramona, dadil va aniq bosamiz.',
  karnay: 'Karnayda nota kam, lekin ritm juda muhim. Zarbni sanab chalamiz.', doira: 'Doira usullarini avval ogʻizda aytamiz: bum, tak, bum-bum, tak!',
  nogora: 'Nogʻorada katta va kichik baraban suhbatini oʻrganamiz.', sato: 'Sato uchun sokin kuylar tanladik, har notani choʻzib chalamiz.',
  changovuz: 'Changʻovuzda uch xil tovushni ritm bilan almashtirishni oʻrganamiz.', qayroq: 'Qayroq mashqlari bilaklarni raqsga tayyorlaydi.',
  fortepiano: 'Fortepianoda har barmoqning oʻz uyi bor, kuyni shu uylardan yuritamiz.', sintezator: 'Sintezatorda tugmani qancha ushlasang, tovush shuncha yashaydi.',
  akkordeon: 'Akkordeon kuylari toʻlqinga oʻxshaydi, bir tebranib, bir tinchlanadi.', gitara: 'Gitarada kuyni bitta tordan boshlab, boshqasiga koʻchiramiz.',
  elektrogitara: 'Elektrogitara darsida kuchli ritmni ushlab turishni oʻrganamiz.', arfa: 'Arfada notalar bir-biriga ulanib, oqib ketishi kerak.',
  skripka: 'Skripka kuylarini avval ichimizda kuylab olamiz, keyin chalamiz.', fleyta: 'Fleytada yengil va qisqa tovushlardan boshlaymiz.',
  klarnet: 'Klarnetda past tovushdan balandiga silliq chiqishni mashq qilamiz.', saksofon: 'Saksofon kuylarida biroz erkinlik bor, ritmni sezib chalamiz.',
  truba: 'Truba darsida qisqa va jarangdor chorlov kuylari bor.', ksilofon: 'Ksilofonda nigoh qoʻldan oldin yuradi: keyingi plastinkani koʻrib ol.',
  baraban: 'Barabanda avval oyoq zarbi, keyin qoʻl zarbi qoʻshiladi.', alt: 'Alt bilan iliq, shoshilmas kuylarni chalamiz.',
  violonchel: 'Violonchel darslarida notani uzoq kuylatishni oʻrganamiz.', kontrabas: 'Kontrabasda qadam tashlagandek bir maromda yuramiz.',
  basgitara: 'Bas-gitarada bitta naqshni adashmay takrorlash — eng katta mahorat.', ukulele: 'Ukulele kuylari sakrovchan, kulib turib chalinadi.',
  organ: 'Organda bir nota tugamay, ikkinchisi boshlanadi.', pikkolo: 'Pikkoloda qush sayrashidek tez notalarni sekin mashq qilib olamiz.',
  goboy: 'Goboy kuylari hikoya aytadi, har jumlasini tugatib nafas olamiz.', fagot: 'Fagotda hazil kuylar bor, notalarni uzib-uzib bosamiz.',
  garmonika: 'Garmonikada yoʻl qoʻshiqlarini oʻrganamiz.', valtorna: 'Valtorna darsida keng va salobatli tovush chiqaramiz.',
  trombon: 'Trombonda notadan notaga sirgʻanib oʻtishni tinglab ol.', tuba: 'Tuba joʻr boʻlishni oʻrgatadi: bir zarb senga, ikkitasi boshqalarga.',
  marimba: 'Marimbada ikki qoʻl bilan yumshoq urib, kuyni ulaymiz.', glokenshpil: 'Glokenshpilda har tovush oʻchishini kutib tursak, kuy tiniq chiqadi.',
  qongiroqlar: 'Orkestr qoʻngʻiroqlarida shoshilish yoʻq, har zarb voqea.', timpani: 'Litavrada sekin boshlab, kuchaytirib borishni mashq qilamiz.',
  uchburchak: 'Uchburchakda eng qiyini — oʻz navbatingni kutish.', tamburin: 'Tamburinda silkitish va urishni bir ritmga solamiz.',
  konga: 'Kongada baland, oʻrta va past ovozdan gap tuzamiz.', marakas: 'Marakasda bir tekis silkitish — butun sir.',
  kastanyet: 'Kastanyetda chap va oʻng qoʻlni bahslashtiramiz.', gong: 'Gong mashqida zarbdan keyingi jimlikni ham sanaymiz.'
};
const TAIL = {
  barchin: ['Birinchi kuyni tanla, men yoningdaman!', 'Oson kuydan boshla, yulduz oʻzi keladi.', 'Tinglab ol, keyin sen chalasan!', 'Sekin chalsang ham boʻladi, muhimi — toʻgʻri.', 'Tayyor boʻlsang, roʻyxatdan bittasini bos!'],
  alpomish: ['Birinchi kuyni ol, botir!', 'Uch yulduz yigʻsang, keyingisiga oʻtamiz.', 'Adashsang ham toʻxtama, qaytadan urinasan.', 'Bugun bitta kuy — ertaga ikkita!', 'Roʻyxatdan tanla, maydon seniki!']
};
const FAMEMO = { chertma: 'joy', kamonli: 'think', urma: 'wow', puflama: 'wow', zarbli: 'dance', klavishli: 'joy', tilchali: 'wow' };

// Kuy darsi: kuyning oʻz nomi, kelib chiqishi, tezligi va kayfiyati aytiladi
const OPEN = {
  barchin: ['Bugungi kuyimiz —', 'Eshit-chi, bu —', 'Menga juda yoqadigan kuy:', 'Navbat keldi:', 'Yangi sovgʻa ochamiz:', 'Buni birga kuylaymiz:', 'Tanishib ol:'],
  alpomish: ['Oldimizda yangi choʻqqi:', 'Bugun yengadigan kuyimiz —', 'Quloq sol, botir:', 'Doʻmbiramda ham chalaman:', 'Yoʻlga olamiz:', 'Mana senga sinov:', 'Eslab qol:']
};
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const pick = (arr, seed) => arr[hash(seed) % arr.length];
// oddiy soʻz bilan boshlansa — kichik harf; bastakor ismi va joy nomlari katta harfda qoladi
const low = s => (/^([A-Z][a-z]?\.|Xill|Amerika|Yapon|Meksika|Xorazm|Yamayka|Braziliya|Kuba|Argentina|Lotin|Kolumbiya|Afrika|Ispaniya|«|\d)/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
function origin(s) {
  const d = s.d.split('(')[0].replace(/,?\s*ushbu ilova uchun yozilgan/, '').replace(/,\s*$/, '').trim();
  return d ? low(d) : s.steps ? 'zarb usuli' : 'yangi oʻzbekona kuy';
}
const RH = new Map([...RHYTHMS_M, ...RHYTHMS_Z].map(s => [s.id, s]));
const songOf = (id, sid) => (INST[id]?.hits ? RH.get(sid) : SONG[sid]) || null; // baʼzi idlar kuyda ham, ritmda ham bor
const speed = s => (s.ts === 3 ? 'Uchgacha sanab, tebranib chalamiz.' : s.bpm >= 120 ? 'U tez, shuning uchun avval sekin mashq qilamiz.' : s.bpm <= 80 ? 'U sokin, har bir notani choʻzib chalamiz.' : 'U yurish qadamidek, bir maromda boradi.');
export function songLine(s, gid) {
  const g = OPEN[gid] ? gid : 'barchin';
  return `${pick(OPEN[g], s.id + g)} «${s.n}», ${origin(s)}. ${speed(s)}`;
}

// Bekat: topshiriq turiga qarab nimaga tayyor turish kerakligi
const TASKX = {
  sort: 'cholgʻularni guruhlarga ajratamiz', quiz: 'savollarga javob topamiz', rhythm: 'qarsak va depsinish bilan ritm tuzamiz', match: 'juftlarini topamiz',
  seq: 'tovushlar ketma-ketligini eslab qolamiz', tf: 'toʻgʻri va notoʻgʻrini ajratamiz', inst: 'cholgʻuni ovozidan topamiz', echo: 'eshitgan kuyni qaytaramiz',
  note: 'notani topamiz', cmp: 'ikki tovushni solishtiramiz', beat: 'zarbni ushlaymiz', play: 'kuyni oʻzimiz chalamiz', blitz: 'vaqt bilan bellashamiz'
};

const two = (row, gid) => row[gid === 'alpomish' ? 1 : 0];
/** Yoʻlboshchi gapi: {emo, text, quiet}; info — {title, types} (bekat) yoki {title, sec} (mavzu) */
export function guideLine(h, gid, info = {}) {
  const L = (emo, text, quiet = false) => ({ emo, text, quiet });
  const S = k => L(SAY[k][0], two(SAY[k].slice(1), gid));
  if (SAY[h]) return S(h);
  if (h.startsWith('bekat-')) {
    const k = [...new Set(info.types || [])].map(t => TASKX[t]).filter(Boolean).slice(0, 2).join(' va ');
    const t = info.title ? `«${info.title}» bekatiga keldik.` : 'Yangi bekatga keldik.';
    return L('cheer', gid === 'alpomish' ? `${t} ${k ? `Bu yerda ${k}. ` : ''}Avval ertak qahramoniga quloq sol!` : `${t} Ertakni tinglab olamiz${k ? `, keyin ${k}` : ''}. Men shu yerdaman!`, true);
  }
  if (h.startsWith('uskuna-') && INSTSAY[h.slice(7)]) return L(FAMEMO[INST[h.slice(7)].fam] || 'joy', two(INSTSAY[h.slice(7)], gid));
  if (h.startsWith('chal-')) {
    const [id, sid] = h.slice(5).split('-'), s = sid && songOf(id, sid);
    if (s) return L('cheer', songLine(s, gid));
    if (TIP[id]) return L('joy', `${TIP[id]} ${pick(TAIL[gid] || TAIL.barchin, id)}`);
    return S('chal');
  }
  if (h.startsWith('kuyyarat-')) { const r = KUY[+h.slice(9) - 1]; return r ? L('think', two(r, gid), true) : S('kuyyarat'); }
  if (h.startsWith('djmaktab-')) { const r = DJL[+h.slice(9) - 1]; return r ? L('dance', two(r, gid), true) : S('djmaktab'); }
  if (h.startsWith('mavzu-')) {
    const t = info.title ? `«${info.title}»` : 'Bu mavzu';
    return L('think', gid === 'alpomish' ? `${t} — bugungi safarimiz. Tinglab boʻlgach, eng qiziq joyini menga aytib ber!` : `${t} haqida gaplashamiz. Tushunmagan joying boʻlsa, «Suhbat» tugmasini bos!`, true);
  }
  for (const p of ['mukofot', 'xarita', 'uskunalar-dj', 'organish']) if (h.startsWith(p + '-')) return S(p);
  if (h.startsWith('uskuna')) return S('uskunalar');
  return S('?');
}
export const guideName = gid => HER[gid]?.n || 'Aziza';
export const LESSON_N = { kuyyarat: KUY.length, djmaktab: DJL.length };

/** Yoʻlboshchi gapiradigan barcha sahifalar (ovoz paketi shular uchun oldindan yoziladi), tartib — muhimlik boʻyicha */
export function guideRoutes() {
  const ids = Object.keys(INST), first = ['xarita', 'uskunalar', 'organish', 'ustaxona', 'uskunalar-milliy', 'uskunalar-zamonaviy', 'chal', 'kuyyarat', 'djmaktab', 'mukofot', 'uskunalar-dj'];
  return [...first, ...ids.map(id => 'uskuna-' + id), ...Object.keys(SAY).filter(k => !first.includes(k) && k !== '?'),
    ...ids.filter(id => lessonsFor(id).length).map(id => 'chal-' + id), '?'];
}
/** Ovoz paketi uchun yoʻlboshchi gaplari (takrorlarsiz) */
export function guideTexts(gid) {
  const set = new Set([GREET[gid], BYE[gid]]);
  for (const h of guideRoutes()) { const l = guideLine(h, gid); if (!l.quiet) set.add(l.text); }
  return [...set];
}
/** Kuy darslari gaplari — koʻp, shuning uchun paketda eng oxirida */
export const songTexts = gid => [...new Set([...SONGS, ...RH.values()].map(s => songLine(s, gid)))];
export const MAP_IDS = MAPS.map(m => m.id);
