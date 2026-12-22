// DJ deka (AudioWorklet): trekni istalgan tezlikda chalish — orqaga ham (scratch), halqa (loop), slip,
// vinil kabi sekin toʻxtash/tezlashish, tempo oʻzgarganda ohang balandligini saqlash (key lock — OLA vaqt choʻzish).
// Pozitsiya — trek namunalari (float). Asosiy oqimga ~23 ms da bir holat yuboriladi.
class DjDeck extends AudioWorkletProcessor {
  constructor() {
    super();
    this.d = null; this.n = 0; this.k = 1; // k — trek namuna chastotasi / kontekst chastotasi
    this.pos = 0; this.spd = 0; this.playing = false;
    this.tempo = 1; this.bend = 0; this.dir = 1; this.motor = 0; this.startS = 0; this.stopS = 0;
    this.touch = false; this.target = 0; this.tau = 0.012; this.relax = 0;
    this.loopA = 0; this.loopB = 0; this.loopOn = false;
    this.slip = false; this.slipPos = 0; this.exc = false;
    this.key = false; this.G = 2048; this.H = 1024; this.gc = 0; this.ga = [0, 0]; this.gn = [0, 1024]; this.ola = false;
    this.tick = 0; this.ended = false;
    this.port.onmessage = e => this.msg(e.data);
  }
  msg(m) {
    switch (m.t) {
      case 'load': this.d = m.data; this.n = m.data.length; this.k = m.sr / sampleRate; this.pos = 0; this.spd = 0; this.playing = false; this.motor = 0; this.loopOn = false; this.ended = false; this.slipPos = 0; break;
      case 'play': this.playing = true; this.ended = false; if (!this.startS) this.motor = 1; break;
      case 'pause': this.playing = false; if (!this.stopS) this.motor = 0; break;
      case 'seek': this.pos = Math.max(0, Math.min(this.n - 1, m.pos)); this.slipPos = this.pos; this.target = this.pos; this.ended = false; break;
      case 'shift': this.pos = Math.max(0, Math.min(this.n - 1, this.pos + m.by)); this.slipPos += m.by; this.target += m.by; break;
      case 'tempo': this.tempo = m.v; break;
      case 'bend': this.bend = m.v; break;
      case 'motor': this.startS = m.start; this.stopS = m.stop; break;
      case 'touch':
        this.touch = m.on; this.target = this.pos;
        if (!m.on) { this.relax = 0.09; if (this.slip) { this.pos = this.slipPos; this.spd = this.desired(); } }
        break;
      case 'scr': this.target += m.d; break;
      case 'loop': this.loopA = m.a; this.loopB = m.b; this.loopOn = m.on; break;
      case 'dir': this.dir = m.v; break;
      case 'slip': this.slip = m.on; this.slipPos = this.pos; break;
      case 'key': this.key = m.on; break;
    }
  }
  desired() { return this.motor * (this.tempo + this.bend) * this.dir; }
  // 4 nuqtali Hermite interpolyatsiyasi
  rd(p) {
    const d = this.d, i = Math.floor(p);
    if (i < 1 || i >= this.n - 2) return 0;
    const f = p - i, xm = d[i - 1], x0 = d[i], x1 = d[i + 1], x2 = d[i + 2];
    const c1 = 0.5 * (x1 - xm), c2 = xm - 2.5 * x0 + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm) + 1.5 * (x0 - x1);
    return ((c3 * f + c2) * f + c1) * f + x0;
  }
  process(_, outputs) {
    const L = outputs[0][0], R = outputs[0][1] || null, N = L.length;
    if (!this.d) { L.fill(0); if (R) R.fill(0); return true; }
    const sr = sampleRate, up = this.startS ? 1 / (this.startS * sr) : 1, down = this.stopS ? 1 / (this.stopS * sr) : 1;
    const bendDecay = Math.exp(-1 / (0.18 * sr));
    for (let j = 0; j < N; j++) {
      // motor (vinil: START bosilganda sekin aylanib ketadi, STOP — sekin toʻxtaydi)
      if (this.playing && this.motor < 1) this.motor = Math.min(1, this.motor + up);
      else if (!this.playing && this.motor > 0) this.motor = Math.max(0, this.motor - down);
      this.bend *= bendDecay;
      let want;
      if (this.touch) { // qoʻl plastinkada: pozitsiya qoʻl harakatiga ergashadi
        want = (this.target - this.pos) / (0.018 * sr);
        if (want > 4) want = 4; else if (want < -4) want = -4;
        this.spd += (want - this.spd) * (1 / (0.004 * sr));
      } else {
        want = this.desired();
        const tau = this.relax > 0 ? this.relax : 0.006;
        this.spd += (want - this.spd) * Math.min(1, 1 / (tau * sr));
        if (this.relax > 0 && Math.abs(want - this.spd) < 0.002) this.relax = 0;
      }
      // chiqish: key lock (OLA) yoki oddiy oʻqish
      const v = this.spd * this.k;
      const ola = this.key && !this.touch && this.motor === 1 && this.dir === 1 && Math.abs(this.spd - 1) > 0.003 && this.spd > 0.25;
      let s;
      if (ola) {
        if (!this.ola) { this.ola = true; this.gc = 0; this.ga[0] = this.pos - this.H * this.k; this.gn[0] = this.H; this.ga[1] = this.pos; this.gn[1] = 0; }
        s = 0;
        for (let g = 0; g < 2; g++) {
          const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * this.gn[g] / this.G);
          s += w * this.rd(this.ga[g] + this.gn[g] * this.k);
          this.gn[g]++;
        }
        if (++this.gc >= this.H) { this.gc = 0; const old = this.gn[0] >= this.gn[1] ? 0 : 1; this.ga[old] = this.pos; this.gn[old] = 0; }
      } else { this.ola = false; s = this.rd(this.pos); }
      L[j] = s; if (R) R[j] = s;
      // pozitsiya
      this.pos += v;
      const exc = this.touch || this.loopOn || this.dir < 0;
      if (this.slip) {
        this.slipPos += this.motor * this.tempo * this.k;
        if (this.exc && !exc) this.pos = this.slipPos; // halqa yoki orqaga chalish tugadi — trek oʻz joyidan davom etadi
        if (!exc) this.slipPos = this.pos;
      }
      this.exc = exc;
      if (this.loopOn && !this.touch && this.loopB > this.loopA) {
        const len = this.loopB - this.loopA;
        if (v > 0 && this.pos >= this.loopB) this.pos -= len * Math.ceil((this.pos - this.loopB + 1e-9) / len);
        else if (v < 0 && this.pos < this.loopA) this.pos += len;
      }
      if (this.pos < 0) {
        this.pos = 0;
        if (!this.touch) {
          this.spd = 0;
          // REV: trek boshiga yetdi — haqiqiy pultdagidek toʻxtaydi (jim «chalinib» qolmaydi)
          if (this.playing && this.dir < 0 && !this.loopOn) { this.playing = false; this.motor = 0; this.port.postMessage({ t: 'end' }); }
        }
      }
      if (this.pos >= this.n - 3) { this.pos = this.n - 3; if (!this.ended && !this.touch) { this.ended = true; this.playing = false; this.motor = 0; this.spd = 0; this.port.postMessage({ t: 'end' }); } }
    }
    if (++this.tick >= 8) { this.tick = 0; this.port.postMessage({ t: 'st', pos: this.pos, spd: this.spd * this.k, frame: currentFrame + N, playing: this.playing, motor: this.motor }); }
    return true;
  }
}
registerProcessor('dj-deck', DjDeck);
