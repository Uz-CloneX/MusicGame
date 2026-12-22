// DJ musiqasi: treklar, launchpad kliplari, sempler va drum-mashina ovozlari.
// Hammasi ilovadagi haqiqiy cholgʻu yozuvlaridan (public/samples) va sintezdan OfflineAudioContext'da yasaladi —
// BPM, tonallik va tuzilish aniq maʼlum (sinxronlash, zarb toʻri va halqalar shu tufayli aniq ishlaydi).
import { loadSampleList, loadInstrument, sampleBank } from '../instsound.js';

const SR = 44100;
const mf = m => 440 * 2 ** ((m - 69) / 12);
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];

/* ---------------- uslublar (har biri — bitta trek va launchpad toʻplami) ---------------- */
// prog — taktlar boʻyicha akkord pogʻonalari (lad ichida), melody — [pogʻona, zarb] (4 takt = 16 zarb), lead — kuy cholgʻusi
export const STYLES = {
  quyosh: { n: 'Quyoshli kun', genre: 'House', bpm: 124, key: 'Am', root: 57, minor: true, prog: [0, 5, 2, 6], groove: 'house', bass: 'offbeat', chords: 'fortepiano', chordPat: 'stab', lead: 'marimba', perc: 'marakas', color: '#ffb300',
    melA: [[4, 1], [2, 0.5], [4, 0.5], [7, 1], [6, 1], [4, 1.5], [2, 0.5], [3, 1], [2, 1], [0, 1], [2, 1], [4, 2], [5, 1], [4, 1]], melB: [[7, 0.5], [6, 0.5], [7, 1], [9, 1], [7, 1], [6, 1], [4, 1], [5, 1], [6, 1], [4, 1], [2, 1], [4, 2], [2, 1], [1, 0.5], [0, 0.5], [0, 2]] },
  doira: { n: 'Doira beat', genre: 'Oʻzbek grooves', bpm: 100, key: 'Dm', root: 50, minor: true, prog: [0, 6, 5, 4], groove: 'usul', bass: 'walk', chords: 'dutor', chordPat: 'strum', lead: 'dutor', perc: 'doira', color: '#e53935',
    melA: [[0, 0.5], [1, 0.5], [2, 1], [4, 1], [3, 0.5], [2, 0.5], [1, 1], [2, 1], [0, 2], [4, 1], [5, 0.5], [4, 0.5], [3, 1], [2, 1], [1, 1], [0, 3]], melB: [[7, 1], [6, 0.5], [5, 0.5], [4, 1], [5, 1], [4, 0.5], [3, 0.5], [2, 1], [1, 2], [2, 1], [3, 1], [4, 1], [3, 0.5], [2, 0.5], [1, 1], [0, 3]] },
  kosmos: { n: 'Kosmik sayohat', genre: 'Elektro', bpm: 128, key: 'Fm', root: 53, minor: true, prog: [0, 5, 6, 4], groove: 'electro', bass: 'sub', chords: 'pad', chordPat: 'sus', lead: 'saw', perc: 'tamburin', color: '#7c4dff',
    melA: [[0, 1], [4, 1], [7, 1], [4, 1], [5, 1], [4, 1], [2, 2], [0, 1], [4, 1], [7, 1], [9, 1], [8, 2], [7, 2]], melB: [[11, 1], [9, 1], [7, 1], [9, 1], [8, 1], [7, 1], [4, 2], [7, 1], [8, 1], [9, 1], [7, 1], [4, 2], [0, 2]] },
  ertak: { n: 'Ertak', genre: 'Hip-hop', bpm: 90, key: 'C', root: 48, minor: false, prog: [0, 5, 3, 4], groove: 'hiphop', bass: 'hiphop', chords: 'fortepiano', chordPat: 'sus', lead: 'glokenshpil', perc: 'tamburin', color: '#26a69a',
    melA: [[4, 1], [2, 1], [4, 1.5], [5, 0.5], [7, 2], [5, 1], [4, 1], [2, 2], [3, 1], [4, 1], [2, 2]], melB: [[7, 1], [9, 1], [7, 1], [5, 1], [4, 2], [2, 2], [3, 1], [2, 1], [1, 1], [-1, 1], [0, 4]] },
  bayram: { n: 'Bayram', genre: 'Festival', bpm: 120, key: 'Gm', root: 55, minor: true, prog: [0, 3, 6, 4], groove: 'march', bass: 'offbeat', chords: 'truba', chordPat: 'stab', lead: 'truba', perc: 'nogora', color: '#fb8c00',
    melA: [[0, 0.5], [0, 0.5], [4, 1], [4, 0.5], [5, 0.5], [4, 1], [3, 0.5], [2, 0.5], [3, 1], [1, 2], [2, 0.5], [3, 0.5], [4, 1], [5, 1], [4, 1], [0, 2]], melB: [[7, 1], [7, 0.5], [6, 0.5], [5, 1], [4, 1], [5, 0.5], [6, 0.5], [7, 1], [4, 2], [5, 1], [4, 1], [3, 1], [1, 1], [0, 2]] },
  raqs: { n: 'Disko raqs', genre: 'Disko', bpm: 116, key: 'Em', root: 52, minor: true, prog: [0, 3, 6, 2], groove: 'disco', bass: 'octave', chords: 'skripka', chordPat: 'sus', lead: 'fleyta', perc: 'tamburin', color: '#ec407a',
    melA: [[7, 1], [4, 0.5], [5, 0.5], [7, 1], [9, 1], [8, 1], [7, 1], [4, 2], [5, 1], [4, 0.5], [2, 0.5], [4, 1], [7, 1], [6, 2], [4, 2]], melB: [[9, 1], [7, 1], [9, 1], [11, 1], [10, 2], [9, 1], [7, 1], [4, 1], [5, 1], [7, 1], [4, 1], [2, 2], [0, 2]] },
  // ---- zamonaviy janrlar (DJ maktabi uchun; hammasi ushbu ilova uchun yozilgan) ----
  texno: { n: 'Tungi shahar', genre: 'Texno', bpm: 128, key: 'Am', root: 57, minor: true, prog: [0, 0, 5, 6], groove: 'techno', bass: 'roll', sub: true, chords: 'pad', chordPat: 'sus', lead: 'saw', perc: 'tamburin', color: '#546e7a',
    melA: [[0, 0.5], [0, 0.5], [7, 1], [0, 0.5], [0, 0.5], [6, 1], [0, 0.5], [0, 0.5], [4, 1], [3, 1], [2, 1], [0, 0.5], [0, 0.5], [7, 1], [0, 0.5], [0, 0.5], [9, 1], [7, 1], [6, 1], [4, 2]], melB: [[7, 1], [6, 0.5], [7, 0.5], [9, 1], [7, 1], [6, 1], [4, 1], [2, 2], [4, 1], [6, 0.5], [7, 0.5], [9, 1], [11, 1], [9, 2], [7, 2]] },
  trep: { n: 'Kuchli qadam', genre: 'Trep', bpm: 140, key: 'Cm', root: 48, minor: true, prog: [0, 5, 3, 4], groove: 'trap', bass: 'trap', sub: true, chords: 'pad', chordPat: 'sus', lead: 'glokenshpil', perc: 'marakas', color: '#37474f',
    melA: [[4, 0.5], [3, 0.5], [2, 1], [0, 1], [2, 1], [4, 1.5], [3, 0.5], [2, 2], [1, 1], [2, 1], [0, 2], [-1, 1], [0, 3]], melB: [[7, 1], [6, 1], [4, 1], [6, 1], [7, 2], [4, 2], [5, 1], [4, 1], [2, 1], [1, 1], [2, 2], [0, 2]] },
  dnb: { n: 'Tez yugurish', genre: 'Drum-n-bas', bpm: 172, key: 'Dm', root: 50, minor: true, prog: [0, 5, 6, 4], groove: 'dnb', bass: 'dnb', sub: true, chords: 'pad', chordPat: 'sus', lead: 'saw', perc: 'tamburin', color: '#00897b',
    melA: [[0, 2], [2, 1], [4, 1], [5, 2], [4, 1], [2, 1], [0, 2], [-1, 1], [0, 1], [2, 4]], melB: [[7, 2], [6, 1], [4, 1], [6, 2], [7, 1], [9, 1], [7, 4], [4, 2], [2, 2]] },
  reggeton: { n: 'Issiq orol', genre: 'Reggeton', bpm: 95, key: 'Gm', root: 55, minor: true, prog: [0, 5, 6, 4], groove: 'dembow', bass: 'dembow', chords: 'fortepiano', chordPat: 'stab', lead: 'marimba', perc: 'marakas', color: '#f4511e',
    melA: [[4, 0.75], [4, 0.75], [2, 0.5], [4, 1], [5, 1], [4, 0.75], [2, 0.75], [0, 0.5], [2, 2], [1, 0.75], [1, 0.75], [0, 0.5], [1, 1], [2, 1], [0, 4]], melB: [[7, 0.75], [7, 0.75], [6, 0.5], [7, 1], [9, 1], [7, 2], [6, 0.75], [6, 0.75], [4, 0.5], [6, 1], [7, 1], [4, 2], [2, 4]] },
  lofi: { n: 'Kitob va choy', genre: 'Lo-fi', bpm: 82, key: 'F', root: 53, minor: false, prog: [3, 2, 1, 0], groove: 'lofi', bass: 'hiphop', chords: 'fortepiano', chordPat: 'sus', lead: 'fortepiano', perc: 'tamburin', color: '#8d6e63',
    melA: [[4, 1.5], [2, 0.5], [0, 2], [1, 1], [2, 1], [4, 2], [6, 1.5], [5, 0.5], [4, 2], [2, 2], [1, 2]], melB: [[7, 2], [6, 1], [4, 1], [5, 2], [4, 1], [2, 1], [3, 1.5], [2, 0.5], [1, 2], [0, 4]] },
  dabstep: { n: 'Robot yuragi', genre: 'Dabstep', bpm: 140, key: 'Em', root: 52, minor: true, prog: [0, 0, 5, 4], groove: 'halftime', bass: 'trap', sub: true, chords: 'pad', chordPat: 'sus', lead: 'saw', perc: 'tamburin', color: '#6a1b9a',
    melA: [[0, 1], [0, 0.5], [3, 0.5], [4, 2], [0, 1], [0, 0.5], [3, 0.5], [6, 2], [0, 1], [0, 0.5], [3, 0.5], [4, 1], [3, 1], [2, 4]], melB: [[7, 1], [7, 0.5], [6, 0.5], [4, 2], [7, 1], [7, 0.5], [9, 0.5], [7, 2], [6, 1], [4, 1], [3, 1], [4, 1], [0, 4]] },
  fank: { n: 'Oltin fank', genre: 'Fank', bpm: 108, key: 'Em', root: 52, minor: true, prog: [0, 3, 0, 4], groove: 'funk', bass: 'funk', chords: 'elektrogitara', chordPat: 'stab', lead: 'saksofon', perc: 'tamburin', color: '#fbc02d',
    melA: [[0, 0.5], [2, 0.5], [3, 0.5], [4, 1], [3, 0.5], [2, 1], [0, 1], [-1, 1], [0, 2], [4, 0.5], [6, 0.5], [7, 1], [6, 0.5], [4, 0.5], [3, 1], [2, 1], [0, 3]], melB: [[7, 1], [7, 0.5], [9, 0.5], [7, 1], [6, 1], [4, 2], [2, 2], [3, 0.5], [4, 0.5], [6, 1], [4, 1], [3, 1], [2, 1], [0, 3]] },
  garaj: { n: 'Shahar chiroqlari', genre: 'UK garaj', bpm: 132, key: 'Bbm', root: 46, minor: true, prog: [0, 5, 2, 6], groove: 'garage', bass: 'offbeat', sub: true, chords: 'fortepiano', chordPat: 'stab', lead: 'fleyta', perc: 'marakas', color: '#3949ab',
    melA: [[4, 1], [2, 0.5], [4, 1], [5, 0.5], [4, 1], [2, 2], [0, 1], [2, 1], [4, 1], [6, 1], [4, 2], [2, 4]], melB: [[7, 1.5], [6, 0.5], [4, 1], [6, 1], [7, 2], [9, 2], [7, 1], [6, 1], [4, 2], [2, 2], [0, 2]] },
  afro: { n: 'Quyosh raqsi', genre: 'Afrobits', bpm: 104, key: 'C', root: 48, minor: false, prog: [0, 3, 4, 3], groove: 'afro', bass: 'walk', chords: 'elektrogitara', chordPat: 'strum', lead: 'marimba', perc: 'marakas', color: '#43a047',
    melA: [[0, 0.5], [2, 0.5], [4, 1], [4, 0.5], [2, 0.5], [4, 1], [5, 1], [4, 1], [2, 2], [4, 0.5], [2, 0.5], [0, 1], [2, 1], [1, 1], [0, 4]], melB: [[7, 0.5], [7, 0.5], [6, 1], [4, 1], [5, 1], [4, 0.5], [2, 0.5], [4, 1], [2, 2], [4, 1], [5, 1], [4, 1], [2, 1], [0, 4]] },
  trans: { n: 'Bulutlar ustida', genre: 'Trans', bpm: 138, key: 'Am', root: 57, minor: true, prog: [0, 5, 2, 6], groove: 'electro', bass: 'offbeat', sub: true, chords: 'pad', chordPat: 'sus', lead: 'saw', perc: 'tamburin', color: '#29b6f6',
    melA: [[0, 1.5], [4, 1.5], [7, 1], [6, 1.5], [4, 1.5], [2, 1], [0, 1.5], [4, 1.5], [7, 1], [9, 2], [7, 2]], melB: [[9, 1.5], [7, 1.5], [6, 1], [7, 1.5], [6, 1.5], [4, 1], [2, 1.5], [4, 1.5], [6, 1], [7, 4]] },
  sintveyv: { n: 'Neon 80', genre: 'Sintveyv', bpm: 100, key: 'Dm', root: 50, minor: true, prog: [0, 5, 2, 6], groove: 'rock', bass: 'octave', sub: true, chords: 'pad', chordPat: 'sus', lead: 'saw', perc: 'tamburin', color: '#d81b60',
    melA: [[0, 2], [2, 1], [4, 1], [7, 2], [6, 1], [4, 1], [5, 2], [4, 1], [2, 1], [4, 4]], melB: [[9, 2], [7, 1], [6, 1], [7, 2], [4, 2], [5, 2], [6, 1], [7, 1], [4, 4]] },
  pop: { n: 'Yulduzlar', genre: 'Pop', bpm: 118, key: 'G', root: 55, minor: false, prog: [0, 4, 5, 3], groove: 'pop', bass: 'octave', chords: 'fortepiano', chordPat: 'stab', lead: 'ksilofon', perc: 'tamburin', color: '#ab47bc',
    melA: [[4, 1], [4, 0.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 2], [5, 1], [5, 0.5], [6, 0.5], [5, 1], [4, 1], [2, 2], [1, 2]], melB: [[7, 1], [7, 1], [6, 1], [5, 1], [4, 2], [2, 2], [3, 1], [4, 1], [5, 1], [4, 1], [2, 2], [0, 2]] },
  ipak: { n: 'Ipak yoʻli EDM', genre: 'Oʻzbek EDM', bpm: 124, key: 'Dm', root: 50, minor: true, prog: [0, 6, 5, 4], groove: 'house', bass: 'offbeat', sub: true, chords: 'dutor', chordPat: 'strum', lead: 'skripka', perc: 'doira', color: '#c62828',
    melA: [[0, 0.5], [1, 0.5], [2, 1], [1, 0.5], [2, 0.5], [4, 1], [3, 0.5], [2, 0.5], [1, 1], [0, 2], [4, 1], [5, 0.5], [4, 0.5], [3, 1], [2, 1], [1, 1], [0, 3]], melB: [[7, 1], [6, 0.5], [5, 0.5], [4, 1], [5, 1], [4, 0.5], [3, 0.5], [2, 1], [1, 2], [2, 1], [4, 1], [3, 0.5], [2, 0.5], [1, 1], [0, 4]] },
  rok: { n: 'Gitara qahramoni', genre: 'Rok', bpm: 120, key: 'Em', root: 52, minor: true, prog: [0, 5, 6, 4], groove: 'rock', bass: 'octave', chords: 'elektrogitara', chordPat: 'strum', lead: 'elektrogitara', perc: 'tamburin', color: '#b71c1c',
    melA: [[0, 1], [0, 0.5], [2, 0.5], [3, 1], [2, 1], [0, 1], [-1, 1], [0, 2], [4, 1], [4, 0.5], [6, 0.5], [7, 1], [6, 1], [4, 4]], melB: [[7, 1.5], [6, 0.5], [7, 1], [9, 1], [7, 2], [4, 2], [6, 1.5], [4, 0.5], [3, 1], [2, 1], [0, 4]] }
};
/** DJ pulti kutubxonasi (oltita trek) */
export const TRACK_IDS = Object.keys(STYLES);
// har qaysi qism: launchpad ustunlari ham shu tartibda
export const PARTS = [['drums', 'Baraban', '#e53935'], ['perc', 'Perkussiya', '#fb8c00'], ['bass', 'Bas', '#fdd835'], ['chords', 'Akkordlar', '#43a047'], ['lead', 'Kuy', '#00acc1'], ['arp', 'Arpedjio', '#1e88e5'], ['pad', 'Fon', '#8e24aa'], ['fx', 'Effekt', '#ec407a']];

