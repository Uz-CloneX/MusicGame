// CharacterRig: rasmdan kesilgan qatlamlardan (bosh, tana, yelka, bilak) yigʻilgan harakatlanuvchi qahramon.
// Faqat transform/opacity oʻzgaradi (GPU), qoʻllar ikki boʻgʻimli teskari kinematika bilan cholgʻudagi nuqtaga boradi.
import { RIG } from './rigdata.js';
import { rigOf, artOf, pitchPos } from './instrig.js';

const B = import.meta.env?.BASE_URL || '/', D = 180 / Math.PI;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Ikki boʻgʻimli qoʻl: yelka S, nishon T, uzunliklar a, b; bend — tirsak tomoni. {e: tirsak, h: qoʻl, k: choʻzilish} */
export function solveArm(S, T, a, b, bend) {
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 0.01, k = 1;
  if (d > (a + b) * 0.995) { k = Math.min(1.22, d / ((a + b) * 0.995)); a *= k; b *= k; if (d > (a + b) * 0.995) { const c = (a + b) * 0.995 / d; dx *= c; dy *= c; d *= c; } }
  if (d < Math.abs(a - b) + 1) { const c = (Math.abs(a - b) + 1) / d; dx *= c; dy *= c; d *= c; }
  const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), t = Math.atan2(dy, dx) + bend * A;
  return { e: [S[0] + a * Math.cos(t), S[1] + a * Math.sin(t)], h: [S[0] + dx, S[1] + dy], k };
}
// tinch turish va emotsiya holatlari: [chap qoʻl, oʻng qoʻl] nishonlari (yelkalar oʻrtasiga nisbatan)
const POSE = {
  idle: [[-112, 62], [112, 62]], wave: [[-104, 66], [128, -58]], joy: [[-128, -64], [128, -64]], praise: [[-104, 58], [120, -70]], wow: [[-124, 8], [124, 8]],
  think: [[-96, 64], [34, -22]], cheer: [[-98, 56], [118, -34]], dance: [[-126, -30], [124, 20]]
};

