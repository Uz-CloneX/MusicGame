// DJ audio dvigateli: ikki deka (AudioWorklet), mikser kanallari, krossfeyder, beat FX, quloqchin (cue), limiter, yozib olish.
//   deka → TRIM → EQ (HI/MID/LOW, kill) → filtr (LPF/HPF) → kanal feyderi → krossfeyder → [FX] → master → limiter → karnay
//                                 └→ VU (feyderdan oldin)  └→ CUE (quloqchin)
import { ac } from '../audio.js';
import * as M from './math.js';

const BASE = () => import.meta.env?.BASE_URL || '/';
let E = null;
const BUF = new WeakMap();
/** Float32Array → AudioBuffer (keshlanadi) */
export function toBuffer(data, sr = 44100) {
  let b = BUF.get(data);
  if (!b) { b = ac().createBuffer(1, data.length, sr); b.copyToChannel(data, 0); BUF.set(data, b); }
  return b;
}

class Deck {
  constructor(E, id) {
    const c = E.c;
    this.E = E; this.id = id; this.track = null;
    this.node = new AudioWorkletNode(c, 'dj-deck', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
    this.st = { pos: 0, spd: 0, frame: 0, playing: false };
    this.playing = false; this.cue = 0; this.hot = Array(8).fill(null); this.preview = false; this.cueHeld = false;
    this.tempo = 1; this.range = 8; this.keylock = false; this.slip = false; this.vinyl = true; this.rev = false; this.synced = false; this.quant = true;
    this.loop = { on: false, a: 0, b: 0, beats: 4 }; this.roll = null; this.onEnd = null;
    this.node.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'st') { this.st = m; }
      else if (m.t === 'end') { this.playing = false; this.preview = false; this.onEnd?.(); }
    };
  }
  send(m) { this.node.port.postMessage(m); }
  get sr() { return this.track?.sr || 44100; }
  /** Hozirgi pozitsiya (s): oxirgi holatdan audio soat boʻyicha taxmin qilinadi */
  pos() {
    if (!this.track) return 0;
    const c = this.E.c, df = c.currentTime * c.sampleRate - this.st.frame;
    let p = (this.st.pos + this.st.spd * Math.max(0, Math.min(df, 4096))) / this.sr;
    // halqa ichida taxmin halqa oxiridan oshib ketmasin (aks holda koʻrsatkich sakraydi)
    const L = this.loop; if (L.on && L.b > L.a && p >= L.b) p = L.a + ((p - L.a) % (L.b - L.a));
    return Math.max(0, Math.min(this.track.dur, p));
  }
  speed() { return this.st.spd * this.E.c.sampleRate / this.sr; }
  bpm() { return this.track ? M.liveBpm(this.track.bpm, this.tempo) : 0; }
  load(track) {
    this.track = track; this.playing = false; this.preview = false; this.synced = false; this.loop = { on: false, a: 0, b: 0, beats: 4 }; this.loopPending = false; this.roll = null;
    this.send({ t: 'load', data: track.data, sr: track.sr });
    this.send({ t: 'tempo', v: this.tempo }); this.send({ t: 'key', on: this.keylock }); this.send({ t: 'slip', on: this.slip }); this.send({ t: 'dir', v: this.rev ? -1 : 1 });
    this.send({ t: 'loop', a: 0, b: 0, on: false });
    this.cue = 0; this.st = { pos: 0, spd: 0, frame: 0 };
    // xotira nuqtalari: trek boʻlimlari (kirish, asosiy, tanaffus, drop) — haqiqiy dasturlardagi avto-belgilar kabi
    const sp = 60 / track.bpm;
    this.hot = Array(8).fill(null); (track.cues || []).slice(0, 4).forEach((b, i) => { this.hot[i] = b * sp + track.beat0; });
  }
  play() { if (!this.track) return; this.playing = true; this.preview = false; this.send({ t: 'play' }); }
  pause() { this.playing = false; this.preview = false; this.send({ t: 'pause' }); }
  toggle() { if (this.playing) this.pause(); else this.play(); }
  seek(s) { if (!this.track) return; s = Math.max(0, Math.min(this.track.dur - 0.05, s)); this.send({ t: 'seek', pos: s * this.sr }); this.st = { ...this.st, pos: s * this.sr, frame: this.E.c.currentTime * this.E.c.sampleRate }; }
  q(s) { return this.quant && this.track ? M.quantize(s, this.track.bpm, this.track.beat0) : s; }
  /** CUE tugmasi (CDJ uslubi): chalinayotganda — cue nuqtasiga qaytib toʻxtaydi; toʻxtaganda — nuqta qoʻyadi yoki bosib turilganda tinglatadi */
  cueDown() {
    if (!this.track) return;
    this.cueHeld = true;
    if (this.playing) { this.pause(); this.seek(this.cue); return; }
    const p = this.pos();
    if (Math.abs(p - this.cue) < 0.03) { this.preview = true; this.send({ t: 'play' }); }
    else { this.cue = this.q(p); this.seek(this.cue); }
  }
  cueUp() {
    this.cueHeld = false;
    if (this.preview && !this.playing) { this.preview = false; this.send({ t: 'pause' }); this.seek(this.cue); }
  }
  /** Hot cue: boʻsh — nuqta qoʻyadi, bor — oʻsha joydan chaladi; del — oʻchiradi */
  hotcue(i, del = false) {
    if (!this.track) return;
    if (del) { this.hot[i] = null; return; }
    if (this.hot[i] == null) { this.hot[i] = this.q(this.pos()); return; }
    this.seek(this.hot[i]);
    if (!this.playing) this.play();
  }
  /** Avto-halqa (beats zarb): oʻsha oʻlchamdagi halqa yoqilgan boʻlsa — chiqadi */
  autoLoop(beats) {
    if (!this.track) return;
    if (this.loop.on && Math.abs(this.loop.beats - beats) < 1e-6) return this.exitLoop();
    const sp = 60 / this.track.bpm, p = this.pos(), a = this.quant ? M.quantizeDown(p, this.track.bpm, this.track.beat0, Math.min(1, beats)) : p;
    this.setLoop(a, a + beats * sp, beats);
  }
  setLoop(a, b, beats) { this.loop = { on: true, a, b, beats }; this.send({ t: 'loop', a: a * this.sr, b: b * this.sr, on: true }); }
  exitLoop() { this.loop.on = false; this.send({ t: 'loop', a: this.loop.a * this.sr, b: this.loop.b * this.sr, on: false }); }
  loopIn() { if (!this.track) return; const a = this.q(this.pos()); this.loop = { on: false, a, b: 0, beats: 0 }; this.loopPending = true; }
  loopOut() {
    if (!this.track) return;
    if (this.loop.on) return this.exitLoop();
    const a = this.loopPending ? this.loop.a : this.q(this.pos()) - 4 * 60 / this.track.bpm, b = Math.max(this.q(this.pos()), a + 0.05);
    this.loopPending = false; this.setLoop(a, b, (b - a) * this.track.bpm / 60);
  }
  reloop() { if (!this.track || !(this.loop.b > this.loop.a)) return; if (this.loop.on) this.exitLoop(); else { this.setLoop(this.loop.a, this.loop.b, this.loop.beats); this.seek(this.loop.a); } }
  resize(f) {
    if (!this.track) return;
    const beats = f < 1 ? M.halve(this.loop.beats || 4) : M.double(this.loop.beats || 4);
    if (this.loop.on) this.setLoop(this.loop.a, this.loop.a + beats * 60 / this.track.bpm, beats); else this.loop.beats = beats;
  }
  /** Halqa-rulon (ROLL): bosib turilganda kichik halqa, qoʻyib yuborilganda trek oʻz joyidan davom etadi (slip) */
  rollOn(beats) { if (!this.track || !this.playing) return; this.roll = { slip: this.slip }; this.setSlip(true); this.autoLoop(beats); }
  rollOff() { if (!this.roll) return; this.exitLoop(); const s = this.roll.slip; this.roll = null; setTimeout(() => this.setSlip(s), 30); }
  beatJump(beats) {
    if (!this.track) return;
    const d = beats * 60 / this.track.bpm;
    if (this.loop.on) this.setLoop(this.loop.a + d, this.loop.b + d, this.loop.beats);
    this.send({ t: 'shift', by: d * this.sr });
  }
  setTempo(t) { this.tempo = t; this.send({ t: 'tempo', v: t }); }
  setRange(r) { this.range = r; }
  bend(v) { this.send({ t: 'bend', v }); }
  setKey(on) { this.keylock = on; this.send({ t: 'key', on }); }
  setSlip(on) { this.slip = on; this.send({ t: 'slip', on }); }
  setRev(on) { this.rev = on; this.send({ t: 'dir', v: on ? -1 : 1 }); }
  /** Vinil motori: START — tezlashish, STOP — sekin toʻxtash (soniya) */
  motor(start, stop) { this.send({ t: 'motor', start, stop }); }
  touch(on) { this.send({ t: 'touch', on }); }
  scratch(dSec) { this.send({ t: 'scr', d: dSec * this.sr }); }
  /** SYNC: tempo va zarb fazasini boshqa dekaga tenglashtirish */
  sync(other) {
    if (!this.track || !other?.track) return false;
    this.setTempo(M.syncTempo(this.track.bpm, other.bpm()));
    if (this.playing && other.playing) {
      const d = M.phaseShift(this.pos(), this.track.bpm, this.track.beat0, other.pos(), other.track.bpm, other.track.beat0);
      if (Math.abs(d) > 0.003) this.send({ t: 'shift', by: d * this.sr });
    }
    this.synced = true;
    return true;
  }
}