/* ---------------- offlayn ovoz yasovchi ---------------- */
function maker(C, dest) {
  const nb = C.createBuffer(1, SR, SR), nd = nb.getChannelData(0);
  let seed = 12345; for (let i = 0; i < nd.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; nd[i] = seed / 0x3fffffff - 1; }
  const env = (t, a, hold, r, p) => { const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.setValueAtTime(p, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + r); g.connect(dest); return g; };
  const S = {
    C, dest,
    buf(b, t, rate = 1, p = 0.8, dur = null, loopStart = null) {
      const s = C.createBufferSource(), g = C.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = p;
      if (dur != null && loopStart != null && loopStart < b.duration - 0.1) { s.loop = true; s.loopStart = loopStart; s.loopEnd = b.duration; }
      s.connect(g).connect(dest); s.start(t);
      if (dur != null) { g.gain.setValueAtTime(p, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12); s.stop(t + dur + 0.15); }
    },
    /** yozib olingan cholgʻuda nota (diapazondan tashqarisi oktavaga suriladi) */
    note(inst, m, t, dur, p = 0.7) {
      const b = sampleBank(inst); if (!b?.notes.length) return false;
      const lo = b.notes[0][0] - 5, hi = b.notes[b.notes.length - 1][0] + 5;
      while (m < lo) m += 12; while (m > hi) m -= 12;
      let n = b.notes[0]; for (const x of b.notes) if (Math.abs(x[0] - m) < Math.abs(n[0] - m)) n = x;
      S.buf(n[1], t, 2 ** ((m - n[0]) / 12), p, n[2] ? dur : Math.max(dur, 0.3) + 0.6, n[2]);
      return true;
    },
    hit(inst, k, t, p = 0.8, rate = 1) { const b = sampleBank(inst)?.hits?.[k]; if (b) S.buf(b, t, rate, p); return !!b; },
    saw(m, t, dur, p = 0.15, cut = 2400, q = 4, a = 0.005, det = 9) {
      const fl = C.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q; fl.frequency.setValueAtTime(cut * 0.25, t); fl.frequency.exponentialRampToValueAtTime(cut, t + a + 0.03); fl.frequency.exponentialRampToValueAtTime(cut * 0.45, t + dur + 0.1);
      fl.connect(env(t, a, Math.max(0, dur - a), 0.12, p));
      [-det, det].forEach(d => { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mf(m); o.detune.value = d; o.connect(fl); o.start(t); o.stop(t + dur + 0.25); });
    },
    pad(m, t, dur, p = 0.06) { [0, 7, -7].forEach(d => { const o = C.createOscillator(), fl = C.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = mf(m); o.detune.value = d; fl.type = 'lowpass'; fl.frequency.value = 1400; o.connect(fl).connect(env(t, Math.min(0.6, dur * 0.3), dur * 0.6, 0.5, p)); o.start(t); o.stop(t + dur + 0.6); }); },
    sub(m, t, dur, p = 0.5) { const o = C.createOscillator(); o.type = 'sine'; o.frequency.value = mf(m); o.connect(env(t, 0.005, Math.max(0, dur - 0.05), 0.06, p)); o.start(t); o.stop(t + dur + 0.1); const o2 = C.createOscillator(); o2.type = 'triangle'; o2.frequency.value = mf(m + 12); o2.connect(env(t, 0.005, Math.max(0, dur - 0.05), 0.05, p * 0.18)); o2.start(t); o2.stop(t + dur + 0.1); },
    pluck(m, t, p = 0.12) { const o = C.createOscillator(), fl = C.createBiquadFilter(); o.type = 'square'; o.frequency.value = mf(m); fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(5000, t); fl.frequency.exponentialRampToValueAtTime(400, t + 0.25); o.connect(fl).connect(env(t, 0.002, 0.02, 0.28, p)); o.start(t); o.stop(t + 0.4); },
    noise(t, dur, type, f0, f1, p, q = 1, a = 0.005) { const s = C.createBufferSource(), fl = C.createBiquadFilter(); s.buffer = nb; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); s.connect(fl).connect(env(t, a, Math.max(0, dur - a - 0.05), 0.05, p)); s.start(t, (t * 7.3) % 0.9); s.stop(t + dur + 0.1); },
    tone(type, f0, f1, t, dur, p, a = 0.002) { const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); o.connect(env(t, a, 0, dur, p)); o.start(t); o.stop(t + dur + 0.05); }
  };
  return S;
}