export class CharacterRig {
  constructor(gid, { prop = true } = {}) {
    this.id = gid; const R = this.R = RIG[gid], W = R.w, H = R.h; this.W = W; this.H = H;
    this.mid = [(R.shoulders[0][0] + R.shoulders[1][0]) / 2, (R.shoulders[0][1] + R.shoulders[1][1]) / 2];
    this.el = document.createElement('div'); this.el.className = 'rg'; this.el.dataset.hero = gid; this.el.setAttribute('aria-hidden', 'true');
    this.el.style.width = W + 'px'; this.el.style.height = H + 'px';
    const img = (name, cls = '') => { const L = R.layers[name], i = new Image(); i.decoding = 'async'; i.draggable = false; i.className = 'rg-i ' + cls; i.src = `${B}heroes/rig/${gid}/${name}.webp`; i.style.cssText = `left:${L.x}px;top:${L.y}px;width:${L.w}px;height:${L.h}px`; i.onerror = () => this.onfail?.(); return i; };
    const box = (cls, ...c) => { const d = document.createElement('div'); d.className = 'rg-l ' + cls; d.append(...c); return d; };
    // orqadan oldinga: oʻz cholgʻusi → yelkalar → tana → bosh → cholgʻu → bilaklar
    this.prop = R.layers.prop && prop ? box('rg-prop', img('prop')) : null;
    const arm = (side, F) => { const U = box('rg-u', img(F + 'U')), L = box('rg-f', img(F + 'F')); return { U, L, side, J: R[F], flip: F === 'arm' && side === 0 }; };
    this.arms = [arm(0, 'arm'), arm(1, 'arm')]; this.holdArm = R.propArm ? { ...arm(0, 'propArm'), flip: false } : null;
    this.head = box('rg-head', img('head'), img('blink', 'rg-blink'), img('m1', 'rg-m rg-m1'), img('m2', 'rg-m rg-m2'), img('m3', 'rg-m rg-m3')); this.head.style.transformOrigin = `${R.neck[0]}px ${R.neck[1]}px`;
    this.body = box('rg-body', img('body')); this.instBox = box('rg-inst');
    const G = this.G = box('rg-all'); G.style.transformOrigin = `${this.mid[0]}px ${H}px`;
    if (this.prop) G.append(this.prop);
    const all = [...this.arms, ...(this.holdArm ? [this.holdArm] : [])];
    G.append(...all.map(a => a.U), this.body, this.head, this.instBox, ...all.map(a => a.L)); this.el.append(G);
    this.t = Math.random() * 9; this.pose = 'idle'; this.inst = null; this.P = null; this.q = []; this.h = POSE.idle.map(p => [...p]); this.hit = [0, 0]; this.lane = 0.3; this.laneT = 0.3; this.last = 0; this.b = { y: 0, r: 0, head: 0, sq: 0 }; this.act = 0; this.gr = 0; this.nextBlink = 2; this.spin = 0; this.bow = 0; this.bowT = 0; this.bel = 0;
    this.useHold(true);
  }
  useHold(v) { this.hold = !!v && !!this.holdArm; if (this.holdArm) { this.holdArm.U.hidden = this.holdArm.L.hidden = !this.hold; this.arms[0].U.hidden = this.arms[0].L.hidden = this.hold; } if (this.prop) this.prop.hidden = !v; }
  /** Cholgʻuni almashtirish (null — cholgʻusiz) */
  setInstrument(id) {
    if (id === this.inst) return; this.inst = id; this.P = id ? rigOf(id) : null; this.q.length = 0; this.instBox.replaceChildren(); this.items = []; this.sticks = this.bowEl = this.target = this.pts = this.tip = null; const P = this.P;
    this.useHold(!P); this.el.classList.toggle('has-inst', !!P); if (!P) { this.inst = null; return; }
    const add = (crop, w) => { const a = artOf(id, crop); if (!a) return null; const i = new Image(); i.decoding = 'async'; i.draggable = false; i.className = 'rg-art' + (a.photo ? ' photo' : ''); i.src = a.src; const h = a.vb ? w * a.vb[3] / a.vb[2] : w * 0.62; i.style.width = w + 'px'; i.style.height = h + 'px'; const it = { el: i, w, h, vb: a.vb || [0, 0, 1, 1], s: a.vb ? w / a.vb[2] : w }; if (a.photo) it.vb = [0, 0, 1, 0.62]; this.instBox.append(i); this.items.push(it); return it; };
    if (P.pose === 'pair') P.crops.forEach(c => add(c, P.w)); else add(P.crop || null, P.w);
    const line = cls => { const d = document.createElement('i'); d.className = cls; this.instBox.append(d); return d; };
    this.sticks = P.stick ? (P.pose === 'hang' ? [null, line('rg-stick')] : [line('rg-stick'), line('rg-stick')]) : null;
    if (P.pose === 'bowV' || P.pose === 'bowS') this.bowEl = line('rg-bow'); else this.bowEl = null;
    this.instBox.animate?.([{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], { duration: 260, easing: 'ease-out' });
  }
  /** Nota hodisasi: vaqti kelganda qoʻl uradi (power — duetda ikkinchi qahramon sekinroq) */
  note(e, power = 1) { if (this.q.length < 60) { this.q.push({ ...e, power }); this.q.sort((a, b) => a.t - b.t); } }
  clear() { this.q.length = 0; }
  // cholgʻu nuqtasi [u,v] → qahramon koordinatasi
  _place(it) {
    const P = this.P, cx = it.vb[0] + it.vb[2] / 2, cy = it.vb[1] + it.vb[3] / 2, a = (P.rot || 0) + this.jig, c = Math.cos(a / D), s = Math.sin(a / D), k = it.s;
    let x = P.x || 0, y = P.y || 0;
    if (P.at) { const u = (P.at[0] - cx) * k, v = (P.at[1] - cy) * k; x = P.mouth[0] - (u * c - v * s); y = P.mouth[1] - (u * s + v * c); }
    it.x = x; it.y = y; it.a = a; it.pt = (u, v) => { const p = (u - cx) * k, q = (v - cy) * k; return [x + p * c - q * s, y + p * s + q * c]; };
    it.el.style.transform = `translate3d(${(this.mid[0] + x - it.w / 2).toFixed(2)}px,${(this.mid[1] + y - it.h / 2).toFixed(2)}px,0) rotate(${a.toFixed(2)}deg)${this.belS && this.P.bellows ? ` scaleX(${this.belS.toFixed(3)})` : ''}`;
  }
  /** Bir kadr. f — features(), now — ovoz vaqti, mode: 'idle' | 'playing' | 'groove' | 'celebrate' */
  update(dt, f, now, mode, beatPh) {
    this.t += dt; const P = this.P, t = this.t, b = this.b, K = k => Math.min(1, dt * k);
    // navbatdagi nota: oldindan koʻtariladi, vaqtida uradi
    let lift = 0; const n0 = this.q[0]; if (n0 && n0.t - now < 0.13) lift = clamp(1 - (n0.t - now) / 0.13, 0, 1);
    while (this.q.length && this.q[0].t <= now) { const e = this.q.shift(); if (now - e.t < 0.4) this._strike(e, now); }
    if (this.q[0]) this.laneNext = this.q[0].m != null && this.inst ? pitchPos(this.inst, this.q[0].m) : null;
    const playing = mode === 'playing', dance = mode === 'groove' || playing, party = mode === 'celebrate';
    this.act = lerp(this.act, playing ? 1 : 0, K(5)); this.gr = lerp(this.gr, party ? 1 : dance ? clamp(0.25 + f.level * 1.6, 0.25, 1) * (playing ? 0.6 : 1) : 0, K(3.2));
    const g = this.gr, S = Math.sin(beatPh * Math.PI), C = Math.sin(beatPh * 2 * Math.PI);
    if (f.beat && dance) this.spin = 1; this.spin *= Math.exp(-dt * 7);
    b.y = lerp(b.y, -Math.abs(S) * 13 * g - this.spin * 3 * g - (party ? Math.abs(Math.sin(t * 7)) * 16 : 0), K(20));
    b.r = lerp(b.r, Math.sin(beatPh * Math.PI) * (3 + f.mid * 5) * g + Math.sin(t * 0.9) * 0.6, K(12));
    b.head = lerp(b.head, C * (2.5 + f.high * 9) * g + Math.sin(t * 1.1) * 1.4 + (this.pose === 'think' && !P ? 6 : 0), K(12));
    b.sq = lerp(b.sq, clamp(f.bass * 0.05 * g + this.spin * 0.02 * g, 0, 0.06), K(18));
    this.jig = P ? Math.sin(beatPh * Math.PI) * 1.8 * g + this.hit[0] * 1.2 : 0; this.hit[0] *= Math.exp(-dt * 11); this.hit[1] *= Math.exp(-dt * 11);
    const br = Math.sin(t * 2) * 0.006;
    this.G.style.transform = `translate3d(0,${b.y.toFixed(2)}px,0) rotate(${b.r.toFixed(2)}deg) scale(${(1 + b.sq * 0.6).toFixed(4)},${(1 - b.sq + br).toFixed(4)})`;
    this.head.style.transform = `rotate(${b.head.toFixed(2)}deg) translateY(${(-Math.abs(C) * 1.5 * g).toFixed(2)}px)`;
    if ((this.nextBlink -= dt) < 0) { this.el.classList.toggle('blink'); this.nextBlink = this.el.classList.contains('blink') ? 0.12 : 2 + Math.random() * 3.5; }
    // cholgʻu va qoʻllar
    let T; const mir = [];
    if (P) {
      this.bel = lerp(this.bel, playing ? Math.sin(t * 3) : 0, K(5)); this.belS = 1 + this.bel * 0.05;
      for (const it of this.items) if (P.pose !== 'pair') this._place(it);
      T = this._hands(P, playing, lift, dt);
    } else {
      const p = POSE[party ? 'joy' : dance && g > 0.2 ? 'dance' : this.pose] || POSE.idle, sw = dance ? Math.sin(beatPh * Math.PI) * 26 * g : Math.sin(t * 1.3) * 4;
      T = [[p[0][0], p[0][1] + sw], [p[1][0] + (this.pose === 'wave' ? Math.sin(t * 6) * 10 : 0), p[1][1] - sw]];
      if (this.hold && !dance && !party && this.pose !== 'joy') T[0] = [-116, -72 + Math.sin(t * 1.3) * 4]; // doira yuzni toʻsmasligi uchun chetda turadi
      else if (this.hold) T[0] = [-118 - Math.abs(sw) * 0.2, -66 - sw * 0.7 + Math.sin(t * 24) * f.high * 6];
    }
    const sp = P && playing ? 26 : 10; for (const i of [0, 1]) { this.h[i][0] = lerp(this.h[i][0], T[i][0], K(sp)); this.h[i][1] = lerp(this.h[i][1], T[i][1], K(sp)); }
    this._arm(this.hold ? this.holdArm : this.arms[0], this.h[0]); this._arm(this.arms[1], this.h[1]);
    if (P?.pose === 'pair') this.items.forEach((it, i) => { const h = this.h[i], a = (i ? 1 : -1) * 12 + this.hit[i] * (i ? -22 : 22), g0 = P.grip[i], gx = (g0[0] - it.vb[0]) * it.s, gy = (g0[1] - it.vb[1]) * it.s; it.el.style.transformOrigin = `${gx}px ${gy}px`; it.el.style.transform = `translate3d(${(this.mid[0] + h[0] - gx).toFixed(2)}px,${(this.mid[1] + h[1] - gy).toFixed(2)}px,0) rotate(${a.toFixed(1)}deg)`; });
    if (this.sticks) this.sticks.forEach((s, i) => { if (!s) return; const h = this.h[i], p = this.tip[i], a = Math.atan2(p[1] - h[1], p[0] - h[0]) * D; s.style.width = P.stick + 14 + 'px'; s.style.transform = `translate3d(${(this.mid[0] + h[0]).toFixed(2)}px,${(this.mid[1] + h[1]).toFixed(2)}px,0) rotate(${a.toFixed(1)}deg)`; });
    if (this.bowEl) { const h = this.h[0], c = this.con, a = Math.atan2(c[1] - h[1], c[0] - h[0]) * D; this.bowEl.style.transform = `translate3d(${(this.mid[0] + h[0]).toFixed(2)}px,${(this.mid[1] + h[1]).toFixed(2)}px,0) rotate(${a.toFixed(1)}deg)`; }
  }
  _hands(P, playing, lift, dt) {
    const it = this.items[0], K = k => Math.min(1, dt * k), t = this.t;
    if (this.laneNext != null && lift > 0) this.laneT = this.laneNext; this.lane = lerp(this.lane, this.laneT, K(16));
    const L = P.lane && it.pt(lerp(P.lane[0], P.lane[1], this.lane), P.lane[2]), hz = this.hit;
    switch (P.pose) {
      case 'strum': { const p = it.pt(...P.h0), s = this.stroke || 1; return [[p[0] + s * hz[0] * 5, p[1] + s * (hz[0] * 26 - 9) - lift * s * 5], [L[0], L[1] + 4 - hz[1] * 3]]; }
      case 'bowV': case 'bowS': {
        this.bow = lerp(this.bow, playing ? this.bowT : 0, K(5)); const c = this.con = it.pt(...P.h0), l = P.pose === 'bowV' ? 66 : 74, a = P.pose === 'bowV' ? 2.95 : 2.55, r = l + this.bow * 26;
        return [[c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], P.pose === 'bowV' ? L : it.pt(...P.h1)];
      }
      case 'flute': case 'pipe': case 'horn': { const p = it.pt(...P.h0), q = it.pt(...P.h1), fl = playing ? Math.sin(t * 17) * 1.6 : 0, sl = P.slide && playing ? this.lane * 34 : 0; return [[p[0], p[1] + fl - hz[0] * 5], [q[0] + sl, q[1] - fl - hz[1] * 6 + sl * 0.14]]; }
      case 'squeeze': { const p = it.pt(...P.h0), q = it.pt(...P.h1), d = P.bellows ? this.bel * 7 : hz[0] * 4; return [[p[0] - d, p[1]], [q[0] + d, q[1] - hz[1] * 5]]; }
      case 'keys': { const s = this.side || 0, o = it.pt(lerp(P.lane[0], P.lane[1], clamp(this.lane + (s ? -0.26 : 0.26), 0, 1)), P.lane[2]), u = i => (i === s ? -lift * 12 + hz[i] * 9 : 0) - 8, A = s ? o : L, Z = s ? L : o; return [[A[0], A[1] + u(0)], [Z[0], Z[1] + u(1)]]; }
      case 'mallet': case 'drum': {
        const s = this.side || 0, pts = P.lane ? null : this.pts ||= [0, 0], hs = Object.values(P.hits || { a: [220, 60], b: [420, 60] }), st = P.stick || 0;
        const at = i => (P.lane ? it.pt(lerp(P.lane[0], P.lane[1], clamp(this.lane + (i === s ? 0 : i ? 0.24 : -0.24), 0, 1)), P.lane[2]) : it.pt(...((i === s && this.target) || pts[i] || hs[Math.min(i, hs.length - 1)])));
        this.tip = [at(0), at(1)].map((p, i) => [p[0], p[1] - (i === s ? lift * 16 - hz[i] * 6 : 0) - (hz[i] > 0.4 ? 0 : 12)]);
        return this.tip.map((p, i) => [p[0] + (i ? 1 : -1) * st * 0.62, p[1] - 4 + st * 0.62]);
      }
      case 'frame': case 'hang': {
        const p = it.pt(...P.h0), q = it.pt(...(this.target || Object.values(P.hits)[0])), st = P.stick || 0, z = -lift * 16 + (hz[1] > 0.4 ? 0 : -9); this.tip = [null, [q[0], q[1] + z]];
        return [[p[0], p[1]], st ? [q[0] + st * 0.75, q[1] + z + st * 0.5] : [q[0] + 10 + lift * 12, q[1] + z + 6]];
      }
      case 'pair': return [0, 1].map(i => [(i ? 1 : -1) * (72 - hz[i] * 6), 30 - (i === (this.side || 0) ? lift * 16 : 0) + hz[i] * 14]);
      default: { const s = this.side || 0; return P.h.map((h, i) => { const p = it.pt(h[0], h[1] * 0.62); return [p[0] + (playing ? Math.sin(t * 5 + i * 2) * 7 : 0), p[1] - 6 - (i === s ? lift * 8 : 0) + hz[i] * 8]; }); }
    }
  }
  _strike(e, now) {
    const P = this.P; if (!P) return; this.last = now; const w = e.power; this.side = this.side ? 0 : 1; this.stroke = -(this.stroke || 1); this.bowT = this.bowT > 0 ? -1 : 1;
    if (e.m != null) this.laneT = pitchPos(this.inst, e.m);
    if (P.hits) this.target = P.hits[e.k] || Object.values(P.hits)[0];
    if (['strum', 'flute', 'pipe', 'horn', 'squeeze', 'bowV', 'bowS'].includes(P.pose)) this.hit = [w, w]; else if (P.pose === 'frame' || P.pose === 'hang') { this.hit = [w * 0.5, w]; } else { this.hit[this.side] = w; if (P.pose === 'drum' && P.hits) { (this.pts ||= [0, 0])[this.side] = this.target; } }
    const it = this.items[0], a = P.hits && it.pt ? it.pt(...this.target) : P.pose === 'pair' ? this.h[this.side] : P.at && it.pt ? it.pt(P.pose === 'horn' ? 600 : 520, 100) : this.tip?.[this.side] || (it.pt ? it.pt(...(P.h0 || [300, 80])) : [0, 40]);
    this.onhit?.({ x: this.mid[0] + a[0], y: this.mid[1] + a[1], fx: P.fx || 'note', e, power: w });
  }
  _arm(A, T) {
    const J = A.J, S = this.R.shoulders[A.side].map((v, i) => v - this.mid[i]), a = Math.hypot(J.elbow[0] - J.root[0], J.elbow[1] - J.root[1]), b = Math.hypot(J.hand[0] - J.elbow[0], J.hand[1] - J.elbow[1]);
    // tirsak doim tashqariga va pastga egiladi
    const cand = [1, -1].map(v => { const s = solveArm(S, T, a, b, v); return { s, v, n: (s.e[0] - S[0]) * (A.side ? 0.6 : -0.6) + s.e[1] - S[1] + (A.bend === v ? 10 : 0) }; });
    const w = cand[0].n > cand[1].n ? cand[0] : cand[1], r = w.s; A.bend = w.v;
    const put = (el, from, to, P0, P1) => { // tasvirdagi from→to kesmasi P0→P1 ga tushadi (flip — oʻng qoʻl aksi)
      const m = A.flip ? -1 : 1, ang0 = Math.atan2(to[1] - from[1], (to[0] - from[0]) * m), ang = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]);
      el.style.transformOrigin = '0 0'; el.style.transform = `translate3d(${(this.mid[0] + P0[0]).toFixed(2)}px,${(this.mid[1] + P0[1]).toFixed(2)}px,0) rotate(${((ang - ang0) * D).toFixed(2)}deg) scale(${(m * r.k).toFixed(3)},${r.k.toFixed(3)}) translate(${-from[0]}px,${-from[1]}px)`;
    };
    put(A.U, J.root, J.elbow, S, r.e); put(A.L, J.elbow, J.hand, r.e, r.h);
  }
  destroy() { this.el.remove(); this.q.length = 0; }
}
