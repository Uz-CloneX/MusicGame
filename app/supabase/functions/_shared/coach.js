// Murabbiy agenti: bolaning oʻqish jarayonini kuzatadi, motivatsiya beradi va pedagogga ogohlantiradi.
// Sof JS: brauzer (oʻyin, pedagog paneli, ota-ona kabineti), Edge Function va testlar shu fayldan foydalanadi.
// Hisob-kitob qoidaga asoslangan (AI shart emas); AI faqat matnli hisobot uchun ishlatiladi (prompts.js → reportPrompt).
import { CRIT, taskCrit, starsOf } from './content.js';

export const DAILY_GOAL = 5;            // kuniga bajariladigan topshiriqlar maqsadi
const DAY = 86400000;

export const BADGES = [
  { id: 'first', n: 'Birinchi qadam', d: 'Birinchi bekatni oʻtdi', icon: 'nota' },
  { id: 'stars3', n: 'Uch yulduz', d: 'Bir bekatda 3 yulduz oldi', icon: 'qongiroq' },
  { id: 'ear', n: 'Sezgir quloq', d: 'Cholgʻularni ovozidan tanishda 90% va undan yuqori', icon: 'nay' },
  { id: 'rhythm', n: 'Ritm ustasi', d: 'Ritm topshiriqlarining hammasini toʻgʻri bajardi', icon: 'doira' },
  { id: 'memory', n: 'Xotira chempioni', d: 'Xotira oʻyinini xatosiz oʻtdi', icon: 'sandiq' },
  { id: 'persist', n: 'Qatʼiyatli', d: 'Bekatni qayta oʻynab natijasini yaxshiladi', icon: 'ketmon' },
  { id: 'streak3', n: '3 kun ketma-ket', d: 'Uch kun ketma-ket oʻynadi', icon: 'tarvuz' },
  { id: 'streak7', n: 'Bir hafta', d: 'Yetti kun ketma-ket oʻynadi', icon: 'karnay' },
  { id: 'all', n: 'Yosh musiqachi', d: 'Barcha bekatlarni oʻtdi', icon: 'dutor' }
];
export const BADGE = Object.fromEntries(BADGES.map(b => [b.id, b]));

const dayKey = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const best = r => r.best ?? r.score;
const pctOf = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 100) : null);

// Ketma-ket faol kunlar (bugun yoki kecha bilan tugasa)
export function streakOf(times, now = Date.now()) {
  const days = new Set(times.map(dayKey));
  let d = dayKey(now);
  if (!days.has(d)) d -= DAY;
  let n = 0;
  while (days.has(d)) { n++; d -= DAY; }
  return n;
}

// Bitta bola boʻyicha toʻliq holat.
//   stations: faol bekatlar [{id, title, tasks}]
//   results:  shu bolaning natijalari [{station, score, best, tries, ts, hist:[{at,score}], at}]
//   activity: shu bolaning urinishlari [{station, i, type, score (0..1), ms, at (ms)}]
/** @param {{ stations?: any[], results?: any[], activity?: any[], now?: number }} o */
export function coachSummary({ stations = [], results = [], activity = [], now = Date.now() }) {
  const byS = Object.fromEntries(results.map(r => [r.station, r]));
  const done = stations.filter(s => byS[s.id]);
  const times = [...activity.map(a => a.at), ...results.flatMap(r => (r.hist?.length ? r.hist.map(h => h.at) : [r.at]))].filter(Boolean);
  const lastAt = times.length ? Math.max(...times) : 0;
  const today = activity.filter(a => dayKey(a.at) === dayKey(now)).length;
  const streak = streakOf(times, now);

  // Koʻnikmalar: har bekatning oxirgi urinishidagi topshiriq ballari mezonlar boʻyicha
  const per = Object.fromEntries(CRIT.map(([k]) => [k, []]));
  for (const s of stations) {
    const r = byS[s.id];
    if (!r || !Array.isArray(r.ts)) continue;
    (s.tasks || []).forEach((t, i) => { if (i < r.ts.length) per[taskCrit(t)].push(+r.ts[i] || 0); });
  }
  const skills = Object.fromEntries(CRIT.map(([k]) => [k, { v: pctOf(per[k]), n: per[k].length }]));
  const weakList = CRIT.map(([k]) => k).filter(k => skills[k].n >= 2 && skills[k].v < 70).sort((a, b) => skills[a].v - skills[b].v);
  const weak = weakList[0] || null;

  // Nishonlar
  const badges = [];
  const typeScores = type => stations.flatMap(s => (s.tasks || []).map((t, i) => (t.type === type && byS[s.id]?.ts?.length > i ? +byS[s.id].ts[i] : null))).filter(v => v != null);
  if (done.length) badges.push('first');
  if (results.some(r => starsOf(best(r)) === 3)) badges.push('stars3');
  if (skills.c1.n >= 3 && skills.c1.v >= 90) badges.push('ear');
  const rh = typeScores('rhythm'); if (rh.length >= 2 && rh.every(v => v >= 1)) badges.push('rhythm');
  if (typeScores('match').some(v => v >= 1) || activity.some(a => a.type === 'match' && a.score >= 1)) badges.push('memory');
  if (results.some(r => (r.tries || 1) > 1 && (r.hist || []).length > 1 && best(r) > Math.min(...r.hist.map(h => h.score)))) badges.push('persist');
  const longest = longestStreak(times);
  if (longest >= 3) badges.push('streak3');
  if (longest >= 7) badges.push('streak7');
  if (stations.length && done.length === stations.length) badges.push('all');

  // Keyingi qadam: oʻtilmagan bekat, boʻlmasa eng zaif bekatni takrorlash
  let next = null;
  const notDone = stations.find(s => !byS[s.id]);
  if (notDone) next = { station: notDone.id, title: notDone.title, why: 'new' };
  else {
    const weakSt = stations.filter(s => best(byS[s.id]) < 90).sort((a, b) => best(byS[a.id]) - best(byS[b.id]))[0];
    if (weakSt) next = { station: weakSt.id, title: weakSt.title, why: 'repeat' };
  }

  const avg = stations.length ? Math.round(stations.reduce((a, s) => a + (byS[s.id] ? best(byS[s.id]) : 0), 0) / stations.length) : 0;
  const inactiveDays = lastAt ? Math.floor((dayKey(now) - dayKey(lastAt)) / DAY) : null;
  const timeMs = activity.reduce((a, x) => a + (x.ms || 0), 0);
  return { done: done.length, total: stations.length, avg, streak, today, goal: DAILY_GOAL, skills, weak, badges, next, lastAt, inactiveDays, timeMs, attempts: activity.length };
}

