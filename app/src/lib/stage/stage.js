// CharacterStage: Barchinoy va Alpomish sahnasi. Musiqa chalinsa — raqs, cholgʻu notasi kelsa — oʻsha cholgʻuni «chaladi».
// Bitta umumiy kadr sikli (rAF) hamma jonli qahramonlarni yuritadi; koʻrinmagan yoki yashirin sahifada toʻxtaydi.
import { CharacterRig } from './character.js';
import { rigOf } from './instrig.js';
import { features, onNote, asOwner } from './perf.js';
import { analyser, ac, play } from '../audio.js';
import { INST } from '../instruments.js';
import { playNote, playHit, loadSampleList, loadInstrument, degreeMidi, degreeColor } from '../instsound.js';
import { SCENE_REGISTON } from '../milliy.js';
import { GUIDES, guideId } from '../guidehero.js';

const live = new Set(); let raf = 0, prev = 0, ph = 0, odd = 0;
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)');
const clock = () => analyser()?.context.currentTime ?? 0;
function frame(ms) {
  raf = 0; if (!live.size || document.hidden) { prev = 0; return; }
  raf = requestAnimationFrame(frame);
  const quiet = [...live].every(x => x.mode === 'idle'); if (quiet && (odd ^= 1)) return; // tinch paytda 30 kadr/s yetadi
  const dt = Math.min(0.05, prev ? (ms - prev) / 1000 : 0.016); prev = ms;
  const f = features(dt); ph += dt * f.bpm / 60; if (f.beat) ph += (Math.round(ph) - ph) * 0.3;
  if (calm?.matches) { f.bass = f.mid = f.high = 0; }
  const now = clock(); for (const x of live) if (x.visible !== false) x.tick(dt, f, now, calm?.matches ? 0 : ph);
}
const wake = () => { if (!raf && live.size && !document.hidden) raf = requestAnimationFrame(frame); };
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', wake);

/** Kichik jonli qahramon (pastki burchak, tanlov oynasi): raqs va emotsiya, cholgʻusiz */
export function liveHero(box, gid, pose = 'idle') {
  const r = new CharacterRig(gid), me = { mode: 'idle', tick(dt, f, now, p) { if (!r.el.isConnected) return stop(); me.mode = f.level > 0.05 ? 'groove' : 'idle'; r.update(dt, f, now, me.mode, p); } };
  const stop = () => { live.delete(me); r.destroy(); };
  box.classList.add('rg-box'); box.replaceChildren(r.el);
  const fit = () => { const k = Math.min(box.clientWidth / r.W, box.clientHeight / r.H) || 0.2; r.el.style.transform = `translate(-50%,0) scale(${k})`; }; fit();
  r.pose = pose; live.add(me); wake();
  return { pose: p => { r.pose = p; }, stop, rig: r };
}