/* ---------------- qismlar (bir takt): S — ovoz yasovchi, st — uslub, t — takt boshi, sp — zarb davomiyligi, bar — takt raqami, v — variant ---------------- */
const scaleOf = st => (st.minor ? MINOR : MAJOR);
const deg = (st, d, oct = 0) => { const sc = scaleOf(st), o = Math.floor(d / 7); return st.root + 12 * (o + oct) + sc[((d % 7) + 7) % 7]; };
const chord = (st, d, oct = 0) => [deg(st, d, oct), deg(st, d + 2, oct), deg(st, d + 4, oct)];
const at = (t, sp, step) => t + step * sp / 4; // 16-lik qadam

const DRUMS = {
  house(S, t, sp, v) {
    for (let k = 0; k < 4; k++) if (v !== 3 || k < 2) S.hit('baraban', 'kick', at(t, sp, k * 4), 0.95);
    if (v !== 2) for (let k = 0; k < 4; k++) S.hit('baraban', 'hat', at(t, sp, k * 4 + 2), 0.55);
    if (v === 1) { [4, 12].forEach(s => S.hit('baraban', 'snare', at(t, sp, s), 0.6)); for (let s = 0; s < 16; s += 2) if (s % 4) S.hit('baraban', 'hat', at(t, sp, s + 1), 0.25); }
    if (v === 3) for (let s = 8; s < 16; s++) S.hit('baraban', 'snare', at(t, sp, s), 0.25 + s * 0.03);
  },
  electro(S, t, sp, v) {
    for (let k = 0; k < 4; k++) if (v !== 3) S.hit('baraban', 'kick', at(t, sp, k * 4), 1);
    if (v !== 2) { [4, 12].forEach(s => S.hit('baraban', 'snare', at(t, sp, s), 0.55)); for (let s = 0; s < 16; s++) S.hit('baraban', 'hat', at(t, sp, s), s % 2 ? 0.2 : 0.38); }
    if (v === 3) for (let s = 0; s < 16; s += s < 8 ? 2 : 1) S.hit('baraban', 'snare', at(t, sp, s), 0.2 + s * 0.035);
  },
  disco(S, t, sp, v) {
    for (let k = 0; k < 4; k++) S.hit('baraban', 'kick', at(t, sp, k * 4), 0.9);
    if (v !== 2) { for (let k = 0; k < 4; k++) S.hit('baraban', 'hat', at(t, sp, k * 4 + 2), 0.6); [4, 12].forEach(s => S.hit('baraban', 'snare', at(t, sp, s), 0.55)); }
    if (v === 1) for (let s = 0; s < 16; s += 4) S.hit('baraban', 'hat', at(t, sp, s), 0.25);
    if (v === 3) [10, 11, 13, 14, 15].forEach(s => S.hit('baraban', 'tom', at(t, sp, s), 0.5));
  },
  hiphop(S, t, sp, v) {
    const sw = s => at(t, sp, s) + (s % 2 ? sp * 0.06 : 0);
    [0, 7, 10].forEach(s => { if (v !== 2 || s === 0) S.hit('baraban', 'kick', sw(s), 0.95); });
    [4, 12].forEach(s => S.hit('baraban', 'snare', sw(s), 0.7));
    if (v !== 2) for (let s = 0; s < 16; s += 2) S.hit('baraban', 'hat', sw(s), s % 4 ? 0.25 : 0.4);
    if (v === 3) [13, 14, 15].forEach(s => S.hit('baraban', 'snare', sw(s), 0.4));
  },
  usul(S, t, sp, v) {
    [[0, 'bum'], [4, 'tak'], [6, 'tak'], [8, 'bum'], [12, 'tak'], [14, 'shiq']].forEach(([s, k]) => S.hit('doira', k, at(t, sp, s), k === 'bum' ? 0.9 : 0.6));
    if (v !== 2) [0, 8].forEach(s => S.hit('baraban', 'kick', at(t, sp, s), 0.8));
    if (v === 1) { [4, 12].forEach(s => S.hit('baraban', 'snare', at(t, sp, s), 0.35)); for (let s = 2; s < 16; s += 4) S.hit('baraban', 'hat', at(t, sp, s), 0.3); }
    if (v === 3) for (let s = 8; s < 16; s++) S.hit('doira', 'tak', at(t, sp, s), 0.3 + s * 0.03);
  },
  march(S, t, sp, v) {
    [[0, 'dum'], [4, 'tak'], [6, 'tak'], [8, 'dum'], [12, 'tak'], [13, 'tak'], [14, 'tak']].forEach(([s, k]) => S.hit('nogora', k, at(t, sp, s), k === 'dum' ? 0.9 : 0.55));
    if (v !== 2) for (let k = 0; k < 4; k++) S.hit('baraban', 'kick', at(t, sp, k * 4), 0.75);
    if (v === 1) [4, 12].forEach(s => S.hit('baraban', 'snare', at(t, sp, s), 0.5));
    if (v === 3) for (let s = 0; s < 16; s++) S.hit('baraban', 'snare', at(t, sp, s), 0.15 + s * 0.04);
  }
};
// zamonaviy janrlar barabanlari: k — katta baraban, s — kichik baraban, h — xet (16-lik qadamlar; kasr — tez «rulon»),
// h1/g1 — variant 1 dagi qoʻshimcha xet/yengil kichik baraban, sw — sving, sv/hv — kuch
const EV8 = [0, 2, 4, 6, 8, 10, 12, 14], ODD = [1, 3, 5, 7, 9, 11, 13, 15], ALL16 = [...Array(16).keys()];
const GP = {
  techno: { k: [0, 4, 8, 12], s: [4, 12], sv: 0.4, h: [2, 6, 10, 14], hv: 0.55, h1: ODD },
  trap: { k: [0, 7, 10], s: [8], sv: 0.75, h: EV8, hv: 0.32, h1: [13, 13.5, 14, 14.33, 14.66, 15, 15.25, 15.5, 15.75] },
  dnb: { k: [0, 10], s: [4, 12], sv: 0.75, h: EV8, hv: 0.3, g1: [7, 15] },
  dembow: { k: [0, 4, 8, 12], s: [3, 6, 11, 14], sv: 0.55, h: EV8, hv: 0.22, h1: ODD },
  lofi: { k: [0, 9], s: [4, 12], sv: 0.45, h: EV8, hv: 0.2, sw: 0.1, g1: [15] },
  halftime: { k: [0, 10], s: [8], sv: 0.8, h: EV8, hv: 0.3, h1: [3, 7, 11, 15] },
  funk: { k: [0, 3, 10], s: [4, 12], sv: 0.65, h: ALL16, hv: 0.2, g1: [7, 9, 15] },
  garage: { k: [0, 10], s: [4, 12], sv: 0.6, h: [2, 6, 10, 14], hv: 0.45, sw: 0.12, h1: [1, 5, 9, 13] },
  afro: { k: [0, 7, 10], s: [4, 11], sv: 0.45, h: EV8, hv: 0.3, h1: ODD },
  rock: { k: [0, 6, 8], s: [4, 12], sv: 0.75, h: EV8, hv: 0.4, g1: [14, 15] },
  pop: { k: [0, 8, 10], s: [4, 12], sv: 0.65, h: EV8, hv: 0.35, h1: [15] }
};
const gen = ({ k, s, h, h1 = [], g1 = [], sw = 0, sv = 0.6, hv = 0.4 }) => (S, t, sp, v) => {
  const T = x => at(t, sp, x) + (Math.floor(x) % 2 ? sp * sw : 0);
  k.forEach(x => { if (v !== 2 || x === 0) S.hit('baraban', 'kick', T(x), 0.95); });
  if (v !== 2) { s.forEach(x => S.hit('baraban', 'snare', T(x), sv)); h.forEach(x => S.hit('baraban', 'hat', T(x), hv)); }
  if (v === 1) { h1.forEach(x => S.hit('baraban', 'hat', T(x), hv * 0.6)); g1.forEach(x => S.hit('baraban', 'snare', T(x), sv * 0.35)); }
  if (v === 3) for (let x = 8; x < 16; x++) S.hit('baraban', 'snare', T(x), 0.2 + x * 0.03);
};
for (const [g, p] of Object.entries(GP)) DRUMS[g] = gen(p);
const PERC = {
  marakas: (S, t, sp, v) => { for (let s = 0; s < 16; s += v === 1 ? 1 : 2) S.hit('marakas', s % 4 === 2 ? 'chiq' : 'shiq', at(t, sp, s), s % 2 ? 0.25 : 0.45); },
  tamburin: (S, t, sp, v) => { for (let s = 2; s < 16; s += 4) S.hit('tamburin', v === 1 ? 'chak' : 'shiq', at(t, sp, s), 0.45); if (v === 1) [7, 15].forEach(s => S.hit('tamburin', 'shiq', at(t, sp, s), 0.3)); },
  doira: (S, t, sp, v) => { for (let s = 0; s < 16; s += 2) S.hit('doira', s % 8 === 0 ? 'bum' : s % 4 ? 'shiq' : 'tak', at(t, sp, s) + (v ? sp * 0.04 : 0), 0.4); },
  nogora: (S, t, sp) => { [2, 3, 10, 11].forEach(s => S.hit('nogora', 'tak', at(t, sp, s), 0.35)); S.hit('doira', 'shiq', at(t, sp, 8), 0.4); }
};
function bassPart(S, st, t, sp, bar, v) {
  const r = deg(st, st.prog[bar % 4], -2 + (st.root < 52 ? 1 : 0)), b = (m, s, len, p = 0.75) => (st.bass === 'sub' || st.sub ? S.sub(m, at(t, sp, s), len * sp / 4, 0.55) : S.note('basgitara', m, at(t, sp, s), len * sp / 4, p));
  switch (st.bass) {
    case 'offbeat': for (let k = 0; k < 4; k++) b(r, k * 4 + 2, 2); if (v) b(r + 12, 15, 1, 0.5); break;
    case 'octave': for (let s = 0; s < 16; s += 2) b(s % 4 ? r + 12 : r, s, 1.6, 0.7); break;
    case 'walk': [[0, 0], [4, 2], [8, 4], [12, 5]].forEach(([s, d]) => b(deg(st, st.prog[bar % 4] + d, -2 + (st.root < 52 ? 1 : 0)), s, 3.5)); break;
    case 'hiphop': b(r, 0, 6); b(r, 7, 2, 0.6); b(r + 7, 10, 4, 0.6); break;
    case 'trap': b(r, 0, 6); b(r, 10, 3); if (v) b(r + 12, 14, 2, 0.5); break;
    case 'roll': for (let s = 0; s < 16; s++) if (s % 4) b(r, s, 0.8, 0.6); break;
    case 'dnb': b(r, 0, 8); b(r + 7, 10, 4); if (v) b(r + 12, 14, 2, 0.5); break;
    case 'dembow': for (let k = 0; k < 4; k++) b(r, k * 4, 2.5); if (v) b(r + 12, 14, 1, 0.5); break;
    case 'funk': [[0, 0, 1.5], [3, 12, 0.8], [6, 0, 1], [8, 0, 1], [10, 10, 0.8], [11, 12, 0.8], [14, 7, 1.5]].forEach(([s, o, l]) => b(r + o, s, l, 0.7)); break;
    default: for (let k = 0; k < 4; k++) b(r, k * 4, 3.5); if (v) { b(r, 14, 1); b(r + 12, 15, 1); }
  }
}
function chordPart(S, st, t, sp, bar, v) {
  const c = chord(st, st.prog[bar % 4], 0), inst = st.chords;
  const play = (s, len, p) => c.forEach((m, i) => (inst === 'pad' ? S.pad(m + 12, at(t, sp, s), len * sp / 4, 0.05) : S.note(inst, m + (inst === 'dutor' ? 0 : 12), at(t, sp, s) + i * (st.chordPat === 'strum' ? 0.018 : 0), len * sp / 4, p)));
  if (st.chordPat === 'stab') [0, 6, 10, 14].forEach(s => play(s, 1.5, v ? 0.4 : 0.32));
  else if (st.chordPat === 'strum') [0, 3, 6, 8, 11, 14].forEach(s => play(s, 2, 0.3));
  else play(0, 16, inst === 'skripka' ? 0.28 : 0.35);
}
function leadPart(S, st, t, sp, bar, v) {
  const mel = v % 2 ? st.melB : st.melA, up = v >= 2 ? 1 : 0; let b = 0; const want = bar % 4 * 4;
  for (const [d, len] of mel) {
    if (b + len > want && b < want + 4) {
      const tt = t + (b - want) * sp; if (tt >= t - 1e-6) {
        const m = deg(st, d, (st.lead === 'glokenshpil' ? 2 : 1) + up);
        if (st.lead === 'saw') S.saw(m, tt, len * sp * 0.9, 0.11, 3200); else S.note(st.lead, m, tt, len * sp * 0.92, 0.55);
      }
    }
    b += len;
  }
}
function arpPart(S, st, t, sp, bar, v) {
  const c = chord(st, st.prog[bar % 4], 1), seq = v ? [0, 1, 2, 1, 0, 2, 1, 2] : [0, 1, 2, 3, 2, 1, 0, 1];
  for (let s = 0; s < 16; s++) { const k = seq[s % 8], m = k === 3 ? c[0] + 12 : c[k]; S.pluck(m, at(t, sp, s), 0.08); }
}
function padPart(S, st, t, sp, bar) { chord(st, st.prog[bar % 4], 0).forEach(m => S.pad(m, t, sp * 4, 0.045)); }
function fxPart(S, st, t, sp, bar, v) {
  if (v === 0) S.noise(t, sp * 4, 'bandpass', 300, 6000, 0.12, 2, sp * 3); // koʻtariluvchi shovqin (riser)
  else if (v === 1) { S.hit('baraban', 'crash', t, 0.7); S.tone('sine', 120, 40, t, 0.8, 0.5); }
  else if (v === 2) for (let k = 0; k < 4; k++) S.tone('square', 1800, 300, t + k * sp, 0.12, 0.05); // lazer
  else S.noise(t, sp * 4, 'highpass', 8000, 500, 0.1, 1, 0.01);
}
const PART_FN = {
  drums: (S, st, t, sp, bar, v) => DRUMS[st.groove](S, t, sp, v),
  perc: (S, st, t, sp, bar, v) => PERC[st.perc](S, t, sp, v),
  bass: bassPart, chords: chordPart, lead: leadPart, arp: arpPart, pad: padPart, fx: fxPart
};

