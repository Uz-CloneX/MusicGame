// Bekatlardagi qoʻshimcha oʻyin turlari (9-bosqich):
//   inst — «Qaysi cholgʻu?»: 11 ta milliy cholgʻudan birining ovozi, javob — cholgʻu rasmi
//   echo — «Kuyni takrorla»: kuyni tinglab, rangli tugmalarda xuddi shunday chalish
//   note — «Notani top»: nota yoʻlidagi notaning nomini topish (bir necha raund)
// Holat (R) va umumiy funksiyalar src/game/main.js dan ctx orqali keladi.
import { INST, instArt, instKeys } from '../lib/instruments.js';
import { playNote, degreeName, degreeColor } from '../lib/instsound.js';
import { staffLines, clef, noteSvg } from '../lib/staff.js';
import { ac, stopAll, bell, osc } from '../lib/audio.js';
import { INST_NAME } from '../lib/content.js';
import { signature } from './uskunalar.js';
import { T3, prep3, answer3, initTasks3, T3ACT } from './tasks3.js';

let X = null; // { R: () => R, render, markTime, pr, fbHtml, nextRow, esc }
export function initTasks2(ctx) { X = ctx; initTasks3(ctx); }
const T = () => X.R().st.tasks[X.R().step];
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="#fff"/></svg>';
const yes = () => bell(84, ac().currentTime + 0.02, 0.25);
const no = () => osc(ac().currentTime + 0.02, 'triangle', 220, 0.01, 0.3, 0.3, 150);
const tone = (inst, d, dur = 0.42, t) => playNote(inst, instKeys(inst)[Math.min(d, 7)], dur, t);
const keys = (act, dis) => Array.from({ length: 8 }, (_, d) => `<button class="ukey" data-act="${act}" data-d="${d}" style="--kc:${degreeColor(d)}" ${dis ? 'disabled' : ''}><b>${degreeName(d)}</b></button>`).join('');

/** Yangi topshiriqqa oʻtilganda holatni tayyorlash */
export function prepTask(R, t) {
  if (t?.type === 'echo') { R.heard = false; R.seq = []; }
  if (t?.type === 'note') { R.ni = 0; R.picks = []; R.flash = null; }
  if (T3.has(t?.type)) prep3(R, t);
}
/** Ovoz avtomatik yangrashi kerakmi va qanday (vStation shu bilan chaqiradi) */
export function autoSound(R, t) {
  if (t?.type === 'inst' && R.ans == null) return () => signature(t.s);
  if (t?.type === 'cmp' && !R.heard && !R.revealed && !R.flash) return () => T3ACT.cmpPlay();
  return null;
}
/** AI izohi uchun bolaning javobi */
export function answerOf(R, t) {
  if (T3.has(t.type)) return answer3(R, t);
  if (t.type === 'inst') return { ans: R.ans };
  if (t.type === 'echo') return { seq: R.seq.slice() };
  if (t.type === 'note') return { picks: R.picks.slice() };
  return null;
}

/* ---------- inst ---------- */
export function vInstQ(t) {
  const R = X.R(), done = R.ans != null;
  return `<div class="listen"><button class="play" data-act="instPlay" aria-label="Tinglash">${PLAY}</button><span class="mut">Cholgʻu ovozini yana tinglash uchun tugmani bosing</span></div>
  <div class="iopts">${(t.opts || []).map((id, i) => { let c = ''; if (done) { if (id === t.s) c = 'ok'; else if (i === R.ans) c = 'no'; } return `<button class="opt iopt ${c}" data-act="instAns" data-i="${i}" ${done ? 'disabled' : ''}><span class="ipic">${instArt(id)}</span><span>${X.esc(INST_NAME[id] || id)}</span></button>`; }).join('')}</div>
  <div class="fb" aria-live="polite">${done ? X.fbHtml() : ''}</div>${done ? X.nextRow() : ''}`;
}

/* ---------- echo ---------- */
export function vEcho(t) {
  const R = X.R(), done = R.revealed, n = t.notes.length;
  return `<div class="row"><button class="play" data-act="echoPlay" aria-label="Kuyni tinglash">${PLAY}</button><span class="mut">${R.heard ? 'Yana tinglash mumkin.' : 'Avval tinglang:'} ${X.esc(INST[t.inst]?.n || '')} ${n} ta nota chaladi</span></div>
  <div class="ukeys ekeys" style="margin-top:12px">${keys('echoKey', done || !R.heard)}</div>
  <p><b>Siz:</b></p><div class="pat">${R.seq.length ? R.seq.map((d, i) => `<span class="enote ${done ? (t.notes[i] === d ? 'ok' : 'no') : ''}" style="--kc:${degreeColor(d)}">${degreeName(d)}</span>`).join('') : '<em>hali hech narsa chalinmadi</em>'}${!done ? Array.from({ length: n - R.seq.length }, () => '<span class="enote empty">?</span>').join('') : ''}</div>
  ${done && !R.okR ? `<p class="mut small">Kuy: ${t.notes.map(degreeName).join(' – ')}</p>` : ''}
  <div class="fb" aria-live="polite">${done ? X.fbHtml() : ''}</div><div class="row">${done ? (R.okR ? '<button class="btn tq" data-act="next">Keyingi →</button>' : '<button class="btn" data-act="echoReset">Yana urinib koʻrish</button><button class="btn ghost" data-act="next">Keyingi →</button>') : `<button class="btn ghost sm" data-act="echoUndo" ${R.seq.length ? '' : 'disabled'}>Oxirgisini oʻchirish</button>`}</div>`;
}
function echoPlay(b) {
  const t = T(), R = X.R(), t0 = ac().currentTime + 0.1;
  stopAll(); t.notes.forEach((d, i) => tone(t.inst, d, 0.45, t0 + i * 0.55));
  const ms = t.notes.length * 550 + 200;
  b?.classList.add('on'); setTimeout(() => b?.classList.remove('on'), ms);
  if (!R.heard) { R.heard = true; const r0 = R; setTimeout(() => { if (X.R() === r0 && !r0.revealed) X.render(); }, ms); }
}