/* ---------- zarrachalar ---------- */
const GLYPH = ['♪', '♫', '♩'];
class Sparks {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.p = []; this.dirty = false; }
  size(w, h) { const d = Math.min(2, devicePixelRatio || 1); this.cv.width = w * d; this.cv.height = h * d; this.w = w; this.h = h; this.g.setTransform(d, 0, 0, d, 0, 0); }
  add(x, y, fx, c, k = 1) {
    if (this.p.length > 46) this.p.splice(0, 6); const R = Math.random;
    if (fx === 'ring' || fx === 'wave') this.p.push({ fx, x, y, c, l: 0, m: 0.6, r: fx === 'ring' ? 10 : 6, k });
    if (fx === 'spark') for (let i = 0; i < 4; i++) this.p.push({ fx, x, y, c, l: 0, m: 0.5, vx: (R() - 0.5) * 150, vy: -60 - R() * 90, k });
    this.p.push({ fx: 'note', x, y: y - 8, c, l: 0, m: 1.3, vx: (R() - 0.5) * 46, vy: -46 - R() * 34, ch: GLYPH[(R() * 3) | 0], s: 17 + R() * 9, k });
  }
  draw(dt) {
    if (!this.p.length) { if (this.dirty) { this.g.clearRect(0, 0, this.w, this.h); this.dirty = false; } return; }
    const g = this.g; g.clearRect(0, 0, this.w, this.h); this.dirty = true;
    this.p = this.p.filter(p => (p.l += dt) < p.m);
    for (const p of this.p) {
      const a = 1 - p.l / p.m; g.globalAlpha = a * p.k; g.strokeStyle = g.fillStyle = p.c;
      if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.fx === 'spark') p.vy += 320 * dt; }
      if (p.fx === 'note') { g.font = `800 ${p.s}px Nunito,sans-serif`; g.fillText(p.ch, p.x + Math.sin(p.l * 6) * 5, p.y); }
      else if (p.fx === 'spark') { g.beginPath(); g.arc(p.x, p.y, 2.6, 0, 7); g.fill(); }
      else if (p.fx === 'ring') { g.lineWidth = 3 * a + 0.5; g.beginPath(); g.arc(p.x, p.y, p.r + (1 - a) * 34, 0, 7); g.stroke(); }
      else { g.lineWidth = 2.5; for (const s of [-1, 1]) { g.beginPath(); g.arc(p.x, p.y, p.r + (1 - a) * 30, (s > 0 ? -0.6 : Math.PI - 0.6), (s > 0 ? 0.6 : Math.PI + 0.6)); g.stroke(); } }
    }
    g.globalAlpha = 1;
  }
}
const HITC = { bum: '#d6246e', dum: '#d6246e', kick: '#d6246e', tak: '#1499d6', snare: '#1499d6', shiq: '#ffb000', hat: '#ffb000' };
const OWN = { barchin: 'doira', alpomish: 'dutor' }; // qahramonning oʻz cholgʻusi (cholgʻu tanlanmagan joyda bosilsa)
const NAME = { barchin: 'Barchinoy', alpomish: 'Alpomish' };

