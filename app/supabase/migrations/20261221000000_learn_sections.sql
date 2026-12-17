-- AVTOMATIK YARATILGAN: node scripts/gen-learn.mjs (manba: supabase/functions/_shared/learn-std.js)
-- «Oʻrganish» boʻlimlari: har bir mavzu bitta boʻlimga tegishli (topics.section). Tayyor mavzular
-- xalqaro standartlar (NCAS, EYFS), Kodály / Orff / Dalcroze yondashuvlari va «Ilk qadam» dasturiga tayanadi.
-- Yangi material turi «link» — oʻyindagi mashqqa havola (faqat ichki #manzil).
-- Mavjud mavzular «umumiy» (tarbiyachi mavzulari) boʻlimiga tushadi. Tayyor mavzularni administrator
-- tahrirlay, yashira yoki oʻchira oladi; migratsiya ularni qayta yozmaydi.

alter table public.topics add column if not exists section text not null default 'umumiy';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'topics_section_check') then
    alter table public.topics add constraint topics_section_check check (section ~ '^[a-z]{2,20}$');
  end if;
end $$;
create index if not exists topics_section_ord on public.topics (section, ord);
grant update (section) on public.topics to authenticated;

alter table public.topic_items drop constraint if exists topic_items_kind_check;
alter table public.topic_items add constraint topic_items_kind_check
  check (kind in ('image', 'pdf', 'audio', 'video', 'notes', 'fact', 'link'));
alter table public.topic_items drop constraint if exists topic_items_link_check;
alter table public.topic_items add constraint topic_items_link_check
  check (kind <> 'link' or coalesce(data ->> 'href', '') ~ '^#[a-z0-9-]{2,40}$');

insert into public.topics (id, section, title, summary, body, hero, icon, color, ord, active, created_by) values
  ('9874f395-eccb-541e-a400-94a741248880', 'tinglash', 'Musiqiy tovush va shovqin', 'Atrofimizda tovushlar juda koʻp! Qoʻngʻiroqcha, dutor va nay — musiqiy tovushlar, ular kuylaydi. Mashina, yomgʻir va ari ovozi esa shovqin. Keling, quloqlarimizni diqqat bilan ochib, ularni ajratamiz!', 'Standartlar: NCAS MU:Re7 (tinglash va tahlil), MU:Re8 (maʼnoni his qilish) · EYFS: «Expressive arts and design» · Kodály, Dalcroze · «Ilk qadam»: musiqani idrok etish

Yosh: 5–7 yosh

Maqsad: bola musiqiy tovushni shovqindan ajratadi va tovush manbasini nomlaydi.

Mashgʻulot (10–15 daqiqa):
1) «Jimlik daqiqasi»: bolalar koʻzini yumib, xonadagi tovushlarni tinglaydi va sanab beradi.
2) Pedagog qoʻngʻiroqcha, qogʻoz shitirlashi, doira va stul gʻichirlashini parda ortida chaladi — bolalar «musiqiy» yoki «shovqin» deb javob beradi.
3) Oʻyindagi «Xazina» bekatida tovushlarni saralash.

Savollar: Qaysi tovushni kuylab takrorlash mumkin? Uyingizda qanday musiqiy tovushlar bor?

Kuzatish (baholash uchun): tovushni toʻgʻri guruhga ajratadimi (5 tadan nechtasi), manbani nomlay oladimi.', 'dehqon', 'qongiroq', '#3aa0e0', 1, true, null),
  ('4367c26c-69af-5744-b0b9-e6f585665b9f', 'tinglash', 'Baland va past tovushlar', 'Qushcha sayraganda tovush baland boʻladi, ayiq oʻkirganda esa past. Musiqada ham tovushlar zinapoyadek yuqoriga chiqadi va pastga tushadi. Tinglang va qoʻlingiz bilan koʻrsating: baland boʻlsa — qoʻl yuqoriga, past boʻlsa — pastga!', 'Standartlar: NCAS MU:Re7 (tinglash va tahlil), MU:Re8 (maʼnoni his qilish) · EYFS: «Expressive arts and design» · Kodály, Dalcroze · «Ilk qadam»: musiqani idrok etish

Yosh: 5–7 yosh

Maqsad: bola tovush balandligini (yuqori — past) eshitib ajratadi va harakat bilan koʻrsatadi.

Mashgʻulot (10–15 daqiqa):
1) «Zinapoya» kuyini tinglash: tovush koʻtarilganda bolalar qoʻlini asta yuqoriga koʻtaradi, tushganda pastga tushiradi.
2) «Baland — past» kuyida: baland tovushda oyoq uchida turish, past tovushda choʻkkalash.
3) Cholgʻu oʻyinlarida eshitgan tovushni topish.

Savollar: Qushcha qanday ovozda sayraydi? Katta nogʻora va kichkina qoʻngʻiroqchadan qaysi biri past ovoz chiqaradi?

Kuzatish (baholash uchun): harakat tovush yoʻnalishiga mos keladimi (koʻtarilish / tushish).', 'zumrad', 'qush', '#8e5cd9', 2, true, null),
  ('84d79148-1302-594a-87cf-d564ec728048', 'tinglash', 'Kuchli va mayin tovush', 'Karnay jaranglab, kuchli chalinadi. Alla esa mayin, ohista aytiladi. Musiqachilar kuchli tovushni «forte», mayin tovushni «piano» deb ataydi. Keling, sher kabi kuchli va mushukcha kabi mayin chapak chalamiz!', 'Standartlar: NCAS MU:Re7 (tinglash va tahlil), MU:Re8 (maʼnoni his qilish) · EYFS: «Expressive arts and design» · Kodály, Dalcroze · «Ilk qadam»: musiqani idrok etish

Yosh: 5–7 yosh

Maqsad: bola tovush kuchini (forte — piano) farqlaydi va oʻzi ham kuchli/mayin ijro eta oladi.

Mashgʻulot (10–15 daqiqa):
1) Pedagog bir kuyni avval kuchli, keyin mayin chaladi — bolalar «sher» yoki «mushukcha» rasmini koʻtaradi.
2) «Sher va mushukcha» chapak oʻyini: pedagog rasmni koʻrsatadi, bolalar mos kuchda chapak chaladi.
3) Karnayni oʻyinda chalib, bayram kuylari bilan tanishish.

Savollar: Qachon mayin kuylash kerak? Bayramda qanday cholgʻular kuchli chalinadi?

Kuzatish (baholash uchun): kuchli va mayin ijroni ataylab almashtira oladimi.', 'aziza', 'karnay', '#e2574c', 3, true, null),
  ('ff6a9719-0d3c-5f80-84cc-9261bd765a09', 'tinglash', 'Kuyning kayfiyati', 'Kuylar ham xuddi bizdek quvonadi, xafa boʻladi yoki tinchlanadi. Quvnoq kuy raqsga chorlaydi, mayin kuy uxlatadi, tantanali kuy esa bayramni eslatadi. Tinglang va kuyning kayfiyatini yuzingiz bilan koʻrsating!', 'Standartlar: NCAS MU:Re7 (tinglash va tahlil), MU:Re8 (maʼnoni his qilish) · EYFS: «Expressive arts and design» · Kodály, Dalcroze · «Ilk qadam»: musiqani idrok etish

Yosh: 5–7 yosh

Maqsad: bola kuy xarakterini (quvnoq, mayin, tantanali) aniqlaydi va soʻz yoki mimika bilan ifodalaydi.

Mashgʻulot (10–15 daqiqa):
1) Uch xil kuy tinglanadi; bolalar har biriga mos «kayfiyat yuzcha» kartasini tanlaydi.
2) Kuy kayfiyatiga mos harakat: quvnoqda sakrash, mayinda tebranish, tantanalida qadam tashlash.
3) «Zumrad va Qimmat» bekatidagi topshiriqlar.

Savollar: Bu kuyni eshitganda nima qilging keladi? Qaysi kuy bayramga mos?