class Channel {
  constructor(E, deck) {
    const c = E.c;
    const bq = (type, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    this.trim = c.createGain(); this.lo = bq('lowshelf', 180); this.mid = bq('peaking', 1000, 0.8); this.hi = bq('highshelf', 3600);
    this.lp = bq('lowpass', 20000, 1.4); this.hp = bq('highpass', 20, 1.4); this.fader = c.createGain(); this.xf = c.createGain();
    this.dry = c.createGain(); this.send = c.createGain(); this.send.gain.value = 0; this.cue = c.createGain(); this.cue.gain.value = 0;
    this.an = c.createAnalyser(); this.an.fftSize = 1024; this.buf = new Float32Array(1024);
    deck.node.connect(this.trim).connect(this.lo).connect(this.mid).connect(this.hi).connect(this.lp).connect(this.hp);
    this.hp.connect(this.fader).connect(this.xf);
    this.xf.connect(this.dry).connect(E.bus); this.xf.connect(this.send).connect(E.fxIn);
    this.hp.connect(this.an); this.hp.connect(this.cue).connect(E.cueBus);
    this.v = { trim: 0, hi: 0, mid: 0, lo: 0, filter: 0, vol: 0.8, cue: false };
    this.fader.gain.value = M.faderGain(0.8);
  }
  set(k, v) {
    const t = ac().currentTime, P = (p, x) => p.setTargetAtTime(x, t, 0.012);
    this.v[k] = v;
    if (k === 'trim') P(this.trim.gain, M.dbToGain(M.trimDb(v)));
    else if (k === 'hi') P(this.hi.gain, Math.max(-40, M.eqDb(v)));
    else if (k === 'mid') P(this.mid.gain, Math.max(-40, M.eqDb(v)));
    else if (k === 'lo') P(this.lo.gain, Math.max(-40, M.eqDb(v)));
    else if (k === 'filter') { const f = M.filterHz(v); P(this.lp.frequency, f.lp); P(this.hp.frequency, f.hp); }
    else if (k === 'vol') P(this.fader.gain, M.faderGain(v));
    else if (k === 'cue') P(this.cue.gain, v ? 1 : 0);
  }
  level() { this.an.getFloatTimeDomainData(this.buf); let p = 0; for (const x of this.buf) { const a = Math.abs(x); if (a > p) p = a; } return p; }
}

/* ---------------- beat FX ---------------- */
export const FX_TYPES = [['echo', 'ECHO'], ['reverb', 'REVERB'], ['flanger', 'FLANGER'], ['phaser', 'PHASER'], ['trans', 'TRANS']];
export const FX_BEATS = [1 / 4, 1 / 2, 3 / 4, 1, 2, 4];
function makeFx(E) {
  const c = E.c, F = { type: 'echo', beats: 3 / 4, depth: 0.5, on: false, target: 'M' };
  const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
  F.in = E.fxIn; F.dry = g(1); F.wet = g(0); F.in.connect(F.dry).connect(E.bus); F.wet.connect(E.bus);
  // ECHO
  F.dl = c.createDelay(4); F.fb = g(0.5); F.dhp = c.createBiquadFilter(); F.dhp.type = 'highpass'; F.dhp.frequency.value = 200; F.eSend = g(0);
  F.in.connect(F.eSend).connect(F.dl).connect(F.dhp).connect(F.fb).connect(F.dl); F.dhp.connect(F.wet);
  // REVERB
  const L = Math.round(c.sampleRate * 2.6), ir = c.createBuffer(2, L, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let s = 7 + ch; for (let i = 0; i < L; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823 - 1) * (1 - i / L) ** 3; } }
  F.cv = c.createConvolver(); F.cv.buffer = ir; F.rSend = g(0); F.in.connect(F.rSend).connect(F.cv).connect(F.wet);
  // FLANGER
  F.fd = c.createDelay(0.05); F.fd.delayTime.value = 0.004; F.ffb = g(0.65); F.fSend = g(0); F.lfo = c.createOscillator(); F.lfoG = g(0.0025);
  F.lfo.connect(F.lfoG).connect(F.fd.delayTime); F.lfo.start();
  F.in.connect(F.fSend).connect(F.fd).connect(F.ffb).connect(F.fd); F.fd.connect(F.wet);
  // PHASER
  F.pSend = g(0); let n = F.pSend; F.aps = [];
  for (let i = 0; i < 4; i++) { const a = c.createBiquadFilter(); a.type = 'allpass'; a.frequency.value = 800; a.Q.value = 0.6; n.connect(a); n = a; F.aps.push(a); }
  F.plfo = c.createOscillator(); F.plfoG = g(650); F.plfo.connect(F.plfoG); F.aps.forEach(a => F.plfoG.connect(a.frequency)); F.plfo.start();
  F.in.connect(F.pSend); n.connect(F.wet);
  // TRANS (zarbga moslab ovozni kesish)
  F.tSend = g(0); F.gate = g(0); F.in.connect(F.tSend).connect(F.gate).connect(F.wet);
  return F;
}
function fxApply(E) {
  const F = E.fx, c = E.c, t = c.currentTime, P = (p, v) => p.setTargetAtTime(v, t, 0.02), bpm = E.masterBpm() || 120, sp = 60 / bpm, d = F.depth, on = F.on;
  const per = Math.max(0.03, F.beats * sp);
  P(F.dl.delayTime, Math.min(3.9, per)); P(F.fb.gain, 0.35 + d * 0.3);
  F.lfo.frequency.setTargetAtTime(1 / (per * 4), t, 0.05); F.plfo.frequency.setTargetAtTime(1 / (per * 4), t, 0.05);
  const add = F.type === 'echo' || F.type === 'reverb';
  P(F.eSend.gain, on && F.type === 'echo' ? 1 : 0); P(F.rSend.gain, on && F.type === 'reverb' ? 0.8 : 0);
  P(F.fSend.gain, on && F.type === 'flanger' ? 1 : 0); P(F.pSend.gain, on && F.type === 'phaser' ? 1 : 0); P(F.tSend.gain, on && F.type === 'trans' ? 1 : 0);
  P(F.wet.gain, on ? (add ? d * 0.9 : d) : F.type === 'echo' || F.type === 'reverb' ? 0.7 : 0); // aks-sado/reverb «dumi» oʻchirilgandan keyin ham soʻnib boradi
  P(F.dry.gain, on && !add ? 1 - d * 0.85 : 1);
  // TRANS: zarbga bogʻlangan kesish (keyingi 8 taktga rejalashtiriladi)
  F.gate.gain.cancelScheduledValues(t);
  F.lastBpm = bpm; F.until = t + 16;
  if (on && F.type === 'trans') {
    const md = E.master(), ph = md?.track ? M.phase(md.pos(), md.track.bpm, md.track.beat0) : 0, start = t + ((1 - ph) * sp) % per;
    F.gate.gain.setValueAtTime(t >= start - per * 0.5 ? 0 : 1, t); // hozir zarbning qaysi yarmida ekanimizga qarab
    for (let k = 0, x = start; k < 400 && x < F.until; k++, x += per) { F.gate.gain.setValueAtTime(1, x); F.gate.gain.setValueAtTime(0, x + per * 0.5); }
  } else F.gate.gain.setValueAtTime(0, t);
  // qaysi kanal effektga yuboriladi
  for (const [id, ch] of Object.entries(E.ch)) { const to = on && (F.target === 'M' || F.target === id); P(ch.send.gain, to ? 1 : 0); P(ch.dry.gain, to ? 0 : 1); }
}