export class CharacterStage {
  constructor({ base = '/' } = {}) {
    this.base = base; this.mode = 'idle'; this.duet = 'birga'; this.inst = null; this.mystery = false; this.party = 0; this.lastNote = -9; this.n = 0; this.mel = null; this.hitI = null; this.solo = null; this.silent = 0; this.swapAt = 0;
    const el = this.el = document.createElement('section'); el.className = 'stg'; el.setAttribute('aria-label', 'Barchinoy va Alpomish sahnasi');
    el.innerHTML = `<div class="stg-back" aria-hidden="true"><svg viewBox="0 0 300 122">${SCENE_REGISTON}</svg></div><div class="stg-slots">${GUIDES.map(g => `<button type="button" class="stg-s" data-act="stgHero" data-g="${g}" aria-label="${NAME[g]}: bosing — oʻzi chalib beradi"></button>`).join('')}</div><canvas class="stg-fx" aria-hidden="true"></canvas>
<div class="stg-bar"><button type="button" data-act="stgPlay">▶ Raqs kuyi</button><button type="button" data-act="stgDuet" aria-pressed="false">👫 Birga</button></div><p class="stg-cap" aria-live="off"></p>`;
    this.fx = new Sparks(el.querySelector('canvas')); this.r = {};
    for (const b of el.querySelectorAll('.stg-s')) { const g = b.dataset.g, r = this.r[g] = new CharacterRig(g); b.append(r.el); r.slot = b; r.onhit = h => { if (h.power < 0.3) return; const q = b.offsetLeft + b.offsetWidth / 2 + (h.x - r.W / 2) * this.k, y = this.H - this.low - (r.H - h.y) * this.k; this.fx.add(q, y, h.fx, h.e.m != null ? degreeColor(Math.round((h.e.m - (INST[h.e.id]?.base ?? 60)) * 7 / 12)) : HITC[h.e.k] || '#8a5cf0', h.power); }; }
    this.off = onNote(e => this.onNote(e));
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(el);
    this.io = new IntersectionObserver(x => { this.visible = x[0].isIntersecting; }, { rootMargin: '60px' }); this.io.observe(el);
    this.emo = e => { if (e.detail === 'joy' || e.detail === 'praise') this.celebrate(); }; document.addEventListener('mq:emo', this.emo);
    live.add(this); wake();
  }
  fit() { const w = this.el.clientWidth, h = this.H = this.el.clientHeight; if (!w) return; this.low = w < 600 ? 62 : 0; this.k = (h * 0.9 - this.low) / 404; for (const r of Object.values(this.r)) r.el.style.transform = `translate(-50%,0) scale(${this.k})`; this.fx.size(w, h); }
  /** plan: {inst, mystery} — sahifa rejasi (stageplan.js) */
  setPlan({ inst = null, mystery = false } = {}) {
    this.mystery = mystery; this.fixed = inst && rigOf(inst) ? inst : null; this.mel = this.hitI = null; this.solo = null; this.lastNote = -9;
    for (const r of Object.values(this.r)) r.clear(); this.apply();
  }
  apply() { // kim nimani ushlaydi: kuy va zarb birga chalinsa — ansambl (Barchinoy zarbda, Alpomish kuyda)
    const both = this.mel && this.hitI, one = this.mel || this.hitI || this.fixed, want = this.mystery ? {} : both ? { barchin: this.hitI, alpomish: this.mel } : { barchin: one, alpomish: one };
    if (this.solo) want[this.solo.g] = this.solo.id;
    for (const g of GUIDES) this.r[g].setInstrument(want[g] || null);
    const ids = [...new Set(GUIDES.map(g => this.r[g].inst).filter(Boolean))];
    this.el.querySelector('.stg-cap').textContent = ids.map(i => INST[i]?.n || '').filter(Boolean).join(' va ');
    this.el.querySelector('[data-act=stgPlay]').textContent = ids.length ? '▶ Chalib ber' : '▶ Raqs kuyi';
  }
  onNote(e) {
    if (!rigOf(e.id)) return; const s = this.solo && e.owner === this.solo.g;
    if (this.mystery && !s) return; // topishmoqda cholgʻu koʻrsatilmaydi — javobni aytib qoʻymasin
    const hits = !!INST[e.id]?.hits; this.lastNote = Math.max(this.lastNote, e.t); this.silent = 0;
    if (!e.owner) { const k = hits ? 'hitI' : 'mel'; if (this[k] !== e.id) { this[k] = e.id; this.pend = true; } this[hits ? 'hitT' : 'melT'] = e.t; if (this.pend) { this.pend = false; this.apply(); } }
    this.n++; const turn = GUIDES[(this.n >> 3) & 1];
    for (const g of GUIDES) { const r = this.r[g]; if (r.inst !== e.id || (e.owner && e.owner !== g)) continue; if (!e.owner && this.duet === 'navbat' && turn !== g) continue; r.note(e, 1); }
  }
  tick(dt, f, now, p) {
    if (!this.el.isConnected) return;
    // kuy toʻxtatilgan (navbat bor, ovoz yoʻq) yoki bir cholgʻu jim qolgan boʻlsa
    const q = Object.values(this.r).some(r => r.q.length); if (q && f.level < 0.012 && this.lastNote > -9) { if ((this.silent += dt) > 0.7) { for (const r of Object.values(this.r)) r.clear(); this.lastNote = -9; } } else this.silent = 0;
    if (this.mel && this.hitI && Math.min(this.melT, this.hitT) < now - 3 && !q) { this[this.melT < this.hitT ? 'mel' : 'hitI'] = null; this.apply(); }
    if (this.solo && now > this.solo.until) { this.solo = null; this.apply(); }
    const loud = f.level > 0.045; this.mode = performance.now() < this.party ? 'celebrate' : loud ? 'groove' : 'idle';
    for (const g of GUIDES) { const r = this.r[g], pl = r.inst && (r.q.length || now - r.last < 1.1) && r.last + r.q.length > 0; r.update(dt, f, now, this.mode === 'celebrate' ? 'celebrate' : pl ? 'playing' : this.mode, p + (g === 'barchin' ? 0 : 0.5)); if (pl && this.mode !== 'celebrate') this.mode = 'playing'; }
    if (this.el.dataset.mode !== this.mode) this.el.dataset.mode = this.mode; this.fx.draw(dt);
  }
  celebrate(ms = 2400) { this.party = performance.now() + ms; if (this.H) for (let i = 0; i < 8; i++) this.fx.add(this.el.clientWidth * (0.15 + Math.random() * 0.7), this.H * (0.3 + Math.random() * 0.4), 'spark', degreeColor(i)); wake(); }
  /** Qahramon bosildi: u oʻz cholgʻusida (yoki sahnadagi cholgʻuda) yakka chalib beradi */
  async playSolo(g, both = false) {
    const r = this.r[g], id = r.inst || OWN[g]; ac(); if (!rigOf(id)) return;
    if (rigOf(id).pose === 'dj') { play('zamonaviy'); return; }
    if (!INST[id]) return; const tok = this.tok = {};
    await Promise.race([loadSampleList(this.base).then(() => loadInstrument(id)).catch(() => 0), new Promise(s => setTimeout(s, 2500))]); if (this.tok !== tok || !this.el.isConnected) return;
    const x = INST[id], t0 = ac().currentTime + 0.18, hits = x.hits?.map(h => h[0]), V = g === 'barchin';
    const seq = hits ? (V ? [0, 1, 0, 0, 1, 2, 1, 0] : [0, 0, 1, 0, 1, 1, 0, 0]).map((k, i) => [hits[k % hits.length], i * 0.3]) : (V ? [0, 2, 4, 5, 4, 2, 4, 0] : [4, 4, 5, 4, 2, 1, 2, 0]).map((d, i) => [x.keys ? x.keys[d % x.keys.length] : degreeMidi(d, x.base), i * 0.34]);
    if (!both) { this.solo = { g, id, until: t0 + seq.length * 0.34 + 0.9 }; this.apply(); }
    const run = () => seq.forEach(([k, d]) => (hits ? playHit(id, k, t0 + d) : playNote(id, k, 0.42, t0 + d, true)));
    both ? run() : asOwner(g, run); wake();
  }
  playAll() { const id = this.r.alpomish.inst || this.r.barchin.inst; if (id && !this.mystery) this.playSolo(guideId() || 'barchin', true); else play('raqs'); }
  toggleDuet() { this.duet = this.duet === 'birga' ? 'navbat' : 'birga'; const b = this.el.querySelector('[data-act=stgDuet]'), n = this.duet === 'navbat'; b.textContent = n ? '🔁 Navbat bilan' : '👫 Birga'; b.setAttribute('aria-pressed', String(n)); }
}

/* ---------- sahifaga ulash ---------- */
let ST = null, PLAN = null;
/** Sahifa rejasi boʻyicha sahnani koʻrsatish; plan = null — yashirish. root — sahifa ildizi (#app) */
export function mountStage(root, plan, base = '/') {
  const key = plan ? JSON.stringify(plan) : ''; if (!plan) { PLAN = null; ST?.el.remove(); return; }
  ST ||= new CharacterStage({ base });
  const at = root.querySelector(plan.at || '.bar'); if (!at) return;
  if (!ST.el.isConnected || ST.el.previousElementSibling !== at) at[plan.before ? 'before' : 'after'](ST.el);
  ST.el.classList.toggle('mini', !!plan.mini); if (key !== PLAN) { PLAN = key; ST.setPlan(plan); } ST.fit(); wake();
}
export const STACT = {
  stgHero: b => ST?.playSolo(b.dataset.g), stgPlay: () => ST?.playAll(), stgDuet: () => ST?.toggleDuet()
};
export const stageState = () => ST && { mode: ST.mode, inst: Object.fromEntries(GUIDES.map(g => [g, ST.r[g].inst])), duet: ST.duet, mystery: ST.mystery };