Kuzatish (baholash uchun): kayfiyatni toʻgʻri nomlaydimi va fikrini 1–2 soʻz bilan asoslaydimi.', 'zumrad', 'quyosh', '#f5a623', 4, true, null),
  ('fbbe6586-9d67-5b7d-9779-33731924c8ec', 'kuylash', 'Ovozimiz — eng ajoyib cholgʻu', 'Hammamizda doim yonimizda yuradigan cholgʻu bor — bu ovozimiz! Kuylashdan oldin gul hidlagandek burun bilan chuqur nafas olamiz, yelkalarni koʻtarmaymiz. Keyin ohista «mmm» deb ovozimizni uygʻotamiz.', 'Standartlar: NCAS MU:Pr4–Pr6 (ijro: tanlash, mashq, taqdim etish) · EYFS ELG: «Sing a range of well-known nursery rhymes and songs» · Kodály (sol–mi, ona tilidagi xalq qoʻshiqlari) · «Ilk qadam»: kuylash

Yosh: 5–7 yosh

Maqsad: bola toʻgʻri nafas olishni va ovozni asrashni biladi, sol–mi kuychasini toza kuylaydi.

Mashgʻulot (10–15 daqiqa):
1) Nafas mashqi: «gulni hidlash» (burundan nafas) va «shamni puflash» (sekin nafas chiqarish) — 3 marta.
2) Ovozni uygʻotish: «mmm» deb mayin gʻingʻillash, keyin «mi-ya-u» boʻgʻinlari.
3) «Sol — Mi» kuychasini tinglab, ismlar bilan kuylash: «Ka-ta-ka, qay-da-san?» — «Shu-yer-da-man!»

Savollar: Ovozimizni qanday asraymiz? Qichqirib kuylash yaxshimi?

Kuzatish (baholash uchun): sol–mi oraligʻini toza takrorlaydimi, nafasni yelka koʻtarmasdan oladimi.', 'aziza', 'qush', '#e94f8a', 1, true, null),
  ('0e66470b-6eab-5510-8041-0fbf69084da3', 'kuylash', 'Alla — onalar qoʻshigʻi', 'Alla — onalar bolajonlarini uxlatayotganda aytadigan mayin qoʻshiq. Dunyodagi barcha xalqlarning oʻz allasi bor. Allani sekin va ohista, beshikni tebratgandek tebranib kuylaymiz.', 'Standartlar: NCAS MU:Pr4–Pr6 (ijro: tanlash, mashq, taqdim etish) · EYFS ELG: «Sing a range of well-known nursery rhymes and songs» · Kodály (sol–mi, ona tilidagi xalq qoʻshiqlari) · «Ilk qadam»: kuylash

Yosh: 5–7 yosh

Maqsad: bola allaning xarakterini (sekin, mayin, tebranuvchi) his qiladi va mayin ovozda kuylaydi.

Mashgʻulot (10–15 daqiqa):
1) Pedagog yoki ota-ona yozib bergan allani tinglash (audio faylni shu mavzuga yuklash mumkin).
2) Qoʻgʻirchoqni «uxlatish»: bolalar tebranib, mayin «alla-alla» deb kuylaydi.
3) Mashq kuyini tinglab, «Mi — Re — Do» pastga tushishini qoʻl bilan koʻrsatish.

Savollar: Alla nima uchun sekin aytiladi? Sizga kim alla aytib bergan?

Kuzatish (baholash uchun): ovoz kuchini mayin saqlay oladimi, tebranish ritmini ushlaydimi.', 'zumrad', 'oy', '#16a5a5', 2, true, null),
  ('4fb82633-f6e7-5199-b6e9-474ad63e6639', 'kuylash', 'Sado: men kuylayman — sen takrorla', 'Togʻda baqirsangiz, tovush qaytib keladi — bu sado. Keling, sado oʻyinini oʻynaymiz: men kuy kuylayman, siz esa xuddi shunday takrorlaysiz. Diqqat bilan tinglang!', 'Standartlar: NCAS MU:Pr4–Pr6 (ijro: tanlash, mashq, taqdim etish) · EYFS ELG: «Sing a range of well-known nursery rhymes and songs» · Kodály (sol–mi, ona tilidagi xalq qoʻshiqlari) · «Ilk qadam»: kuylash

Yosh: 5–7 yosh

Maqsad: bola qisqa kuychani eshitib, aniq takrorlaydi (musiqiy xotira va eshitish).

Mashgʻulot (10–15 daqiqa):
1) Pedagog 3 notali kuychani «la» boʻgʻinida kuylaydi — guruh takrorlaydi, keyin bittadan bola.
2) Bir bola «boshlovchi» boʻlib, oʻz kuychasini aytadi, qolganlar takrorlaydi.
3) Oʻyindagi «kuyni takrorlash» mashqi (cholgʻu oʻyinlari).

Savollar: Sado qayerda eshitiladi? Kuyni takrorlash uchun nima qilish kerak?

Kuzatish (baholash uchun): 3–4 notali kuychani nota yoʻnalishini saqlab takrorlaydimi.', 'bobo', 'daraxt', '#2bb673', 3, true, null),
  ('99653d30-c5d4-5bae-bb70-b794c07a8c95', 'ritm', 'Yurak urishi — ritm', 'Qoʻlingizni koʻkragingizga qoʻying. Tuk-tuk, tuk-tuk — bu yuragingiz! U bir tekis uradi, xuddi musiqadagi ritm kabi. Keling, yurak urishi kabi bir tekis chapak chalamiz, keyin tizzalarimizga uramiz.', 'Standartlar: NCAS MU:Pr4 (ritm va puls), MU:Re7 · EYFS ELG: «…try to move in time with music» · Orff (tana perkussiyasi, nutq ritmi), Dalcroze (evritmika) · «Ilk qadam»: musiqiy-ritmik harakatlar

Yosh: 5–7 yosh

Maqsad: bola musiqaning bir tekis pulsini his qiladi va chapak, qadam yoki doirada ushlab turadi.

Mashgʻulot (10–15 daqiqa):
1) Yurak urishini his qilish, keyin pedagog doirasiga qoʻshilib bir tekis chapak chalish.
2) Tana perkussiyasi (Orff): chapak — tizza — chapak — tizza; soʻzlar ritmi: «ol-ma», «tar-vuz», «do-i-ra».
3) «Uzun va qisqa» kuyini tinglab, uzun notada qoʻlni yoyish, qisqada chapak chalish.

Savollar: Ritm nimaga oʻxshaydi? Ismingizda nechta boʻgʻin bor? Chapak bilan koʻrsating.

Kuzatish (baholash uchun): 8 ta zarbni tezlashtirmasdan bir tekis chalay oladimi.', 'usta', 'doira', '#e2574c', 1, true, null),
  ('e9c8aeb8-9131-5c39-a78c-9e9e757b5c14', 'ritm', 'Tez va sekin kuy', 'Quyoncha tez-tez sakraydi, toshbaqa esa sekin-sekin yuradi. Musiqa ham tez yoki sekin boʻladi. Tez kuyda quyonchadek yuguramiz, sekin kuyda esa toshbaqadek ohista qadam tashlaymiz!', 'Standartlar: NCAS MU:Pr4 (ritm va puls), MU:Re7 · EYFS ELG: «…try to move in time with music» · Orff (tana perkussiyasi, nutq ritmi), Dalcroze (evritmika) · «Ilk qadam»: musiqiy-ritmik harakatlar

Yosh: 5–7 yosh

Maqsad: bola tempni (tez — sekin) farqlaydi va harakatini kuy tezligiga moslaydi.

Mashgʻulot (10–15 daqiqa):
1) Bitta kuyni ikki xil tezlikda tinglash (quyida ikkita nota yozuvi bor).
2) «Quyon va toshbaqa» oʻyini: kuy tezligiga qarab yugurish yoki sekin yurish.
3) «Raqs va ritm oroli» sayohatidagi topshiriqlar.

Savollar: Qaysi kuyda raqs tushish qulay? Alla tezmi yoki sekinmi?

Kuzatish (baholash uchun): tezlik oʻzgarganda harakatini darhol oʻzgartiradimi.', 'chol', 'kapalak', '#f5a623', 2, true, null),
  ('663860e9-e144-5e97-915f-380f283fe34f', 'ritm', 'Musiqaga mos harakat', 'Musiqa tanamizni ham harakatga keltiradi! Mayin kuyda kapalakdek uchamiz, kuchli kuyda qadam tashlaymiz, kuy toʻxtasa — haykal boʻlib qotamiz. Diqqat bilan tinglang!', 'Standartlar: NCAS MU:Pr4 (ritm va puls), MU:Re7 · EYFS ELG: «…try to move in time with music» · Orff (tana perkussiyasi, nutq ritmi), Dalcroze (evritmika) · «Ilk qadam»: musiqiy-ritmik harakatlar

Yosh: 5–7 yosh

Maqsad: bola musiqa xarakteri va toʻxtashiga mos harakat qiladi (Dalcroze evritmikasi).

Mashgʻulot (10–15 daqiqa):
1) «Haykal» oʻyini: musiqa chalinsa raqs, toʻxtasa — qotib qolish.
2) Mayin kuyda «kapalak», kuchli kuyda «askar» harakatlari.
3) DJ pultida oʻzimiz raqs kuyi yaratib, unga harakat qilish.

