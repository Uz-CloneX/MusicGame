// Qahramonlarni jonlantirish: gapirayotgan qahramonning ogʻzi matnga mos qimirlaydi, boshi irgʻaydi, qoʻli imo qiladi.
// Holat <html data-spk="qahramon" data-m="0..3"> atributlarida saqlanadi — sahifa qayta chizilsa ham animatsiya uzilmaydi.
// Ogʻiz shakli matndan olinadi (har qanday ovoz provayderida ishlaydi, audio oqimiga kirish shart emas):
//   a → katta ochiq, o / u / oʻ → «o», e / i va boshqa undoshlar → kichik ochiq, m / b / p / v / f va boʻshliq → yopiq.
import { HER } from './content.js';
import { heroKey } from './guidehero.js';

const STEP = 72; // ms — bitta harf (oʻzbekcha nutq ≈ 13–14 harf/soniya)
const root = typeof document !== 'undefined' ? document.documentElement : null;
let timer = null, frames = [], i = 0, cur = null;

/** Matndan ogʻiz shakllari ketma-ketligi */
export function visemes(text) {
  const out = [];
  const s = String(text || '').toLowerCase().replace(/[ʻʼ'`‘’]/g, '');
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    if (/[a]/.test(ch)) out.push(2);
    else if (/[ouö]/.test(ch)) out.push(3);
    else if (/[eiıy]/.test(ch)) out.push(1);
    else if (/[mbpvf]/.test(ch)) out.push(0);
    else if (/[a-zçşğ]/.test(ch)) out.push(1);
    else if (/[.!?]/.test(ch)) out.push(0, 0, 0, 0); // gap oxirida qisqa toʻxtash
    else if (/[,;:—–-]/.test(ch)) out.push(0, 0);
    else out.push(0);
  }
  return out;
}

function frame() {
  if (!root) return;
  // matn tugasa-yu ovoz davom etsa (sekin ovoz), ketma-ketlik boshidan takrorlanadi
  const m = frames.length ? frames[i++ % frames.length] : (i++ % 3 ? 1 : 0);
  root.dataset.m = String(m);
}

export function startTalk(text, hero) {
  stopTalk();
  if (!root) return;
  hero = heroKey(hero);
  cur = HER[hero] ? hero : 'aziza';
  frames = visemes(text); i = 0;
  root.dataset.spk = cur;
  frame();
  timer = setInterval(frame, STEP);
}
export function stopTalk() {
  if (timer) clearInterval(timer);
  timer = null; cur = null;
  if (root) { delete root.dataset.spk; delete root.dataset.m; }
}
export const talking = () => cur;

/** Quvonch: qahramon sakraydi (rasmli qahramonda — «joy» kadri koʻrinadi) */
let joyTimer = null;
export function joy(hero, ms = 1600) {
  if (!root) return;
  clearTimeout(joyTimer);
  hero = heroKey(hero);
  root.dataset.joy = HER[hero] ? hero : 'aziza';
  document.dispatchEvent(new CustomEvent('mq:emo', { detail: 'joy' })); // yoʻlboshchi ham quvonadi
  joyTimer = setTimeout(() => { delete root.dataset.joy; }, ms);
}

/** Har bir qahramon uchun CSS qoidalari (bir marta qoʻshiladi) va ovoz hodisalariga ulanish */
export function initHeroAnim(voice) {
  if (!root || document.getElementById('heroanim-css')) return;
  const css = Object.keys(HER).map(k => {
    const on = `html[data-spk="${k}"] .hero-svg[data-hero="${k}"]`;
    return `${on} .h-m0{display:none}`
      + [0, 1, 2, 3].map(m => `html[data-spk="${k}"][data-m="${m}"] .hero-svg[data-hero="${k}"] .h-m${m}{display:inline}`).join('')
      + `${on} .h-armr{animation:hgest 1.3s ease-in-out infinite}${on} .h-head{animation:hnod 1.9s ease-in-out infinite}`
      + `${on}.hero-img .h-all{animation:htalkimg 1.6s ease-in-out infinite}`
      + `html[data-joy="${k}"] .hero-svg[data-hero="${k}"] .h-joy{display:block}html[data-joy="${k}"] .hero-svg[data-hero="${k}"] .h-all{animation:hjoy .5s ease-in-out 3}`;
  }).join('\n');
  const el = document.createElement('style');
  el.id = 'heroanim-css';
  el.textContent = css;
  document.head.append(el);
  voice?.onSpeak?.((state, text, hero) => (state === 'start' ? startTalk(text, hero) : stopTalk()));
}
