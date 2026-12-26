// Web Audio sintezi: cholgʻular, shovqinlar, ritm. Hech qanday audio fayl kerak emas.
import { RTOK, toks } from './content.js';

let AC=null,M=null,NB=null,F=null,DL=null,DG=null,AN=null;const PC={};
const ac=()=>{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC};
// tahlil nuqtasi: butun ilova ovozi (cholgʻular, DJ) bitta AnalyserNode ga ham boradi — sahnadagi qahramonlar shunga qarab raqsga tushadi
const analyser=()=>AN;
const tapTo=n=>{const c=n.context;if(!AN){AN=c.createAnalyser();AN.fftSize=1024;AN.smoothingTimeConstant=.5}if(AN.context===c)n.connect(AN)};
// umumiy chiqish: master → filtr → karnay; master → aks-sado (DJ pulti uchun)
const fxChain=c=>{if(F)return;F=c.createBiquadFilter();F.type='lowpass';F.frequency.value=20000;F.Q.value=.8;F.connect(c.destination);tapTo(F);DL=c.createDelay(1);DL.delayTime.value=.375;DG=c.createGain();DG.gain.value=0;DL.connect(DG);DG.connect(DL);DG.connect(F)};
const out=()=>{const c=ac();if(!M){fxChain(c);M=c.createGain();M.gain.value=.7;M.connect(F);M.connect(DL)}return M};
/** DJ effektlari: cut — filtr chastotasi (Gs), echo — aks-sado kuchi 0..0.6, delay — soniya */
function fx({cut=20000,echo=0,delay=.375}={}){const c=ac();fxChain(c);const t=c.currentTime;F.frequency.setTargetAtTime(Math.max(120,Math.min(20000,cut)),t,.05);DG.gain.setTargetAtTime(Math.max(0,Math.min(.6,echo)),t,.05);DL.delayTime.setTargetAtTime(delay,t,.05)}
const stopAll=()=>{if(M){try{M.disconnect()}catch(e){}M=null}};
const mf=m=>440*2**((m-69)/12);
const nbuf=()=>{const c=ac();if(!NB){NB=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return NB};
function gn(t,a,d,p){const g=ac().createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(out());return g}
function noise(t,dur,type,f,q,a,d,p){const c=ac(),s=c.createBufferSource(),fl=c.createBiquadFilter();s.buffer=nbuf();fl.type=type;fl.frequency.value=f;fl.Q.value=q;s.connect(fl).connect(gn(t,a,d,p));s.start(t,Math.random());s.stop(t+dur)}
function osc(t,type,f,a,d,p,f2){const o=ac().createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);o.connect(gn(t,a,d,p));o.start(t);o.stop(t+a+d+.05)}
function pluck(m,t,br=.5,p=.5){const c=ac(),k=m+'_'+br;let b=PC[k];if(!b){const sr=c.sampleRate,len=sr*1.8|0,N=Math.round(sr/mf(m)+.5),r=new Float32Array(N);b=c.createBuffer(1,len,sr);const d=b.getChannelData(0);let pr=0;for(let i=0;i<N;i++){pr=br*(Math.random()*2-1)+(1-br)*pr;r[i]=pr}let j=0;for(let i=0;i<len;i++){const n=(j+1)%N;d[i]=r[j];r[j]=.996*.5*(r[j]+r[n]);j=n}PC[k]=b}const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=p;s.connect(g).connect(out());s.start(t)}
const bum=(t,p=.9)=>{osc(t,'sine',150,.005,.4,p,50);noise(t,.1,'lowpass',400,1,.002,.08,p*.4)};
const tak=(t,p=.5)=>{noise(t,.12,'bandpass',2600,1.2,.001,.07,p);noise(t,.35,'highpass',7000,.7,.002,.28,p*.35)};
const clap=(t,L)=>{for(let i=0;i<3;i++)noise(t+i*.012,.1,'bandpass',1400,1.5,.001,.03,.6);noise(t+.036,L?.9:.3,'bandpass',1200,1,.002,L?.7:.15,.5)};
const stomp=(t,L)=>{osc(t,'sine',110,.004,L?.7:.3,1,38);noise(t,.3,'lowpass',250,1,.002,L?.45:.15,.7)};
function flute(m,t,dur,p=.28){const c=ac(),f=mf(m),g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+.08);g.gain.setValueAtTime(p,t+Math.max(.1,dur-.1));g.gain.exponentialRampToValueAtTime(.0001,t+dur+.1);g.connect(out());const o=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),o2=c.createOscillator(),g2=c.createGain();o.frequency.value=f;l.frequency.value=5.2;lg.gain.value=f*.012;l.connect(lg).connect(o.frequency);o.connect(g);o2.type='triangle';o2.frequency.value=f*2;g2.gain.value=.08;o2.connect(g2).connect(g);[o,l,o2].forEach(x=>{x.start(t);x.stop(t+dur+.15)});noise(t,dur,'bandpass',f*2,3,.05,dur,.04)}
function brass(m,t,dur,p=.22){const c=ac(),f=mf(m),g=c.createGain(),fl=c.createBiquadFilter();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+.12);g.gain.setValueAtTime(p,t+Math.max(.13,dur-.1));g.gain.exponentialRampToValueAtTime(.0001,t+dur+.15);fl.type='lowpass';fl.frequency.setValueAtTime(300,t);fl.frequency.linearRampToValueAtTime(2200,t+.2);fl.connect(g).connect(out());[1,1.006].forEach(k=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f*k;o.connect(fl);o.start(t);o.stop(t+dur+.2)})}
function lead(m,t,dur,p=.1,type='square'){const c=ac(),fl=c.createBiquadFilter(),o=c.createOscillator();fl.type='lowpass';fl.frequency.value=2400;fl.connect(gn(t,.01,dur,p));o.type=type;o.frequency.value=mf(m);o.connect(fl);o.start(t);o.stop(t+dur+.05)}
const kick=t=>osc(t,'sine',160,.003,.35,.9,42),hat=t=>noise(t,.06,'highpass',8000,.7,.001,.04,.25);
// qoʻngʻiroqcha: yozib olingan ovoz yuklangan boʻlsa (instsound.js setBells orqali) oʻsha, boʻlmasa sintez
let BELLS=null;const setBells=f=>{BELLS=f};
const bell=(m,t,p=.3)=>{if(BELLS&&BELLS(m,t,p))return;[1,2.76,5.4,8.9].forEach((k,i)=>osc(t,'sine',mf(m)*k,.003,1.8/(i+1),p/(i+1)))};
function hee(t,d,f1,f2){const c=ac(),o=c.createOscillator(),fl=c.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(f1,t);o.frequency.linearRampToValueAtTime(f2,t+d);fl.type='bandpass';fl.frequency.value=1100;fl.Q.value=2;o.connect(fl).connect(gn(t,.03,d,.5));o.start(t);o.stop(t+d+.05)}
function seq(notes,bpm,t,fn){const b=60/bpm;let x=t;notes.forEach(([m,l])=>{if(m!=null)fn(m,x,l*b);x+=l*b});return x-t}
function usul(t,bars,bpm,p=1){const b=60/bpm;for(let k=0;k<bars;k++)[[0,1],[1,0],[1.5,0],[2,1],[2.5,1],[3,0]].forEach(([o,B])=>(B?bum:tak)(t+(k*4+o)*b,B?.8*p:.45*p));return bars*4*b}
const PLAY={
 dutor:t=>{[50,57,62].forEach((m,i)=>pluck(m,t+i*.03,.45,.45));return .6+seq([[62,.5],[64,.5],[66,.5],[69,1],[66,1]],120,t+.6,(m,x)=>pluck(m,x,.45,.5))},
 rubob:t=>{for(let i=0;i<10;i++)pluck(i<6?69:71,t+i*.08,.9,.35);return 1.6},
 doira:t=>usul(t,2,120),
 nay:t=>seq([[74,.5],[76,.5],[78,1],[76,.5],[74,1.5]],100,t,(m,x,d)=>flute(m,x,d*.95)),
 karnay:t=>{brass(46,t,1.2,.3);brass(46,t+1.4,1.6,.3);return 3.2},
 qongiroq:t=>{[84,88,91].forEach((m,i)=>bell(m,t+i*.35));return 2.4},
 eshak:t=>{for(let r=0;r<2;r++){hee(t+r*.9,.35,900,1000);hee(t+r*.9+.38,.45,330,260)}return 1.9},
 ari:t=>{const c=ac(),o=c.createOscillator(),fl=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(220,t);for(let i=1;i<8;i++)o.frequency.linearRampToValueAtTime(205+Math.random()*30,t+i*.2);fl.type='bandpass';fl.frequency.value=800;fl.Q.value=1.5;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.4,t+.2);g.gain.setValueAtTime(.4,t+1.4);g.gain.exponentialRampToValueAtTime(.0001,t+1.7);l.frequency.value=28;lg.gain.value=.15;l.connect(lg).connect(g.gain);o.connect(fl).connect(g).connect(out());o.start(t);l.start(t);o.stop(t+1.8);l.stop(t+1.8);return 1.8},
 mashina:t=>{const c=ac(),fl=c.createBiquadFilter(),o=c.createOscillator();fl.type='lowpass';fl.frequency.value=300;fl.connect(gn(t,.3,1.6,.35));o.type='sawtooth';o.frequency.setValueAtTime(45,t);o.frequency.linearRampToValueAtTime(90,t+1.5);o.connect(fl);o.start(t);o.stop(t+2);[.5,1.05].forEach(d=>{lead(66,t+d,.35,.09);lead(70,t+d,.35,.09)});return 2},
 ketmon:t=>{for(let i=0;i<3;i++){osc(t+i*.45,'triangle',180,.002,.12,.6,90);noise(t+i*.45,.15,'lowpass',900,1,.001,.1,.6)}return 1.4},
 yomgir:t=>{noise(t,2,'lowpass',1500,.5,.3,1.6,.25);for(let i=0;i<25;i++)osc(t+Math.random()*1.8,'sine',1500+Math.random()*2000,.001,.03,.08);return 2},
 alla:t=>{for(let i=0;i<6;i++)pluck(50,t+i*1.82,.3,.25);return seq([[69,1],[69,1],[67,1],[65,1],[64,2],[65,1],[67,1],[64,1],[62,3]],66,t,(m,x,d)=>flute(m,x,d*.95,.26))},
 raqs:t=>{usul(t,3,150);return seq([[62,.5],[66,.5],[69,.5],[66,.5],[67,.5],[69,.5],[71,1],[69,.5],[67,.5],[66,.5],[64,.5],[62,2],[66,.5],[69,.5],[71,.5],[74,.5]],150,t,(m,x)=>pluck(m,x,.6,.5))},
 tantana:t=>{for(let i=0;i<10;i++){bum(t+i*.714,.9);tak(t+i*.714+.357,.4)}return seq([[46,1.5],[46,.5],[53,1],[58,2],[53,1],[58,2.5]],84,t,(m,x,d)=>{brass(m,x,d*.9,.22);brass(m-12,x,d*.9,.12)})},
 xalq:t=>{usul(t,3,120,.8);return seq([[62,1],[63,.5],[62,.5],[60,1],[62,1],[65,1],[63,.5],[62,.5],[60,.5],[58,.5],[62,2],[58,1],[60,1]],120,t,(m,x)=>pluck(m,x,.5,.5))},
 zamonaviy:t=>{const b=60/118;for(let i=0;i<12;i++){kick(t+i*b);hat(t+i*b+b/2);hat(t+i*b)}[38,38,41,43].forEach((m,i)=>{for(let k=0;k<6;k++)lead(m,t+(i*3+k*.5)*b,b*.4,.12,'sawtooth')});const ar=[62,66,69,74,69,66];for(let i=0;i<24;i++)lead(ar[i%6]+(i>11?5:0),t+i*b/2,b*.4,.07);return 12*b}
};
let playing=null;
function play(k,btn){stopAll();if(!PLAY[k])return 0;let d=0;try{d=PLAY[k](ac().currentTime+.05)}catch(e){return 0}
 document.querySelectorAll('.play.on').forEach(b=>b.classList.remove('on'));if(btn){btn.classList.add('on');clearTimeout(playing);playing=setTimeout(()=>btn.classList.remove('on'),d*1000+200)}return d}
function playPattern(p){stopAll();const c=ac();let t=c.currentTime+.1;toks(p).forEach(k=>{const[w,L]=RTOK[k];(w==='clap'?clap:stomp)(t,L);t+=L?1:.5});return t-c.currentTime}

export { ac, out, analyser, tapTo, fx, stopAll, mf, gn, noise, osc, pluck, bum, tak, clap, stomp, flute, brass, lead, kick, hat, bell, setBells, seq, usul, PLAY, play, playPattern };