/** Dvigatelni ishga tushirish (bir marta): AudioWorklet moduli yuklanadi */
export async function engine() {
  if (E) { await E.ready; return E; }
  const c = ac();
  E = { c, ready: null };
  E.ready = (async () => {
    await c.audioWorklet.addModule(BASE() + 'dj/deck-worklet.js');
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    E.bus = g(0.8); E.fxIn = g(1); E.cueBus = g(1); E.samp = g(0.8); E.samp.connect(E.bus);
    E.mg = g(0.9); E.lim = c.createDynamicsCompressor(); E.lim.threshold.value = -3; E.lim.knee.value = 0; E.lim.ratio.value = 20; E.lim.attack.value = 0.001; E.lim.release.value = 0.12;
    E.an = c.createAnalyser(); E.an.fftSize = 1024; E.abuf = new Float32Array(1024);
    E.bus.connect(E.mg).connect(E.lim).connect(E.an);
    // chiqish: oddiy (stereo) yoki «quloqchin» rejimi: chap quloq — CUE, oʻng quloq — master
    E.norm = g(1); E.lim.connect(E.norm).connect(c.destination); tapTo(E.lim);
    E.merge = c.createChannelMerger(2); E.sL = g(0); E.sR = g(0);
    E.cueBus.connect(E.sL).connect(E.merge, 0, 0); E.lim.connect(E.sR).connect(E.merge, 0, 1); E.merge.connect(c.destination);
    E.decks = { A: new Deck(E, 'A'), B: new Deck(E, 'B') };
    E.ch = { A: new Channel(E, E.decks.A), B: new Channel(E, E.decks.B) };
    E.xf = 0.5; E.curve = 'smooth';
    E.fx = makeFx(E);
    applyXf();
  })();
  E.master = () => {
    const a = E.decks.A, b = E.decks.B, la = a.playing ? E.ch.A.v.vol * xgain('A') : 0, lb = b.playing ? E.ch.B.v.vol * xgain('B') : 0;
    return la >= lb ? (a.track ? a : b.track ? b : null) : b;
  };
  E.masterBpm = () => E.master()?.bpm() || 0;
  await E.ready;
  return E;
}
const xgain = id => M.xfade(E.xf, E.curve)[id === 'A' ? 0 : 1];
function applyXf() { const [a, b] = M.xfade(E.xf, E.curve), t = E.c.currentTime; E.ch.A.xf.gain.setTargetAtTime(a, t, 0.008); E.ch.B.xf.gain.setTargetAtTime(b, t, 0.008); }
export function setXf(x) { E.xf = x; applyXf(); }
export function setCurve(cv) { E.curve = cv; applyXf(); }
export function setMaster(v) { E.mg.gain.setTargetAtTime(v * 1.1, E.c.currentTime, 0.02); }
export function setSplit(on) { const t = E.c.currentTime; E.norm.gain.setTargetAtTime(on ? 0 : 1, t, 0.02); E.sL.gain.setTargetAtTime(on ? 1 : 0, t, 0.02); E.sR.gain.setTargetAtTime(on ? 1 : 0, t, 0.02); E.split = on; }
export function fxSet(p) { Object.assign(E.fx, p); fxApply(E); }
/** Har kadrda: tempo oʻzgarsa effekt vaqti yangilanadi; TRANS kesishlari tugab qolmasdan oldin uzaytiriladi */
export function fxTick() {
  const F = E?.fx; if (!F?.on) return;
  const bpm = E.masterBpm() || 120;
  if (Math.abs(bpm - (F.lastBpm || 0)) > 0.05 || (F.type === 'trans' && E.c.currentTime > F.until - 4)) fxApply(E);
}
export function masterLevel() { E.an.getFloatTimeDomainData(E.abuf); let p = 0; for (const x of E.abuf) { const a = Math.abs(x); if (a > p) p = a; } return p; }
/** Bir martalik ovoz (sempler): master'ga */
export function playData(data, gain = 0.9, t = 0, rate = 1) {
  const c = E.c, s = c.createBufferSource(), g = c.createGain();
  s.buffer = toBuffer(data); s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(E.samp); s.start(t || c.currentTime);
  return s;
}
export const samplerVol = v => E.samp.gain.setTargetAtTime(v, E.c.currentTime, 0.02);
/** Master chiqishni yozib olish (MediaRecorder) */
export function recStart() {
  if (!window.MediaRecorder || E.rec) return false;
  E.recDest ||= E.c.createMediaStreamDestination(); E.lim.connect(E.recDest);
  const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  const r = new MediaRecorder(E.recDest.stream, type ? { mimeType: type } : undefined), parts = [];
  r.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  E.rec = { r, parts, t0: Date.now(), type: r.mimeType || type || 'audio/webm' };
  r.start(1000);
  return true;
}
export function recStop() {
  const R = E?.rec; if (!R) return Promise.resolve(null);
  E.rec = null;
  return new Promise(res => { R.r.onstop = () => { try { E.lim.disconnect(E.recDest); } catch { /* */ } res(new Blob(R.parts, { type: R.type })); }; R.r.stop(); });
}
export const recSec = () => (E?.rec ? (Date.now() - E.rec.t0) / 1000 : 0);
/** Hammasini toʻxtatish (sahifadan chiqilganda) */
export function stopAll() {
  if (!E?.decks) return;
  Object.values(E.decks).forEach(d => { d.pause(); d.exitLoop(); });
  E.fx.on = false; fxApply(E); setSplit(false);
}
export const getEngine = () => (E?.decks ? E : null);