Savollar: Musiqa toʻxtaganini qanday bildingiz? Qaysi kuyga qanday harakat mos?

Kuzatish (baholash uchun): musiqa toʻxtaganda 1–2 soniyada qotadimi, harakat xarakterga mosmi.', 'aziza', 'kapalak', '#2bb673', 3, true, null),
  ('1e368bbd-074d-504b-9e21-5492491127e4', 'cholgu', 'Cholgʻular oilasi', 'Cholgʻular ham oila boʻlib yashaydi! Torli cholgʻular — dutor, rubob, tanbur — torini chertib chalinadi. Puflab chalinadigan cholgʻular — nay, surnay, karnay. Urib chalinadigan cholgʻular — doira va nogʻora. Qaysi oilani eng yaxshi koʻrasiz?', 'Standartlar: NCAS MU:Re7 (tovush tembrini ajratish), MU:Cn11 (madaniy bogʻliqlik) · EYFS: «Exploring and using media and materials» · Orff (cholgʻularda ijro) · «Ilk qadam»: bolalar cholgʻularida chalish

Yosh: 5–7 yosh

Maqsad: bola cholgʻularni chalinish usuliga koʻra uch guruhga ajratadi va tembrini eshitib taniydi.

Mashgʻulot (10–15 daqiqa):
1) Cholgʻu rasmlarini uch «uy»ga joylash: torli, puflab chalinadigan, urib chalinadigan.
2) Oʻyindagi cholgʻularni chalib, ovozini tinglash; har bir oiladan bittasini tanlash.
3) «Cholgʻular vodiysi» sayohati.

Savollar: Nay qanday chalinadi? Gʻijjak dutordan nimasi bilan farq qiladi?

Kuzatish (baholash uchun): 6 cholgʻudan nechtasini toʻgʻri guruhga ajratadi, 3 cholgʻuni ovozidan taniydimi.', 'usta', 'dutor', '#c0862f', 1, true, null),
  ('a9af3a5c-b7f9-59f9-88c3-434e2fe13ff1', 'cholgu', 'Milliy cholgʻularimiz', 'Ota-bobolarimiz yuzlab yillar davomida ajoyib cholgʻular yasashgan: dutor, rubob, tanbur, gʻijjak, chang, nay, surnay, karnay, doira va nogʻora. Ularni usta-hunarmandlar yogʻoch, teri va torlardan qoʻlda yasaydi.', 'Standartlar: NCAS MU:Re7 (tovush tembrini ajratish), MU:Cn11 (madaniy bogʻliqlik) · EYFS: «Exploring and using media and materials» · Orff (cholgʻularda ijro) · «Ilk qadam»: bolalar cholgʻularida chalish

Yosh: 5–7 yosh

Maqsad: bola 5–6 ta milliy cholgʻuni nomi, koʻrinishi va ovozidan taniydi.

Mashgʻulot (10–15 daqiqa):
1) Cholgʻu rasmlari bilan «Bu qaysi cholgʻu?» oʻyini.
2) Oʻyindagi cholgʻu viktorinasi: ovozini eshitib, rasmini topish.
3) Ota-onalar bilan: uyda yoki toʻyda qaysi cholgʻularni koʻrganini soʻrash.

Savollar: Toʻyda qaysi cholgʻular chalinadi? Cholgʻularni kim yasaydi?

Kuzatish (baholash uchun): cholgʻuni ovozidan taniydimi (5 tadan nechtasi).', 'bobo', 'rubob', '#16a5a5', 2, true, null),
  ('f8dd1c5d-0cb0-5f00-8a4f-3f1db6896b8d', 'cholgu', 'Dunyo cholgʻulari', 'Dunyoning har bir burchagida oʻz cholgʻulari bor. Fortepianoda oq va qora klavishlar bor, skripka kamon bilan chalinadi, gitara torlarini chertib chalishadi. Ular bizning cholgʻularimizga ham oʻxshaydi: skripka — gʻijjakka, gitara — dutorga!', 'Standartlar: NCAS MU:Re7 (tovush tembrini ajratish), MU:Cn11 (madaniy bogʻliqlik) · EYFS: «Exploring and using media and materials» · Orff (cholgʻularda ijro) · «Ilk qadam»: bolalar cholgʻularida chalish

Yosh: 5–7 yosh

Maqsad: bola dunyo cholgʻularini milliy cholgʻular bilan taqqoslaydi (oʻxshashlik va farq).

Mashgʻulot (10–15 daqiqa):
1) Fortepiano, skripka, gitara, baraban rasmlarini koʻrsatish (rasmlarni shu mavzuga yuklash mumkin).
2) «Juftini top»: skripka — gʻijjak, gitara — dutor, baraban — nogʻora, fleyta — nay.
3) Orkestr haqida suhbat: dirijyor nima qiladi?

Savollar: Skripka bilan gʻijjakning qanday oʻxshash tomoni bor? Orkestrni kim boshqaradi?

Kuzatish (baholash uchun): kamida 3 juftlikni toʻgʻri topadimi va oʻxshashlikni tushuntiradimi.', 'aziza', 'kema', '#3aa0e0', 3, true, null),
  ('345d8a49-c3f4-5c2c-9973-0bf43fa7b9f9', 'savod', 'Yetti nota', 'Musiqada yettita nota bor: Do, Re, Mi, Fa, Sol, Lya, Si. Ular zinapoyaning pogʻonalariga oʻxshaydi — har biri oldingisidan biroz balandroq. Keyin yana Do keladi, lekin bu safar balandroq!', 'Standartlar: NCAS MU:Cr2 (gʻoyani belgilar yoki nota bilan yozish), MU:Pr4 (musiqiy belgilarni tushunish) · Kodály (solfedjio, ritm hecalari) · «Ilk qadam»: musiqiy tasavvurlar

Yosh: 5–7 yosh

Maqsad: bola yetti nota nomini tartib bilan aytadi va zinapoya boʻylab koʻtarilish/tushishni his qiladi.

Mashgʻulot (10–15 daqiqa):
1) Notalarni kuylab, har bir notada bir pogʻona yuqoriga qadam tashlash (zinapoya yoki polga yopishtirilgan chiziqlar).
2) Kodály qoʻl belgilari bilan Do, Mi, Sol ni koʻrsatish.
3) Bastakorda notalarni rangli kataklarga joylab, tinglash.

Savollar: Do dan keyin qaysi nota keladi? Eng baland nota qaysi?

Kuzatish (baholash uchun): nota nomlarini tartib bilan aytadimi, Do — Sol — Do2 ni qoʻl belgisi bilan koʻrsatadimi.', 'zumrad', 'nota', '#8e5cd9', 1, true, null),
  ('e33d93ce-d725-5a63-b026-a6d65e6be4b9', 'savod', 'Nota yoʻli va pauza', 'Notalar besh chiziqli «uycha» — nota yoʻlida yashaydi. Nota qanchalik yuqorida tursa, tovush shunchalik baland boʻladi. Qora nota qisqa, ichi oq nota esa uzunroq yangraydi. Pauza — bu kuyning dam olishi.', 'Standartlar: NCAS MU:Cr2 (gʻoyani belgilar yoki nota bilan yozish), MU:Pr4 (musiqiy belgilarni tushunish) · Kodály (solfedjio, ritm hecalari) · «Ilk qadam»: musiqiy tasavvurlar

Yosh: 5–7 yosh

Maqsad: bola nota yoʻlida yuqori/past notani, uzun/qisqa notani va pauzani farqlaydi.

Mashgʻulot (10–15 daqiqa):
1) Polda besh chiziqli «nota yoʻli» chizib, bolalar «nota» boʻlib chiziqlarga turadi.
2) «Uzun, qisqa va pauza» kuyini tinglab: qisqa notada chapak, uzun notada qoʻlni choʻzish, pauzada barmoqni labga qoʻyish.
3) Bastakordagi «Notani top» oʻyini.

Savollar: Nota yoʻlida nechta chiziq bor? Pauzada nima qilamiz?

