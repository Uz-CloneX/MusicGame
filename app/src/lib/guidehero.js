// Yoʻlboshchi qahramon: bola birinchi kirishda Barchinoy (qizlar) yoki Alpomish (oʻgʻillar)ni tanlaydi.
// Boʻlimlardagi umumiy soʻzlovchi qahramon kaliti 'guide' — u tanlangan qahramonga aylanadi
// (tanlanmagan boʻlsa — avvalgidek Aziza). Bekat va ertak qahramonlari oʻzgarmaydi.
export const GUIDES = ['barchin', 'alpomish'];
const KEY = 'mq-guide';
const ls = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };

export function guideId() {
  try { const v = ls()?.getItem(KEY); return GUIDES.includes(v) ? v : null; } catch { return null; }
}
export function setGuideId(id) {
  if (!GUIDES.includes(id)) return false;
  try { ls()?.setItem(KEY, id); } catch { /* */ }
  return true;
}
/** 'guide' → tanlangan qahramon (yoki Aziza); qolgan kalitlar oʻzgarmaydi */
export const heroKey = k => (k === 'guide' ? guideId() || 'aziza' : k);