/* ---------- note ---------- */
export function vNoteQ(t) {
  const R = X.R(), n = t.notes.length, done = R.revealed, i = Math.min(R.ni, n - 1), d = t.notes[i], f = R.flash;
  const staff = `<svg class="ngstaff" viewBox="0 0 300 200" role="img" aria-label="Nota yoʻlidagi nota">${staffLines(300)}${clef()}${noteSvg(d, 196, false, !!f)}${f ? `<text x="196" y="194" class="cname" fill="${degreeColor(d)}">${degreeName(d)}</text>` : ''}</svg>`;
  return `<div class="nround"><span class="mut">${done ? 'Tugadi' : `${i + 1} / ${n}-nota`}</span><span class="udots">${t.notes.map((_, k) => `<i class="${k < R.picks.length ? (R.picks[k] === t.notes[k] ? 'ok' : 'no') : ''}"></i>`).join('')}</span></div>
  ${done ? '' : `<div class="cstaff nstaff">${staff}</div><div class="ukeys nkeys">${keys('noteAns', !!f)}</div>`}
  <div class="fb" aria-live="polite">${done ? X.fbHtml() : f ? (f === 'ok' ? X.esc(X.pr()) : `Bu — ${degreeName(d)}.`) : ''}</div>${done ? X.nextRow() : ''}`;
}

export const T2ACT = {
  instPlay: b => { stopAll(); signature(T().s); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 2200); },
  instAns: b => {
    const R = X.R(), t = T(), i = +b.dataset.i; if (R.ans != null) return;
    R.ans = i; X.markTime(); const ok = t.opts[i] === t.s; R.sc[R.step] = ok ? 1 : 0;
    R.fb = ok ? X.pr() + ` Bu — ${INST_NAME[t.s]}!` : `Bu ${INST_NAME[t.s]} ovozi edi. Rasmi yashil rangda koʻrsatildi.`;
    stopAll(); ok ? yes() : no(); X.render();
  },
  echoPlay: b => echoPlay(b),
  echoKey: b => {
    const R = X.R(), t = T(), d = +b.dataset.d;
    if (R.revealed || !R.heard || R.seq.length >= t.notes.length) return;
    tone(t.inst, d); R.seq.push(d);
    if (R.seq.length === t.notes.length) {
      X.markTime();
      const ok = t.notes.filter((x, i) => R.seq[i] === x).length, f = ok / t.notes.length;
      if (R.sc[R.step] == null) R.sc[R.step] = Math.round(f * 100) / 100;
      R.okR = f === 1; R.revealed = true;
      R.fb = f === 1 ? X.pr() + ' Kuyni toʻppa-toʻgʻri chaldingiz!' : `${t.notes.length} ta notadan ${ok} tasi toʻgʻri. Yana tinglab, qaytadan urinib koʻring!`;
    }
    X.render();
  },
  echoUndo: () => { X.R().seq.pop(); X.render(); },
  echoReset: () => { const R = X.R(); R.seq = []; R.revealed = false; R.tip = null; X.render(); },
  noteAns: b => {
    const R = X.R(), t = T(), d = +b.dataset.d;
    if (R.revealed || R.flash) return;
    const want = t.notes[R.ni], ok = d === want;
    R.picks.push(d); R.flash = ok ? 'ok' : 'no';
    tone('chang', want, 0.5); ok ? yes() : no();
    X.render();
    const r0 = R;
    setTimeout(() => {
      if (X.R() !== r0) return;
      R.flash = null; R.ni++;
      if (R.ni >= t.notes.length) {
        X.markTime();
        const right = t.notes.filter((x, i) => R.picks[i] === x).length, f = right / t.notes.length;
        R.sc[R.step] = Math.round(f * 100) / 100; R.revealed = true;
        R.fb = f === 1 ? X.pr() + ' Hamma notani topdingiz!' : `${t.notes.length} ta notadan ${right} tasini topdingiz. Barakalla, mashq qilsak — hammasini oʻrganamiz!`;
      }
      X.render();
    }, ok ? 900 : 1600);
  }
};