Kuzatish (baholash uchun): pauzada jim turadimi, uzun va qisqa notani harakat bilan farqlaydimi.', 'usta', 'yulduz', '#e94f8a', 2, true, null),
  ('7bc998fa-3a6f-533f-86fc-a2cac8666a8a', 'ijod', 'Oʻz kuyimizni yaratamiz', 'Bastakor — kuy oʻylab topadigan odam. Siz ham bastakor boʻla olasiz! Notalarni tanlang: yuqoriga chiqing, pastga tushing, oxirida esa Do ga qayting — kuyingiz uyiga qaytgandek boʻladi.', 'Standartlar: NCAS MU:Cr1 (tasavvur qilish), MU:Cr2 (rejalash va yaratish), MU:Cr3 (yaxshilash va taqdim etish) · EYFS ELG: «Being imaginative and expressive» · Orff (improvizatsiya) · «Ilk qadam»: musiqiy ijodkorlik

Yosh: 5–7 yosh

Maqsad: bola 4 taktli oddiy kuy tuzadi, uni chalib eshittiradi va nomini qoʻyadi.

Mashgʻulot (10–15 daqiqa):
1) Pedagog «savol — javob» kuyini koʻrsatadi: birinchi takt yuqoriga, oxirgisi Do ga qaytadi.
2) Bolalar juft boʻlib Bastakorda kuy tuzadi va unga nom beradi.
3) Kichik «kontsert»: har bir juftlik kuyini guruhga eshittiradi, boshqalar 1 ta yoqqan joyini aytadi.

Savollar: Kuyingiz qanday kayfiyatda? Kuyni qanday tugatsak, tugallangandek eshitiladi?

Kuzatish (baholash uchun): kuy tuza oladimi, uni oʻzgartirib yaxshilaydimi, boshqalarga taqdim etadimi.', 'zumrad', 'yulduz', '#f5a623', 1, true, null),
  ('76dd4d5f-abab-5b7b-bc5b-9859b7eb635d', 'ijod', 'Tovushli ertak', 'Ertakni tovushlar bilan aytib beramiz! Yomgʻir yogʻsa — barmoqlar bilan chertamiz, momaqaldiroq — oyoq bilan tepamiz, mushuk — «miyov» deymiz, shamol — «shuv-shuv» qilamiz. Har bir qahramonga oʻz tovushini tanlang!', 'Standartlar: NCAS MU:Cr1 (tasavvur qilish), MU:Cr2 (rejalash va yaratish), MU:Cr3 (yaxshilash va taqdim etish) · EYFS ELG: «Being imaginative and expressive» · Orff (improvizatsiya) · «Ilk qadam»: musiqiy ijodkorlik

Yosh: 5–7 yosh

Maqsad: bola ertak qahramonlari va hodisalariga mos tovush (cholgʻu, tana, ovoz) tanlaydi.

Mashgʻulot (10–15 daqiqa):
1) Qisqa ertak oʻqiladi; bolalar har bir qahramonga tovush tanlaydi.
2) Ertak qayta aytiladi — qahramon nomi eshitilganda bolalar oʻz tovushini chiqaradi.
3) DJ pultidagi effektlar bilan ertakka «fon» yaratish.

Savollar: Boʻri qanday tovush bilan keladi? Yomgʻirni qaysi cholgʻu bilan koʻrsatamiz?

Kuzatish (baholash uchun): tovush tanlovini asoslaydimi, oʻz navbatini kutib ijro etadimi.', 'chol', 'mushuk', '#2bb673', 2, true, null),
  ('e6ac3518-6795-5087-8005-be0d6b047c12', 'madaniyat', 'Maqomlar — buyuk meros', 'Maqomlar — xalqimizning eng qadimiy va ulugʻvor kuylari. Ularni hofizlar kuylaydi, sozandalar tanbur, dutor, gʻijjak, nay va doirada chaladi. «Shashmaqom» oltita maqom degani — uni butun dunyo qadrlaydi.', 'Standartlar: NCAS MU:Cn10 (shaxsiy tajriba bilan bogʻlash), MU:Cn11 (madaniyat va tarix bilan bogʻlash) · EYFS: «Understanding the world — people, culture and communities» · Kodály (milliy merosdan boshlash) · «Ilk qadam»: milliy qadriyatlar

Yosh: 5–7 yosh

Maqsad: bola maqom — milliy merosimiz ekanini, uni hofiz va sozandalar ijro etishini biladi.

Mashgʻulot (10–15 daqiqa):
1) Maqom yozuvidan qisqa parcha tinglash (audio yoki videoni shu mavzuga yuklash mumkin).
2) Ijrochilarni sanash: hofiz, tanbur, dutor, gʻijjak, nay, doira — rasmlar bilan.
3) «Maqomlar saroyi» sayohati.

Savollar: «Shash» soʻzi nimani bildiradi? Maqomni kim kuylaydi?

Kuzatish (baholash uchun): maqom ijrochilari va cholgʻularidan 3 tasini ayta oladimi.', 'bobo', 'anor', '#8e5cd9', 1, true, null),
  ('b41f73c5-49d3-50c7-ab85-de5a6ca834d1', 'madaniyat', 'Xalq qoʻshiqlari va bayramlar', 'Har bir ishning, har bir bayramning oʻz qoʻshigʻi bor: mehnat qoʻshiqlari, toʻy qoʻshigʻi «Yor-yor», bahor bayrami Navroʻz qoʻshiqlari. Bu qoʻshiqlarni bitta odam yozmagan — ular ogʻizdan-ogʻizga oʻtib, bizgacha yetib kelgan.', 'Standartlar: NCAS MU:Cn10 (shaxsiy tajriba bilan bogʻlash), MU:Cn11 (madaniyat va tarix bilan bogʻlash) · EYFS: «Understanding the world — people, culture and communities» · Kodály (milliy merosdan boshlash) · «Ilk qadam»: milliy qadriyatlar

Yosh: 5–7 yosh

Maqsad: bola xalq qoʻshigʻi nima ekanini va ular qaysi voqealarda aytilishini biladi.

Mashgʻulot (10–15 daqiqa):
1) Bobo-buvilardan bitta xalq qoʻshigʻini yozib kelish (audio faylni shu mavzuga yuklash mumkin).
2) Qoʻshiqni tinglab, u qaysi voqeaga tegishli ekanini topish: toʻy, mehnat, Navroʻz, alla.
3) «Xalq qoʻshiqlari qishlogʻi» va «Bayram kuylari» sayohatlari.

Savollar: Navroʻzda qanday qoʻshiqlar aytiladi? Xalq qoʻshigʻini kim yaratgan?

Kuzatish (baholash uchun): qoʻshiq va voqeani toʻgʻri bogʻlaydimi, oilasidagi anʼanani aytib bera oladimi.', 'dehqon', 'gul', '#e2574c', 2, true, null),
  ('f7d2988d-33e7-5d4e-ad28-10caa7be6d6a', 'madaniyat', 'Dunyo bolalari kuylaydi', 'Dunyoning hamma joyida bolalar kuylaydi va raqs tushadi. Baʼzi kuylarni turli mamlakatlardagi bolalar har xil tilda kuylashadi. Keling, butun dunyoga mashhur ikki kuyni tinglaymiz!', 'Standartlar: NCAS MU:Cn10 (shaxsiy tajriba bilan bogʻlash), MU:Cn11 (madaniyat va tarix bilan bogʻlash) · EYFS: «Understanding the world — people, culture and communities» · Kodály (milliy merosdan boshlash) · «Ilk qadam»: milliy qadriyatlar

Yosh: 5–7 yosh

Maqsad: bola musiqa barcha xalqlarni birlashtirishini his qiladi va mashhur kuylarni taniydi.

Mashgʻulot (10–15 daqiqa):
1) «Yulduzcha» kuyini tinglash va «Do Do Sol Sol» ni birga kuylash.
2) Bethovenning «Shodlik qasidasi» kuyini tinglab, uning tantanali kayfiyatini aytish.
3) Kuylarni Bastakorda ochib, boshqa cholgʻuda chalib koʻrish.

Savollar: Bu kuyni avval eshitganmisiz? Nega turli xalqlar bir xil kuyni kuylaydi?

Kuzatish (baholash uchun): kuyni taniydimi, bir qismini toza kuylaydimi.', 'aziza', 'kema', '#3aa0e0', 3, true, null)
on conflict (id) do nothing;

