// Pilot sinov taqvimi va tajriba sifati (fidelity) hisoblari. Sof funksiyalar: DOM va bazaga bogʻliq emas.
//  * pilot: { start, end, pre, mid, post } — 'YYYY-MM-DD' sanalar, minWeekly — tajriba guruhidagi bola
//    haftasiga kamida necha kun oʻynashi kerak (reja).
//  * Faollik kunlari bola oʻyinda topshiriq bajargan kunlar (activity jadvali) boʻyicha hisoblanadi.

export const DAY = 86400000;
const WEEK = 7 * DAY;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const PILOT_PHASES = ['pre', 'mid', 'post'];

/** 'YYYY-MM-DD' → mahalliy yarim tun (ms) yoki null */
export function parseDay(s) {
  if (!DATE_RE.test(s || '')) return null;
  const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d ? t.getTime() : null;
}
/** Vaqt belgisidan mahalliy kun boshi (ms) */
export function dayStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
/** Ikki kun orasidagi butun kunlar (yozgi vaqtga chidamli) */
const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / DAY);

/** Bazadan kelgan qiymatni xavfsiz shaklga keltirish */
export function normPilot(p) {
  const o = p && typeof p === 'object' ? p : {};
  const d = k => (parseDay(o[k]) != null ? o[k] : '');
  const w = Math.round(Number(o.minWeekly));
  return { start: d('start'), end: d('end'), pre: d('pre'), mid: d('mid'), post: d('post'), minWeekly: w >= 1 && w <= 7 ? w : 2 };
}
/** Tadqiqotchi bilan bogʻlanish (research_contact jadvali): ism ≤ 80, telefon ≤ 30 belgi */
export function normContact(c) {
  const o = c && typeof c === 'object' ? c : {}, txt = (k, max) => String(o[k] ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  return { researcher: txt('researcher', 80), phone: txt('phone', 30).replace(/[^\d+()\-\s]/g, '').trim() };
}

const iso = t => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
/** Taklif etilgan reja: kamida 7 kundan keyingi dushanba (rozilik xatlarini yigʻishga vaqt), 8 hafta;
 *  aniqlovchi — 1-hafta boshida, oraliq — 5-hafta boshida, nazorat — oxirgi haftaning juma kuni. */
export function suggestPilot(now = Date.now(), weeks = 8) {
  const d = new Date(dayStart(now) + 7 * DAY);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7)); // dushanba
  const s = d.getTime(), at = n => iso(new Date(s).setDate(new Date(s).getDate() + n));
  return { start: at(0), end: at(weeks * 7 - 1), pre: at(0), mid: at(Math.floor(weeks / 2) * 7), post: at(weeks * 7 - 3), minWeekly: 2 };
}

/** Kiritilgan rejani tekshirish: xato matni yoki '' */
export function validatePilot(p) {
  const n = normPilot(p), t = k => parseDay(n[k]);
  for (const k of ['start', 'end', ...PILOT_PHASES]) if (p?.[k] && !n[k]) return 'Sana notoʻgʻri kiritilgan.';
  if (!n.start || !n.end) return 'Pilot boshlanishi va tugashi sanalarini kiriting.';
  if (t('end') <= t('start')) return 'Tugash sanasi boshlanish sanasidan keyin boʻlishi kerak.';
  const set = PILOT_PHASES.filter(k => n[k]);
  for (let i = 1; i < set.length; i++) if (t(set[i]) < t(set[i - 1])) return 'Diagnostika sanalari tartibi: aniqlovchi → oraliq → nazorat.';
  const lo = t('start') - 21 * DAY, hi = t('end') + 21 * DAY;
  if (set.some(k => t(k) < lo || t(k) > hi)) return 'Diagnostika sanasi pilot muddatidan juda uzoq (3 haftadan ortiq).';
  return '';
}

