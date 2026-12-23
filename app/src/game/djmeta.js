// DJ maktabi haqida yengil maʼlumot (darslar soni, yulduzlar) — «Chalishni oʻrganamiz» kartasi uchun.
// Ogʻir DJ modullari (pult, treklar) faqat DJ sahifasi ochilganda yuklanadi (main.js → loadDj).
export const DJ_N = 13; // djschool.js LESSONS.length bilan bir xil boʻlishi shart
export const DJ_KEY = 'mq.chal.v1', DJ_SID = 'dj';
const load = () => { try { return JSON.parse(localStorage.getItem(DJ_KEY)) || {}; } catch { return {}; } };
export const djStars = n => load()[DJ_SID]?.['d' + n] || 0;
export const djTotal = () => Object.values(load()[DJ_SID] || {}).reduce((a, b) => a + b, 0);