function longestStreak(times) {
  const days = [...new Set(times.map(dayKey))].sort((a, b) => a - b);
  let best = 0, cur = 0;
  days.forEach((d, i) => { cur = i && d - days[i - 1] <= DAY + 3600000 ? cur + 1 : 1; best = Math.max(best, cur); });
  return best;
}

const CRIT_KID = { c1: 'cholgʻularni ovozidan tanish', c2: 'xalq va zamonaviy kuylarni farqlash', c3: 'kuy kayfiyatini topish', c4: 'ritmni takrorlash', c5: 'musiqiy soʻzlar' };

// Bola uchun qahramon aytadigan ragʻbat soʻzi (AI siz, kun boʻyi bir xil qoladi)
export function kidMessage(sum, now = Date.now()) {
  const pick = a => a[Math.floor(now / DAY) % a.length];
  if (!sum.done) return pick(['Keling, birinchi bekatdan boshlaymiz! Men sizga yordam beraman.', 'Sayohatga tayyormisiz? Birinchi bekat sizni kutyapti!']);
  if (sum.done === sum.total && sum.avg >= 90) return 'Siz haqiqiy yosh musiqachisiz! Ustaxonada oʻz kuyingizni yaratib koʻring.';
  if (sum.today >= sum.goal) return pick(['Bugungi maqsad bajarildi! Barakalla!', 'Ofarin! Bugun juda koʻp ishladingiz.']);
  if (sum.streak >= 2) return `${sum.streak} kundan beri har kuni oʻynayapsiz. Zoʻr! Bugun ham davom etamizmi?`;
  if (sum.weak) return `Keling, ${CRIT_KID[sum.weak]} mashqini yana bir bor qilib koʻramiz. Siz albatta uddalaysiz!`;
  if (sum.next?.why === 'new') return `«${sum.next.title}» bekati sizni kutyapti!`;
  return pick(['Har bir urinish sizni kuchliroq qiladi!', 'Qani, yana bitta topshiriq bajaramiz!']);
}

// Pedagog uchun ogohlantirishlar. level: warn | info | good
export function alertsFor(sum, now = Date.now()) {
  const out = [];
  if (!sum.lastAt) out.push({ code: 'never', level: 'info', text: 'Hali oʻynamagan' });
  else if (sum.inactiveDays >= 3) out.push({ code: 'inactive', level: 'warn', text: `${sum.inactiveDays} kundan beri kirmagan` });
  for (const [k, n] of CRIT) {
    const s = sum.skills[k];
    if (s.n >= 2 && s.v < 50) out.push({ code: 'weak_' + k, level: 'warn', text: `Qiynalyapti: ${n.toLowerCase()} (${s.v}%)` });
  }
  if (sum.done && sum.done === sum.total && sum.avg >= 90) out.push({ code: 'star', level: 'good', text: `Aʼlo natija: oʻrtacha ${sum.avg}%` });
  else if (sum.streak >= 3) out.push({ code: 'streak', level: 'good', text: `${sum.streak} kun ketma-ket faol` });
  return out;
}

// Mezon boʻyicha avtomatik tavsiya etilgan daraja (1–3) — pedagog bahosiga yordamchi
export const autoLevel = v => (v == null ? 0 : v >= 85 ? 3 : v >= 55 ? 2 : 1);