/** Taqvim holati: qaysi hafta, nechta hafta, keyingi diagnostika */
export function pilotStatus(p, now = Date.now()) {
  const n = normPilot(p), s = parseDay(n.start), e = parseDay(n.end);
  if (s == null || e == null || e <= s) return { set: false };
  const today = dayStart(now), weeks = Math.max(1, Math.ceil((daysBetween(s, e) + 1) / 7));
  const state = today < s ? 'before' : today > e ? 'done' : 'running';
  const week = state === 'before' ? 0 : state === 'done' ? weeks : Math.min(weeks, Math.floor(daysBetween(s, today) / 7) + 1);
  const phases = PILOT_PHASES.filter(k => n[k]).map(k => ({ phase: k, date: n[k], days: daysBetween(today, parseDay(n[k])) }));
  const next = phases.find(x => x.days >= 0) || null;
  return { set: true, state, week, weeks, daysToStart: daysBetween(today, s), daysLeft: Math.max(0, daysBetween(today, e)), phases, next, progress: state === 'before' ? 0 : state === 'done' ? 1 : Math.min(1, (daysBetween(s, today) + 1) / (daysBetween(s, e) + 1)) };
}

/**
 * Tajriba sifati: tajriba guruhi rejadagidek oʻynayaptimi, nazorat guruhi oʻyinga kirmayaptimi.
 * students: [{id, name, group_id}], groups: [{id, cohort}], activity: [{student, at}] (at — ms)
 */
export function fidelity({ students = [], groups = [], activity = [], pilot, now = Date.now() }) {
  const n = normPilot(pilot), s = parseDay(n.start), e = parseDay(n.end);
  if (s == null || e == null || e <= s) return null;
  const to = Math.min(now, e + DAY), from = s;
  const cohort = Object.fromEntries(groups.map(g => [g.id, g.cohort || '']));
  const days = new Map(), last = new Map();
  for (const a of activity) {
    if (!(a.at >= from && a.at < to)) continue;
    if (!days.has(a.student)) days.set(a.student, new Set());
    days.get(a.student).add(dayStart(a.at));
    if (!(last.get(a.student) >= a.at)) last.set(a.student, a.at);
  }
  // oʻtgan haftalar soni (kamida 1): birinchi haftada ham reja bilan solishtiriladi
  const weeks = Math.max(1, (Math.min(dayStart(now) + DAY, e + DAY) - s) / WEEK);
  const recentFrom = dayStart(now) - 6 * DAY;
  const rows = students.map(st => {
    const d = days.get(st.id) || new Set(), lastAt = last.get(st.id) || 0;
    return {
      id: st.id, name: st.name, group: st.group_id, cohort: cohort[st.group_id] || '',
      days: d.size, perWeek: Math.round(d.size / weeks * 10) / 10,
      last7: [...d].filter(x => x >= recentFrom).length, lastAt
    };
  });
  const running = dayStart(now) >= s && dayStart(now) <= e;
  const exp = rows.filter(r => r.cohort === 'exp'), ctrl = rows.filter(r => r.cohort === 'ctrl');
  const low = exp.filter(r => r.perWeek < n.minWeekly);
  return {
    minWeekly: n.minWeekly, weeks: Math.round(weeks * 10) / 10, running,
    exp: {
      n: exp.length, onTrack: exp.length - low.length, low: low.sort((a, b) => a.perWeek - b.perWeek || a.name.localeCompare(b.name)),
      idle: running ? exp.filter(r => !r.last7) : [],
      avgPerWeek: exp.length ? Math.round(exp.reduce((x, r) => x + r.perWeek, 0) / exp.length * 10) / 10 : null
    },
    // nazorat guruhidagi bola oʻyinda topshiriq bajargan boʻlsa — taqqoslash buziladi
    ctrl: { n: ctrl.length, contaminated: ctrl.filter(r => r.days > 0).sort((a, b) => b.days - a.days) },
    unassigned: rows.filter(r => !r.cohort).length
  };
}