/* ---------------- toʻliq trek: tuzilish (36 takt) ---------------- */
// [taktlar, { qism: variant }]
const ARR = [
  [4, { drums: 2, perc: 0 }], [4, { drums: 0, perc: 0, bass: 0 }],
  [8, { drums: 0, perc: 0, bass: 0, chords: 0, lead: 0 }],
  [6, { pad: 0, lead: 0, perc: 0 }], [2, { pad: 0, drums: 3, fx: 0 }],
  [8, { drums: 1, perc: 1, bass: 1, chords: 1, lead: 1, arp: 0 }],
  [4, { drums: 0, perc: 0, bass: 0 }]
];
export const TRACK_BARS = ARR.reduce((s, a) => s + a[0], 0);
/** Trek boʻlimlari (zarb): kirish, asosiy, tanaffus, drop, chiqish — pultdagi «xotira nuqtalari» */
export const SECTIONS = (() => { let b = 0; return ARR.map(([n], i) => { const s = b; b += n; return [s * 4, ['Kirish', 'Kirish 2', 'Asosiy', 'Tanaffus', 'Koʻtarilish', 'Drop', 'Chiqish'][i]]; }); })();
const NEED = ['baraban', 'doira', 'nogora', 'marakas', 'tamburin', 'basgitara', 'fortepiano', 'marimba', 'dutor', 'glokenshpil', 'truba', 'skripka', 'fleyta', 'elektrogitara', 'saksofon', 'ksilofon'];
let ready = null;
/** Kerakli cholgʻu yozuvlarini yuklash (bir marta) */
export function loadKit(base = '/') {
  ready ||= loadSampleList(base).then(() => Promise.all(NEED.map(id => loadInstrument(id).catch(() => false))));
  return ready;
}
async function renderBars(st, bars, fill) {
  const sp = 60 / st.bpm, len = Math.ceil((bars * 4 * sp + 1.5) * SR);
  const C = new OfflineAudioContext(1, len, SR), comp = C.createDynamicsCompressor(), g = C.createGain();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.15; g.gain.value = 0.85;
  g.connect(comp).connect(C.destination);
  const S = maker(C, g);
  fill(S, sp);
  return { data: (await C.startRendering()).getChannelData(0), sp };
}
const CACHE = new Map();
/** Toʻliq trekni yasash: { id, n, genre, bpm, key, color, beat0, dur, data(Float32Array, 44.1 kHz), wave } */
export function renderTrack(id) {
  if (CACHE.has(id)) return CACHE.get(id);
  const st = STYLES[id];
  const p = (async () => {
    await loadKit(import.meta.env?.BASE_URL || '/');
    // Har boʻlim alohida (parallel) yasaladi: bitta katta grafda minglab tugun oxirigacha qolib, yasash juda sekinlashadi.
    // 8 taktli boʻlim — 4 taktli blokning ikki marta takrori (akkordlar 4 taktda takrorlanadi, natija bir xil).
    const sp = 60 / st.bpm, barN = 4 * sp * SR, data = new Float32Array(Math.ceil((TRACK_BARS * 4 * sp + 1.5) * SR));
    let b0 = 0;
    await Promise.all(ARR.map(([n, parts]) => {
      const s0 = b0; b0 += n;
      const rep = n === 8 ? 2 : 1, len = n / rep;
      return renderBars(st, len, (S, sp) => {
        for (let k = 0; k < len; k++) for (const [part, v] of Object.entries(parts)) {
          if (part === 'fx' && k !== len - 1 && v === 0) continue;
          PART_FN[part](S, st, k * 4 * sp, sp, s0 + k, part === 'fx' && v === 0 ? 0 : v);
        }
        if (s0) S.hit('baraban', 'crash', 0, 0.5); // har boʻlim boshida tarelka
      }).then(({ data: d }) => {
        for (let r = 0; r < rep; r++) { const off = Math.round((s0 + r * len) * barN), L = Math.min(d.length, data.length - off); for (let i = 0; i < L; i++) data[off + i] += d[i]; }
      });
    }));
    // trek oxiri: soʻnggi taktdan keyin 1.5 s soʻnish
    const end = Math.round(TRACK_BARS * 4 * sp * SR);
    for (let i = end; i < data.length; i++) data[i] *= Math.max(0, 1 - (i - end) / (1.5 * SR));
    return { id, n: st.n, genre: st.genre, bpm: st.bpm, key: st.key, color: st.color, beat0: 0, sr: SR, dur: data.length / SR, data, wave: waveOf(data), cues: [0, 2, 3, 5].map(i => SECTIONS[i][0]), sections: SECTIONS };
  })();
  p.catch(() => CACHE.delete(id));
  CACHE.set(id, p);
  return p;
}
/** Launchpad klipi: 4 takt (butun akkord ketma-ketligi), bitta qism, variant 0..3 */
export const CLIP_BARS = 4;
export async function renderClip(styleId, part, v) {
  const key = `clip:${styleId}:${part}:${v}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const st = STYLES[styleId];
  const p = (async () => {
    await loadKit(import.meta.env?.BASE_URL || '/');
    const { data, sp } = await renderBars(st, CLIP_BARS, (S, sp) => { for (let bar = 0; bar < CLIP_BARS; bar++) PART_FN[part](S, st, bar * 4 * sp, sp, bar, v); });
    // halqa: oxiridan oshib ketgan «dum» boshiga qoʻshiladi (choksiz takrorlash)
    const L = Math.round(CLIP_BARS * 4 * sp * SR), out = new Float32Array(L);
    for (let i = 0; i < data.length; i++) out[i % L] += data[i];
    return out;
  })();
  p.catch(() => CACHE.delete(key));
  CACHE.set(key, p);
  return p;
}

/* ---------------- toʻlqin shakli: 3 chastota polosasi (past — koʻk, oʻrta — toʻq sariq, yuqori — oq) ---------------- */
export const WAVE_HOP = 256;
export function waveOf(x) {
  const n = Math.ceil(x.length / WAVE_HOP), lo = new Float32Array(n), mid = new Float32Array(n), hi = new Float32Array(n);
  const a1 = 1 - Math.exp(-2 * Math.PI * 220 / SR), a2 = 1 - Math.exp(-2 * Math.PI * 2500 / SR);
  let l1 = 0, l2 = 0;
  for (let i = 0; i < x.length; i++) {
    l1 += a1 * (x[i] - l1); l2 += a2 * (x[i] - l2);
    const j = (i / WAVE_HOP) | 0, h = x[i] - l2, m = l2 - l1;
    if (Math.abs(l1) > lo[j]) lo[j] = Math.abs(l1);
    if (Math.abs(m) > mid[j]) mid[j] = Math.abs(m);
    if (Math.abs(h) > hi[j]) hi[j] = Math.abs(h);
  }
  return { lo, mid, hi, hop: WAVE_HOP, sr: SR };
}

/* ---------------- sempler ovozlari: 3 ta bank × 16 pad ---------------- */
// [nom, rang, yasovchi(S)] — yasovchi: haqiqiy yozuv yoki sintez
const tone = (S, type, f0, f1, dur, p, a) => S.tone(type, f0, f1, 0.01, dur, p, a);
export const SAMPLER_BANKS = [
  ['Baraban', [
    ['Katta baraban', '#e53935', S => S.hit('baraban', 'kick', 0.01, 1)], ['Kichik baraban', '#e53935', S => S.hit('baraban', 'snare', 0.01, 0.9)], ['Xet', '#fdd835', S => S.hit('baraban', 'hat', 0.01, 0.8)], ['Tarelka', '#fdd835', S => S.hit('baraban', 'crash', 0.01, 0.8)],
    ['Tom', '#fb8c00', S => S.hit('baraban', 'tom', 0.01, 0.9)], ['Past tom', '#fb8c00', S => S.hit('baraban', 'tom', 0.01, 0.9, 0.75)], ['Chapak', '#ec407a', S => { for (let i = 0; i < 3; i++) S.noise(0.01 + i * 0.011, 0.02, 'bandpass', 1300, 1300, 0.7, 1.5, 0.001); S.noise(0.045, 0.25, 'bandpass', 1200, 1000, 0.5, 1, 0.002); }], ['Shaqildoq', '#ec407a', S => S.hit('marakas', 'shiq', 0.01, 0.9)],
    ['Tamburin', '#43a047', S => S.hit('tamburin', 'chak', 0.01, 0.9)], ['Konga', '#43a047', S => S.hit('konga', 'baland', 0.01, 0.9)], ['Konga past', '#43a047', S => S.hit('konga', 'past', 0.01, 0.9)], ['Uchburchak', '#00acc1', S => S.hit('uchburchak', 'ding', 0.01, 0.7)],
    ['Kastanyet', '#00acc1', S => S.hit('kastanyet', 'chak', 0.01, 0.9)], ['Gong', '#8e24aa', S => S.hit('gong', 'gong', 0.01, 0.8)], ['Litavra', '#8e24aa', S => S.note('timpani', 43, 0.01, 1, 0.9)], ['Bum!', '#8e24aa', S => { S.tone('sine', 110, 30, 0.01, 1.2, 0.9); S.noise(0.01, 0.3, 'lowpass', 800, 100, 0.4); }]
  ]],
  ['DJ effektlar', [
    ['Karnay-signal', '#e53935', S => { [0, 0.25, 0.5].forEach((d, k) => [1, 1.5, 2.01].forEach(r => S.saw(58 + (k === 2 ? 5 : 0) + 12 * Math.log2(r), 0.01 + d, k === 2 ? 0.7 : 0.18, 0.08, 3000, 1, 0.01, 6))); }],
    ['Sirena', '#e53935', S => { const o = S.C.createOscillator(), l = S.C.createOscillator(), lg = S.C.createGain(), g = S.C.createGain(); o.type = 'square'; o.frequency.value = 700; l.frequency.value = 2.2; lg.gain.value = 260; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0.0001, 0); g.gain.linearRampToValueAtTime(0.12, 0.05); g.gain.setValueAtTime(0.12, 1.8); g.gain.linearRampToValueAtTime(0.0001, 2); o.connect(g).connect(S.dest); o.start(0); l.start(0); o.stop(2); l.stop(2); }],
    ['Lazer', '#fdd835', S => tone(S, 'square', 2400, 120, 0.35, 0.15)], ['Pyu-pyu', '#fdd835', S => { tone(S, 'sine', 1600, 200, 0.18, 0.4); S.tone('sine', 1600, 200, 0.22, 0.18, 0.4); }],
    ['Orqaga oʻrash', '#fb8c00', S => S.noise(0.01, 0.9, 'bandpass', 4000, 300, 0.4, 3, 0.01)], ['Koʻtarilish', '#fb8c00', S => S.noise(0.01, 2, 'bandpass', 200, 8000, 0.35, 2, 1.6)], ['Tushish', '#fb8c00', S => S.noise(0.01, 1.5, 'lowpass', 9000, 120, 0.4, 1, 0.01)], ['Zarba', '#ec407a', S => { S.hit('baraban', 'crash', 0.01, 0.8); S.tone('sine', 90, 35, 0.01, 1.2, 0.9); }],
    ['Skretch', '#ec407a', S => { [0, 0.12, 0.2].forEach((d, i) => S.noise(0.01 + d, 0.1, 'bandpass', i % 2 ? 1800 : 600, i % 2 ? 500 : 2200, 0.6, 4, 0.005)); }], ['Qoʻngʻiroq', '#43a047', S => S.note('glokenshpil', 84, 0.01, 1, 0.8)], ['Arfa', '#43a047', S => [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => S.note('arfa', m, 0.01 + i * 0.05, 0.6, 0.5))], ['Akkord', '#00acc1', S => [57, 60, 64].forEach(m => S.note('fortepiano', m, 0.01, 1, 0.5))],
    ['Bas tushishi', '#00acc1', S => S.tone('sine', 160, 35, 0.01, 1.4, 0.9, 0.005)], ['Kosmos', '#8e24aa', S => [0, 7, 12, 19].forEach((d, i) => S.pad(60 + d, 0.01 + i * 0.12, 1.5, 0.05))], ['Tomchi', '#8e24aa', S => tone(S, 'sine', 400, 1600, 0.08, 0.5)], ['Shivir', '#8e24aa', S => S.noise(0.01, 1.2, 'highpass', 6000, 3000, 0.2, 1, 0.4)]
  ]],
  ['Milliy', [
    ['Doira — bum', '#e53935', S => S.hit('doira', 'bum', 0.01, 1)], ['Doira — tak', '#e53935', S => S.hit('doira', 'tak', 0.01, 1)], ['Doira — shiq', '#e53935', S => S.hit('doira', 'shiq', 0.01, 1)], ['Nogʻora — dum', '#fb8c00', S => S.hit('nogora', 'dum', 0.01, 1)],
    ['Nogʻora — tak', '#fb8c00', S => S.hit('nogora', 'tak', 0.01, 1)], ['Qayroq', '#fb8c00', S => S.hit('qayroq', 'tak', 0.01, 1)], ['Changʻovuz', '#fdd835', S => S.hit('changovuz', 'ding', 0.01, 1)], ['Karnay', '#fdd835', S => S.note('karnay', 53, 0.01, 1.4, 0.9)],
    ['Surnay', '#43a047', S => S.note('surnay', 67, 0.01, 1, 0.8)], ['Nay', '#43a047', S => S.note('nay', 74, 0.01, 1, 0.8)], ['Dutor — Re', '#43a047', S => S.note('dutor', 50, 0.01, 1, 0.9)], ['Dutor — La', '#43a047', S => S.note('dutor', 57, 0.01, 1, 0.9)],
    ['Tanbur', '#00acc1', S => S.note('tanbur', 62, 0.01, 1, 0.9)], ['Gʻijjak', '#00acc1', S => S.note('gijjak', 69, 0.01, 1, 0.8)], ['Chang', '#8e24aa', S => [62, 65, 69].forEach((m, i) => S.note('chang', m, 0.01 + i * 0.06, 0.8, 0.7))], ['Rubob', '#8e24aa', S => S.note('rubob', 64, 0.01, 0.8, 0.8)]
  ]]
];
const SAMPLER_NEED = ['konga', 'uchburchak', 'kastanyet', 'gong', 'timpani', 'glokenshpil', 'arfa', 'qayroq', 'changovuz', 'karnay', 'surnay', 'nay', 'tanbur', 'gijjak', 'chang', 'rubob'];
/** Sempler bankini yasash: 16 ta AudioBuffer-ma'lumoti (Float32Array) */
export function renderBank(b) {
  const key = 'bank:' + b;
  if (CACHE.has(key)) return CACHE.get(key);
  const p = (async () => {
    await loadKit(import.meta.env?.BASE_URL || '/');
    await Promise.all(SAMPLER_NEED.map(id => loadInstrument(id).catch(() => false)));
    return Promise.all(SAMPLER_BANKS[b][1].map(async ([, , fn]) => {
      const C = new OfflineAudioContext(1, Math.round(2.2 * SR), SR), g = C.createGain(); g.gain.value = 0.9; g.connect(C.destination);
      fn(maker(C, g));
      const d = (await C.startRendering()).getChannelData(0);
      let e = d.length; while (e > 1 && Math.abs(d[e - 1]) < 1e-4) e--; // oxiridagi jimlik kesiladi
      return d.slice(0, Math.max(e, 2205));
    }));
  })();
  p.catch(() => CACHE.delete(key));
  CACHE.set(key, p);
  return p;
}

/* ---------------- drum-mashina (TR-808 uslubi): analog sintez — haqiqiy 808 ham ovozni shunday yasaydi ---------------- */
export const DM_INST = [['BD', 'Katta baraban'], ['SD', 'Kichik baraban'], ['LT', 'Past tom'], ['HT', 'Baland tom'], ['RS', 'Rimshot'], ['CP', 'Chapak'], ['CB', 'Qoʻngʻiroqcha'], ['CH', 'Yopiq xet'], ['OH', 'Ochiq xet'], ['CY', 'Tarelka']];
const MET = [205.3, 304.4, 369.6, 522.7, 540, 800]; // 808 xet/tarelka: 6 ta kvadrat generator
function metal(S, t, dur, hp, p) {
  const C = S.C, bp = C.createBiquadFilter(), hpf = C.createBiquadFilter(), g = C.createGain();
  bp.type = 'bandpass'; bp.frequency.value = 10000; bp.Q.value = 0.8; hpf.type = 'highpass'; hpf.frequency.value = hp;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  bp.connect(hpf).connect(g).connect(S.dest);
  MET.forEach(f => { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(bp); o.start(t); o.stop(t + dur + 0.02); });
}
export const DM_SYNTH = {
  BD: (S, t, tune = 0, decay = 0.6) => { const f = 56 * 2 ** (tune / 12); const o = S.C.createOscillator(), g = S.C.createGain(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2 + decay * 1.2); o.connect(g).connect(S.dest); o.start(t); o.stop(t + 1.6); S.tone('triangle', 900, 200, t, 0.012, 0.25); },
  SD: (S, t, tune = 0) => { [180, 330].forEach((f, i) => S.tone('sine', f * 2 ** (tune / 12), f * 0.94, t, 0.12 + i * 0.03, 0.4 - i * 0.12)); S.noise(t, 0.22, 'highpass', 1800, 1800, 0.5, 0.7, 0.001); },
  LT: (S, t, tune = 0) => S.tone('sine', 120 * 2 ** (tune / 12), 85, t, 0.45, 0.8),
  HT: (S, t, tune = 0) => S.tone('sine', 220 * 2 ** (tune / 12), 165, t, 0.3, 0.75),
  RS: (S, t) => { S.tone('triangle', 1700, 1650, t, 0.025, 0.4); S.tone('sine', 480, 470, t, 0.03, 0.35); },
  CP: (S, t) => { for (let i = 0; i < 3; i++) S.noise(t + i * 0.01, 0.012, 'bandpass', 1100, 1100, 0.75, 1.4, 0.0005); S.noise(t + 0.03, 0.3, 'bandpass', 1100, 900, 0.55, 1.2, 0.001); },
  CB: (S, t) => { const C = S.C, bp = C.createBiquadFilter(), g = C.createGain(); bp.type = 'bandpass'; bp.frequency.value = 2640; bp.Q.value = 1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.001); g.gain.exponentialRampToValueAtTime(0.06, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); bp.connect(g).connect(S.dest); [540, 800].forEach(f => { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(bp); o.start(t); o.stop(t + 0.42); }); },
  CH: (S, t) => metal(S, t, 0.06, 7000, 0.35),
  OH: (S, t, tune = 0, decay = 0.5) => metal(S, t, 0.2 + decay * 0.6, 7000, 0.3),
  CY: (S, t) => { metal(S, t, 1.6, 4000, 0.22); S.noise(t, 1.2, 'highpass', 6000, 6000, 0.12, 0.7, 0.002); }
};
/** 808 ovozini bitta bufferga yasash (tune — yarim tonlar, decay 0..1) */
export async function render808(k, tune = 0, decay = 0.5) {
  const key = `808:${k}:${tune}:${decay}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const p = (async () => {
    const C = new OfflineAudioContext(1, Math.round(2 * SR), SR), g = C.createGain(); g.gain.value = 0.9; g.connect(C.destination);
    DM_SYNTH[k](maker(C, g), 0.005, tune, decay);
    const d = (await C.startRendering()).getChannelData(0);
    let e = d.length; while (e > 1 && Math.abs(d[e - 1]) < 1e-4) e--;
    return d.slice(0, Math.max(e, 1000));
  })();
  CACHE.set(key, p);
  return p;
}