insert into public.topic_items (id, topic_id, kind, title, data, ord) values
  ('7a3b85e9-7da9-5eca-ae91-aee6c24b52eb', '9874f395-eccb-541e-a400-94a741248880', 'fact', '', $j${"text":"Tovush — havoning titrashi. Tor yoki doira terisi titraganda havo ham titraydi va bu titrash quloqimizga yetib keladi.","ai":false}$j$::jsonb, 1),
  ('46117232-83cb-5321-bcb2-4ff289158ab7', '9874f395-eccb-541e-a400-94a741248880', 'fact', '', $j${"text":"Musiqiy tovushning balandligi bor — uni kuylab takrorlash mumkin. Shovqinni esa kuylab boʻlmaydi.","ai":false}$j$::jsonb, 2),
  ('99ffdabe-5c07-5b87-8dfd-5c765cf5acc7', '9874f395-eccb-541e-a400-94a741248880', 'fact', '', $j${"text":"Quloqlarimizni asrash kerak: juda baland tovushdan uzoq turing va quloqni hech qachon qattiq narsa bilan kovlamang.","ai":false}$j$::jsonb, 3),
  ('f25a0a9a-9046-52ed-85a4-44467b91a3f3', '9874f395-eccb-541e-a400-94a741248880', 'link', '«Xazina» bekatida tovushlarni saralaymiz', $j${"href":"#xarita"}$j$::jsonb, 4),
  ('e504ec95-859b-508a-8bee-0f016052833b', '9874f395-eccb-541e-a400-94a741248880', 'link', 'Cholgʻular sahnasida tovushlarni tinglaymiz', $j${"href":"#ustaxona"}$j$::jsonb, 5),
  ('c1149691-ca62-548d-8f32-b9c23c519354', '4367c26c-69af-5744-b0b9-e6f585665b9f', 'fact', '', $j${"text":"Kichkina qoʻngʻiroqcha baland, katta nogʻora esa past ovoz chiqaradi.","ai":false}$j$::jsonb, 1),
  ('39a8f503-0af8-5c26-af64-3e5584d67a1a', '4367c26c-69af-5744-b0b9-e6f585665b9f', 'fact', '', $j${"text":"Ingichka va kalta tor baland, yoʻgʻon va uzun tor past tovush beradi.","ai":false}$j$::jsonb, 2),
  ('1e21910d-b98e-5cbe-a937-f655f1abf645', '4367c26c-69af-5744-b0b9-e6f585665b9f', 'fact', '', $j${"text":"Qushlar baland ovozda sayraydi, filning ovozi esa juda past boʻladi.","ai":false}$j$::jsonb, 3),
  ('6f75b465-a80a-5f5f-99f4-954f69f10f1c', '4367c26c-69af-5744-b0b9-e6f585665b9f', 'notes', 'Zinapoya: yuqoriga va pastga', $j${"notes":[0,1,2,3,4,5,6,7,7,6,5,4,3,2,1,0],"inst":"nay","bpm":90}$j$::jsonb, 4),
  ('3570c4b4-cf4d-59ab-934c-9f9dd44553f7', '4367c26c-69af-5744-b0b9-e6f585665b9f', 'notes', 'Baland — past', $j${"notes":[0,null,7,null,0,null,7,null,7,0,7,0,7,-1,0,-1],"inst":"dutor","bpm":90}$j$::jsonb, 5),
  ('7f10ffdb-e469-53f3-a367-45e6988a6872', '4367c26c-69af-5744-b0b9-e6f585665b9f', 'link', 'Cholgʻu oʻyinlari', $j${"href":"#uskunalar-oyin"}$j$::jsonb, 6),
  ('fc7dcf5f-2d0c-5d9e-9ea8-61f3d17ca7c4', '84d79148-1302-594a-87cf-d564ec728048', 'fact', '', $j${"text":"«Piano» italyancha «mayin, ohista» degani. Fortepiano cholgʻusi ham mayin, ham kuchli chala olgani uchun shunday nomlangan.","ai":false}$j$::jsonb, 1),
  ('7e4e3d32-e7b3-53ea-b2ab-9c73d3ed9dcd', '84d79148-1302-594a-87cf-d564ec728048', 'fact', '', $j${"text":"Karnay — eng baland ovozli milliy cholgʻularimizdan biri. Uning ovozi uzoq-uzoqlarga eshitiladi.","ai":false}$j$::jsonb, 2),
  ('d54afe58-fde8-55c7-9ece-18fe310e0c9b', '84d79148-1302-594a-87cf-d564ec728048', 'fact', '', $j${"text":"Bola uxlaganda alla mayin aytiladi, bayramda esa karnay-surnay kuchli yangraydi.","ai":false}$j$::jsonb, 3),
  ('61887e71-5dee-5222-ad1d-c0762185637d', '84d79148-1302-594a-87cf-d564ec728048', 'link', 'Karnayni chalib koʻrish', $j${"href":"#uskuna-karnay"}$j$::jsonb, 4),
  ('1e2755e2-8e82-599e-b4b6-d365c141052d', '84d79148-1302-594a-87cf-d564ec728048', 'link', 'Sayohat: Bayram kuylari', $j${"href":"#xarita-bayram"}$j$::jsonb, 5),
  ('59e2d8e1-0d52-5a45-9ed8-c93ce59f380d', 'ff6a9719-0d3c-5f80-84cc-9261bd765a09', 'fact', '', $j${"text":"Tez va baland kuylar odatda quvnoq eshitiladi, sekin va mayin kuylar esa tinch va mungli.","ai":false}$j$::jsonb, 1),
  ('93b93e0d-8e95-5291-bc8c-9e7b7992d29d', 'ff6a9719-0d3c-5f80-84cc-9261bd765a09', 'fact', '', $j${"text":"Musiqa kayfiyatimizni oʻzgartira oladi: quvnoq kuy eshitsak, oʻzimiz ham jilmayib qoʻyamiz.","ai":false}$j$::jsonb, 2),
  ('f421395e-ab92-5e70-a361-3734de597096', 'ff6a9719-0d3c-5f80-84cc-9261bd765a09', 'fact', '', $j${"text":"Multfilmlarda musiqa nima boʻlayotganini his qilishga yordam beradi: qoʻrqinchli joyda past, quvnoq joyda tez kuy yangraydi.","ai":false}$j$::jsonb, 3),
  ('2053da40-e88d-568c-86fb-b6a68cdf884d', 'ff6a9719-0d3c-5f80-84cc-9261bd765a09', 'link', '«Zumrad va Qimmat» bekatida kuy kayfiyatini topamiz', $j${"href":"#xarita"}$j$::jsonb, 4),
  ('42dae451-a4ee-5acf-90fe-895bee57f206', 'fbbe6586-9d67-5b7d-9779-33731924c8ec', 'fact', '', $j${"text":"Ovozimiz tomogʻimizdagi ikki kichkina parda — ovoz paylari titraganda paydo boʻladi.","ai":false}$j$::jsonb, 1),
  ('a1d02af2-50d5-558d-b02f-c72af2cecf7d', 'fbbe6586-9d67-5b7d-9779-33731924c8ec', 'fact', '', $j${"text":"Kuylashdan oldin ovozni qizdirish kerak — xuddi sportchilar mashqdan oldin badanini qizdirgani kabi.","ai":false}$j$::jsonb, 2),
  ('2d48142d-1ed1-5c5a-b176-5b67a3ee9fe4', 'fbbe6586-9d67-5b7d-9779-33731924c8ec', 'fact', '', $j${"text":"Qichqirib kuylash ovozga zarar beradi. Chiroyli qoʻshiq mayin va toza ovozda aytiladi.","ai":false}$j$::jsonb, 3),
  ('763b6499-f943-596e-99ca-6457170dbf7a', 'fbbe6586-9d67-5b7d-9779-33731924c8ec', 'notes', 'Ovoz mashqi: Sol — Mi', $j${"notes":[4,2,null,null,4,2,null,null,4,4,2,2,4,2,null,null],"inst":"nay","bpm":84}$j$::jsonb, 4),
  ('d2484360-4636-5277-9def-7400aee4ea42', 'fbbe6586-9d67-5b7d-9779-33731924c8ec', 'link', 'Sayohat: Xalq qoʻshiqlari qishlogʻi', $j${"href":"#xarita-qoshiq"}$j$::jsonb, 5),
  ('5e8b096f-3029-54a3-89b2-e3ad295f8d7d', '0e66470b-6eab-5510-8041-0fbf69084da3', 'fact', '', $j${"text":"Alla dunyodagi eng qadimiy qoʻshiqlardan biri. Uni har bir xalq oʻz tilida kuylaydi.","ai":false}$j$::jsonb, 1),
  ('91417cbb-1de8-5912-80fb-e5ef1ade5c74', '0e66470b-6eab-5510-8041-0fbf69084da3', 'fact', '', $j${"text":"Allaning sekin, tebranuvchi ritmi bolani tinchlantiradi va uyquga chorlaydi.","ai":false}$j$::jsonb, 2),
  ('fef4f7f7-26ba-58a2-bbc5-94064ae244a4', '0e66470b-6eab-5510-8041-0fbf69084da3', 'fact', '', $j${"text":"Oʻzbek allalarida ona bolasiga ezgu tilaklar tilaydi: sogʻ-salomat, aqlli va mehribon boʻlishini.","ai":false}$j$::jsonb, 3),
  ('99ee0a84-39aa-5e27-8136-a21ec8884939', '0e66470b-6eab-5510-8041-0fbf69084da3', 'notes', 'Mayin alla (mashq kuyi)', $j${"notes":[2,1,0,-1,2,1,0,-1,1,1,2,1,0,-1,null,null],"inst":"dutor","bpm":72}$j$::jsonb, 4),
  ('3c14543a-d58a-5123-95f5-f6fb69295e3e', '0e66470b-6eab-5510-8041-0fbf69084da3', 'link', 'Sayohat: Xalq qoʻshiqlari qishlogʻi', $j${"href":"#xarita-qoshiq"}$j$::jsonb, 5),
  ('da56ea41-badc-5e35-b153-9af4f3345dcf', '4fb82633-f6e7-5199-b6e9-474ad63e6639', 'fact', '', $j${"text":"Sado tovush togʻ yoki baland devorga urilib, orqaga qaytganda eshitiladi.","ai":false}$j$::jsonb, 1),
  ('34ade629-6772-5e83-b12a-8e8ebd3189a2', '4fb82633-f6e7-5199-b6e9-474ad63e6639', 'fact', '', $j${"text":"Musiqachilar kuyni avval tinglab, keyin takrorlab oʻrganadi. Siz ham shunday qila olasiz!","ai":false}$j$::jsonb, 2),
  ('32415821-5903-599e-ab27-0f3f7defb416', '4fb82633-f6e7-5199-b6e9-474ad63e6639', 'fact', '', $j${"text":"Koʻrshapalak va delfinlar sado yordamida qorongʻida ham yoʻl topadi.","ai":false}$j$::jsonb, 3),
  ('2621cfd2-a695-5a60-b619-f20f652a476f', '4fb82633-f6e7-5199-b6e9-474ad63e6639', 'notes', 'Sado mashqi', $j${"notes":[0,2,4,null,0,2,4,null,4,2,0,null,4,2,0,null],"inst":"chang","bpm":88}$j$::jsonb, 4),
  ('0300eca8-a4ed-5f88-b748-daacc139dc82', '4fb82633-f6e7-5199-b6e9-474ad63e6639', 'link', 'Kuyni takrorlash oʻyini', $j${"href":"#uskunalar-oyin"}$j$::jsonb, 5),
  ('4ff85c2c-957d-5065-84cd-9ee9612df84d', '99653d30-c5d4-5bae-bb70-b794c07a8c95', 'fact', '', $j${"text":"Musiqaning bir tekis «yuragi» bor — u puls deyiladi. Biz unga qarab qadam tashlaymiz va chapak chalamiz.","ai":false}$j$::jsonb, 1),
  ('7646b2ff-3f61-50dd-b780-13b1bd949d6f', '99653d30-c5d4-5bae-bb70-b794c07a8c95', 'fact', '', $j${"text":"Doira — ritmni ushlab turuvchi milliy cholgʻu. Doirachi oʻrtasiga urib «bum», chetiga urib «tak» tovushini chiqaradi.","ai":false}$j$::jsonb, 2),
  ('eb02187d-6784-5a06-a7c2-98bd8bb0dfc2', '99653d30-c5d4-5bae-bb70-b794c07a8c95', 'fact', '', $j${"text":"Gapirganimizda ham ritm bor: «ol-ma» — ikki boʻgʻin, ikki chapak!","ai":false}$j$::jsonb, 3),
  ('469c1174-973a-5234-b9ea-c1112e21c195', '99653d30-c5d4-5bae-bb70-b794c07a8c95', 'notes', 'Uzun va qisqa', $j${"notes":[0,-1,0,-1,0,0,0,0,4,-1,4,-1,4,4,4,4],"inst":"dutor","bpm":92}$j$::jsonb, 4),
  ('59267bcf-b12b-5282-93fa-3fe30160dabd', '99653d30-c5d4-5bae-bb70-b794c07a8c95', 'link', 'Doirani chalib koʻrish', $j${"href":"#uskuna-doira"}$j$::jsonb, 5),
  ('1ebf3970-5479-5b28-a0ac-874a0817fbd1', '99653d30-c5d4-5bae-bb70-b794c07a8c95', 'link', 'Ustaxonada doira usulini tuzamiz', $j${"href":"#ustaxona"}$j$::jsonb, 6),
  ('2973ed44-abcf-54f0-ac3a-5f5aa1574d5b', 'e9c8aeb8-9131-5c39-a78c-9e9e757b5c14', 'fact', '', $j${"text":"Musiqachilar tez va quvnoq kuyni «allegro», sekin kuyni «adagio» deb ataydi. Bu soʻzlar italyan tilidan olingan.","ai":false}$j$::jsonb, 1),
  ('dd701f6e-a668-5940-a9fa-bf23dba9e65c', 'e9c8aeb8-9131-5c39-a78c-9e9e757b5c14', 'fact', '', $j${"text":"Kuyning tezligini metronom degan asbob koʻrsatadi: u «tik-tak» qilib, bir tekis urib turadi.","ai":false}$j$::jsonb, 2),
  ('6c9855d8-93c5-58b7-8c14-e01234db8db6', 'e9c8aeb8-9131-5c39-a78c-9e9e757b5c14', 'fact', '', $j${"text":"Raqs kuylari koʻpincha tez, allalar esa sekin boʻladi.","ai":false}$j$::jsonb, 3),
  ('b31d8740-fbd9-5863-96f6-0c008a1d5d0f', 'e9c8aeb8-9131-5c39-a78c-9e9e757b5c14', 'notes', 'Bir kuy — tez (allegro)', $j${"notes":[0,2,4,2,0,2,4,2,1,3,5,3,4,-1,7,-1],"inst":"rubob","bpm":140}$j$::jsonb, 4),
  ('e6c73842-d91a-521b-af01-8948f62cb3ad', 'e9c8aeb8-9131-5c39-a78c-9e9e757b5c14', 'notes', 'Oʻsha kuy — sekin (adagio)', $j${"notes":[0,2,4,2,0,2,4,2,1,3,5,3,4,-1,7,-1],"inst":"rubob","bpm":66}$j$::jsonb, 5),
  ('7309e572-8603-5705-99b3-329740f549bb', 'e9c8aeb8-9131-5c39-a78c-9e9e757b5c14', 'link', 'Sayohat: Raqs va ritm oroli', $j${"href":"#xarita-raqs"}$j$::jsonb, 6),
  ('afc6fa6b-0ad2-51e1-bfa1-f34ffe2c29e3', '663860e9-e144-5e97-915f-380f283fe34f', 'fact', '', $j${"text":"Oʻzbek raqsida qoʻl va bilaklar harakati juda chiroyli: raqqosalar doiraning har bir zarbiga mos harakat qiladi.","ai":false}$j$::jsonb, 1),
  ('172b6dcd-4657-510b-b136-91698de7d23f', '663860e9-e144-5e97-915f-380f283fe34f', 'fact', '', $j${"text":"«Haykal» oʻyini quloqni charxlaydi: musiqa toʻxtagan zahoti qotish uchun diqqat bilan tinglash kerak.","ai":false}$j$::jsonb, 2),
  ('69a75226-1f23-5fbb-a918-3dbfc413b0fd', '663860e9-e144-5e97-915f-380f283fe34f', 'fact', '', $j${"text":"Xorazmning «Lazgi» raqsi YUNESKOning nomoddiy madaniy meros roʻyxatiga kiritilgan.","ai":false}$j$::jsonb, 3),
  ('296155f1-b7db-57fd-8b20-f9d6a9147c59', '663860e9-e144-5e97-915f-380f283fe34f', 'link', 'DJ pultida raqs kuyi yaratamiz', $j${"href":"#uskunalar-dj"}$j$::jsonb, 4),
  ('8168f82e-95d8-5489-84c7-f3ce421068ad', '663860e9-e144-5e97-915f-380f283fe34f', 'link', 'Sayohat: Raqs va ritm oroli', $j${"href":"#xarita-raqs"}$j$::jsonb, 5),
  ('f2750d09-494e-57b7-a225-f2351ef26392', '1e368bbd-074d-504b-9e21-5492491127e4', 'fact', '', $j${"text":"Dutor nomi «ikki tor» degani: unda ikkita tor bor.","ai":false}$j$::jsonb, 1),
  ('4b50dc17-e492-5fa3-bf3e-a97402ac0743', '1e368bbd-074d-504b-9e21-5492491127e4', 'fact', '', $j${"text":"Gʻijjak — kamon bilan chalinadigan torli cholgʻu. Kamon torga surtilganda tovush chiqadi.","ai":false}$j$::jsonb, 2),
  ('a4a86607-901c-5c23-8855-6cf06e35b6a0', '1e368bbd-074d-504b-9e21-5492491127e4', 'fact', '', $j${"text":"Chang ham torli cholgʻu, lekin uning torlari ikkita kichkina tayoqcha bilan urib chalinadi.","ai":false}$j$::jsonb, 3),
  ('f6bf7a04-723c-563a-adfb-4c9e43b3208e', '1e368bbd-074d-504b-9e21-5492491127e4', 'link', 'Cholgʻularni chalib koʻrish', $j${"href":"#uskunalar"}$j$::jsonb, 4),
  ('4299842a-07dd-5be3-94b7-2165ad93e985', '1e368bbd-074d-504b-9e21-5492491127e4', 'link', 'Sayohat: Cholgʻular vodiysi', $j${"href":"#xarita-cholgu"}$j$::jsonb, 5),
  ('c6d1be52-f9a4-5108-8bc3-67e7d3701053', 'a9af3a5c-b7f9-59f9-88c3-434e2fe13ff1', 'fact', '', $j${"text":"Karnay — uzunligi ikki metrdan oshadigan mis cholgʻu. U toʻy va bayramlarda surnay va nogʻora bilan birga chalinadi.","ai":false}$j$::jsonb, 1),
  ('98bb0c29-771f-56d0-bb28-b944139cdc50', 'a9af3a5c-b7f9-59f9-88c3-434e2fe13ff1', 'fact', '', $j${"text":"Doira chetiga kichkina metall halqachalar osilgan, shuning uchun u chalinganda shiqillab ham turadi.","ai":false}$j$::jsonb, 2),
  ('9baae4e4-4eb1-5304-8c96-747eb5d525ee', 'a9af3a5c-b7f9-59f9-88c3-434e2fe13ff1', 'fact', '', $j${"text":"Tanbur — dastasi juda uzun torli cholgʻu. U maqomlarni ijro etishda koʻp chalinadi.","ai":false}$j$::jsonb, 3),
  ('07f2d7b6-0494-5a8e-9336-1339e03e8f63', 'a9af3a5c-b7f9-59f9-88c3-434e2fe13ff1', 'link', 'Cholgʻu viktorinasi', $j${"href":"#uskunalar-oyin"}$j$::jsonb, 4),
  ('00fb48fe-4b02-56ba-b315-22d3b59fef84', 'a9af3a5c-b7f9-59f9-88c3-434e2fe13ff1', 'link', 'Cholgʻularni chalib koʻrish', $j${"href":"#uskunalar"}$j$::jsonb, 5),
  ('1808baae-f7c5-5f6c-84e9-bbf8fd556b89', 'f8dd1c5d-0cb0-5f00-8a4f-3f1db6896b8d', 'fact', '', $j${"text":"Skripka va gʻijjak qarindoshlarga oʻxshaydi: ikkalasi ham kamon bilan chalinadi.","ai":false}$j$::jsonb, 1),
  ('8fe17e80-6612-5645-8cbe-04dc49dc89b7', 'f8dd1c5d-0cb0-5f00-8a4f-3f1db6896b8d', 'fact', '', $j${"text":"Fortepianoning 88 ta klavishi bor: 52 ta oq va 36 ta qora.","ai":false}$j$::jsonb, 2),
  ('aeb32a3d-e2dc-54bb-95fe-c69cdfffdb04', 'f8dd1c5d-0cb0-5f00-8a4f-3f1db6896b8d', 'fact', '', $j${"text":"Orkestrda yuzga yaqin musiqachi birga chalishi mumkin, ularni dirijyor tayoqchasi bilan boshqaradi.","ai":false}$j$::jsonb, 3),
  ('a494f60e-5ff9-55ed-b980-603d836415a4', 'f8dd1c5d-0cb0-5f00-8a4f-3f1db6896b8d', 'link', 'Cholgʻularni chalib koʻrish', $j${"href":"#uskunalar"}$j$::jsonb, 4),
  ('90ec0c48-1611-546f-af4c-c0664fbeaf14', '345d8a49-c3f4-5c2c-9973-0bf43fa7b9f9', 'fact', '', $j${"text":"Nota nomlarini taxminan ming yil oldin italiyalik musiqachi-rohib Gvido dʼArezzo oʻylab topgan.","ai":false}$j$::jsonb, 1),
  ('7124d46b-07cc-53f6-8800-dff8250196fe', '345d8a49-c3f4-5c2c-9973-0bf43fa7b9f9', 'fact', '', $j${"text":"Bastakorda har bir nota oʻz rangida koʻrinadi — rangga qarab ham kuyni oʻqish mumkin.","ai":false}$j$::jsonb, 2),
  ('ff36a526-8fc9-5652-81be-47c3388e849b', '345d8a49-c3f4-5c2c-9973-0bf43fa7b9f9', 'fact', '', $j${"text":"Dunyoning hamma joyida musiqachilar bir xil notalarni oʻqiydi — nota musiqaning umumiy tili.","ai":false}$j$::jsonb, 3),
  ('f78a0862-18ad-5f1b-bb90-bb2167bda0ac', '345d8a49-c3f4-5c2c-9973-0bf43fa7b9f9', 'notes', 'Notalar zinapoyasi', $j${"notes":[0,1,2,3,4,5,6,7,7,4,2,0,0,-1,null,null],"inst":"chang","bpm":88}$j$::jsonb, 4),
  ('ce0d6909-6345-5c7e-bb4a-f5ab7eeffe42', '345d8a49-c3f4-5c2c-9973-0bf43fa7b9f9', 'link', 'Bastakor: kuy yozish', $j${"href":"#uskunalar-bastakor"}$j$::jsonb, 5),
  ('b1b7ceae-6145-5cf8-82f9-ca1fbda83fc2', 'e33d93ce-d725-5a63-b026-a6d65e6be4b9', 'fact', '', $j${"text":"Nota yoʻli beshta chiziqdan iborat. Notalar chiziq ustida ham, chiziqlar orasida ham turadi.","ai":false}$j$::jsonb, 1),
  ('d7ee6e0f-fba5-5e83-b58f-9acb9ceed65d', 'e33d93ce-d725-5a63-b026-a6d65e6be4b9', 'fact', '', $j${"text":"Nota yozuvi tufayli yuzlab yil oldin yozilgan kuylarni bugun ham chala olamiz.","ai":false}$j$::jsonb, 2),
  ('4d34a177-2d90-5729-9d91-5c89fb9f3c3e', 'e33d93ce-d725-5a63-b026-a6d65e6be4b9', 'fact', '', $j${"text":"Pauza ham musiqaning bir qismi: qisqa jimlik kuyni yanada chiroyli qiladi.","ai":false}$j$::jsonb, 3),
  ('f618fb2e-1175-5e26-b21d-eb91c7d3ec6c', 'e33d93ce-d725-5a63-b026-a6d65e6be4b9', 'notes', 'Uzun, qisqa va pauza', $j${"notes":[0,1,2,null,2,1,0,null,0,2,4,null,4,-1,null,null],"inst":"dutor","bpm":90}$j$::jsonb, 4),
  ('3695d297-e1d7-5f9b-b848-e5d55664da22', 'e33d93ce-d725-5a63-b026-a6d65e6be4b9', 'link', 'Bastakor va «Notani top» oʻyini', $j${"href":"#uskunalar-bastakor"}$j$::jsonb, 5),
  ('9ff532ee-36f4-5282-b819-bd0512e043b9', '7bc998fa-3a6f-533f-86fc-a2cac8666a8a', 'fact', '', $j${"text":"Vena bastakori Motsart birinchi kuylarini besh yoshida yozgan!","ai":false}$j$::jsonb, 1),
  ('159bedca-a570-54d6-bf5c-6de9ee5285f4', '7bc998fa-3a6f-533f-86fc-a2cac8666a8a', 'fact', '', $j${"text":"Kuy koʻpincha boshlangan notasiga qaytib tugaydi — shunda u tugallangandek eshitiladi.","ai":false}$j$::jsonb, 2),
  ('5410b63e-5f94-5713-837a-d11eca495fcd', '7bc998fa-3a6f-533f-86fc-a2cac8666a8a', 'fact', '', $j${"text":"Bastakorlar kuylarini nota bilan yozib qoʻyadi, shunda boshqalar ham ularni chala oladi.","ai":false}$j$::jsonb, 3),
  ('e6b86316-04a2-539e-84b0-1e670cd0d808', '7bc998fa-3a6f-533f-86fc-a2cac8666a8a', 'link', 'Bastakorda kuy yozamiz', $j${"href":"#uskunalar-bastakor"}$j$::jsonb, 4),
  ('0b271d92-b56c-5d13-a316-33635a42f532', '7bc998fa-3a6f-533f-86fc-a2cac8666a8a', 'link', 'Ustaxonada kataklardan kuy yasaymiz', $j${"href":"#ustaxona"}$j$::jsonb, 5),
  ('06bdf304-8261-590d-84b1-e65c3d6eb927', '76dd4d5f-abab-5b7b-bc5b-9859b7eb635d', 'fact', '', $j${"text":"Multfilmlardagi koʻp tovushlarni maxsus ustalar oddiy buyumlar bilan yaratadi: qadam tovushi, eshik gʻichirlashi, yomgʻir.","ai":false}$j$::jsonb, 1),
  ('2acbe58e-363f-5d4f-8861-5f50fb2914e6', '76dd4d5f-abab-5b7b-bc5b-9859b7eb635d', 'fact', '', $j${"text":"Bastakor Prokofyev «Pyotr va boʻri» ertakida har bir qahramonga alohida cholgʻu bergan: qushchaga — fleyta, boʻriga — valtornalar.","ai":false}$j$::jsonb, 2),
  ('b902a0ee-7a80-555b-8ac3-93a20e7c9ad6', '76dd4d5f-abab-5b7b-bc5b-9859b7eb635d', 'fact', '', $j${"text":"Past tovushlar koʻpincha qoʻrqinchli, baland va tez tovushlar esa quvnoq eshitiladi.","ai":false}$j$::jsonb, 3),
  ('0312aae5-2c41-59f6-97e4-fa3c0e658844', '76dd4d5f-abab-5b7b-bc5b-9859b7eb635d', 'link', 'DJ pultida ertakka tovush qoʻshamiz', $j${"href":"#uskunalar-dj"}$j$::jsonb, 4),
  ('719e5a7c-75ef-5880-b807-62652d6df194', '76dd4d5f-abab-5b7b-bc5b-9859b7eb635d', 'link', 'Ustaxona: kuy yasash va cholgʻular sahnasi', $j${"href":"#ustaxona"}$j$::jsonb, 5),
  ('b17bfb36-4821-5344-add9-fb11348581bf', 'e6ac3518-6795-5087-8005-be0d6b047c12', 'fact', '', $j${"text":"«Shashmaqom» YUNESKOning insoniyat nomoddiy madaniy merosi roʻyxatiga kiritilgan.","ai":false}$j$::jsonb, 1),
  ('9cb3fa4c-f4f4-5926-ab00-737cd268d90a', 'e6ac3518-6795-5087-8005-be0d6b047c12', 'fact', '', $j${"text":"«Shash» soʻzi «olti» degani: Shashmaqomda oltita maqom bor — Buzruk, Rost, Navo, Dugoh, Segoh va Iroq.","ai":false}$j$::jsonb, 2),
  ('f819e375-ac44-5c85-b0ee-822e98bae50a', 'e6ac3518-6795-5087-8005-be0d6b047c12', 'fact', '', $j${"text":"Maqomni oʻrganish uchun shogird ustozi bilan koʻp yillar birga mashq qiladi.","ai":false}$j$::jsonb, 3),
  ('7f54dc2c-add6-5ae9-936d-4bb74737d531', 'e6ac3518-6795-5087-8005-be0d6b047c12', 'link', 'Sayohat: Maqomlar saroyi', $j${"href":"#xarita-maqom"}$j$::jsonb, 4),
  ('8d5f0e73-f291-598a-86ea-2a5330ba9e08', 'b41f73c5-49d3-50c7-ab85-de5a6ca834d1', 'fact', '', $j${"text":"«Yor-yor» — toʻyda kelinni kuzatishda aytiladigan qadimiy qoʻshiq.","ai":false}$j$::jsonb, 1),
  ('f9790692-d498-51bc-a796-72c3b97c51e6', 'b41f73c5-49d3-50c7-ab85-de5a6ca834d1', 'fact', '', $j${"text":"Navroʻz — bahor va yangi kun bayrami. Bu kunda sumalak pishiriladi va qoʻshiqlar kuylanadi.","ai":false}$j$::jsonb, 2),
  ('44f80878-2a95-52e0-92d1-778b64ca28bf', 'b41f73c5-49d3-50c7-ab85-de5a6ca834d1', 'fact', '', $j${"text":"Xalq qoʻshigʻining muallifi nomaʼlum: uni butun xalq yaratgan va avloddan avlodga yetkazgan.","ai":false}$j$::jsonb, 3),
  ('e142b49a-4d92-5b01-92de-1c2b2d48fb11', 'b41f73c5-49d3-50c7-ab85-de5a6ca834d1', 'link', 'Sayohat: Xalq qoʻshiqlari qishlogʻi', $j${"href":"#xarita-qoshiq"}$j$::jsonb, 4),
  ('d02163ac-ced3-51f0-a9f6-7c9b36f56420', 'b41f73c5-49d3-50c7-ab85-de5a6ca834d1', 'link', 'Sayohat: Bayram kuylari', $j${"href":"#xarita-bayram"}$j$::jsonb, 5),
  ('e772a161-8b1f-58a7-a872-1415aee17f19', 'f7d2988d-33e7-5d4e-ad28-10caa7be6d6a', 'fact', '', $j${"text":"«Yulduzcha» kuyini dunyo bolalari har xil soʻzlar bilan kuylaydi. Motsart bu kuy asosida oʻn ikkita variatsiya yozgan.","ai":false}$j$::jsonb, 1),
  ('ecd6cf08-f7c7-5920-90f3-0ae87fc9fabf', 'f7d2988d-33e7-5d4e-ad28-10caa7be6d6a', 'fact', '', $j${"text":"Bethoven «Shodlik qasidasi»ni yozganda deyarli eshitmas edi, lekin kuyni yuragi bilan his qilgan.","ai":false}$j$::jsonb, 2),
  ('407a8946-192d-5c9f-a029-6fbeed6b4817', 'f7d2988d-33e7-5d4e-ad28-10caa7be6d6a', 'fact', '', $j${"text":"«Shodlik qasidasi» bugun Yevropa madhiyasi sifatida yangraydi.","ai":false}$j$::jsonb, 3),
  ('ba41755b-6ce1-5f12-815d-1624f45d9d43', 'f7d2988d-33e7-5d4e-ad28-10caa7be6d6a', 'notes', '«Yulduzcha» (Motsart variatsiyalari mavzusi)', $j${"notes":[0,0,4,4,5,5,4,-1,3,3,2,2,1,1,0,-1],"inst":"chang","bpm":100}$j$::jsonb, 4),
  ('45538820-b4de-5eb8-b874-6c668fb19585', 'f7d2988d-33e7-5d4e-ad28-10caa7be6d6a', 'notes', '«Shodlik qasidasi» (Bethoven)', $j${"notes":[2,2,3,4,4,3,2,1,0,0,1,2,2,1,1,-1],"inst":"nay","bpm":100}$j$::jsonb, 5),
  ('9c012af1-cb38-5d1a-9e63-b1c1357f642a', 'f7d2988d-33e7-5d4e-ad28-10caa7be6d6a', 'link', 'Kuylarni Bastakorda chalib koʻramiz', $j${"href":"#uskunalar-bastakor"}$j$::jsonb, 6)
on conflict (id) do nothing;
