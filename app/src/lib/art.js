// SVG rasmlar: cholgʻu belgilari, qahramonlar, yulduzlar, mozaika.
import { HER, RTOK } from './content.js';
import { heroKey } from './guidehero.js';
import { LOGO, FRIZ as IKAT } from './milliy.js';
import { guideSvg, isGuideArt } from './guideart.js';

const IC={
 dutor:'<g transform="rotate(28 50 50)"><rect x="47" y="4" width="6" height="58" rx="3" fill="#8a4b20"/><circle cx="44" cy="10" r="3" fill="#5a3410"/><circle cx="56" cy="14" r="3" fill="#5a3410"/><ellipse cx="50" cy="74" rx="18" ry="22" fill="#c97b3a"/><ellipse cx="50" cy="76" rx="11" ry="14" fill="#e7a35d"/><path d="M49 8V92M51 8V92" stroke="#fff6" stroke-width=".8"/></g>',
 rubob:'<g transform="rotate(28 50 50)"><rect x="47" y="6" width="6" height="56" rx="3" fill="#7a3a12"/><path d="M47 30l-8-6m22 6l8-6" stroke="#7a3a12" stroke-width="3"/><circle cx="50" cy="76" r="18" fill="#a0522d"/><circle cx="50" cy="78" r="11" fill="#f3e3c3"/></g>',
 doira:'<circle cx="50" cy="50" r="40" fill="#f0d19a" stroke="#8a4b20" stroke-width="7"/><circle cx="50" cy="50" r="26" fill="none" stroke="#d7263d" stroke-width="3" stroke-dasharray="4 5"/>'+[0,1,2,3,4,5,6,7].map(i=>`<circle cx="${50+40*Math.cos(i*.785)}" cy="${50+40*Math.sin(i*.785)}" r="4.5" fill="#f2b21c" stroke="#8a4b20"/>`).join(''),
 nay:'<rect x="6" y="43" width="88" height="14" rx="7" fill="#c98b4a"/><rect x="6" y="43" width="10" height="14" rx="5" fill="#8a4b20"/>'+[38,50,62,74].map(x=>`<circle cx="${x}" cy="50" r="3" fill="#5a3410"/>`).join(''),
 karnay:'<path d="M4 46h62v8H4z" fill="#d79a22"/><path d="M64 46L96 28v44L64 54z" fill="#f2b21c"/><ellipse cx="96" cy="50" rx="3" ry="22" fill="#b9850c"/><rect x="20" y="44" width="4" height="12" fill="#b9850c"/><rect x="44" y="44" width="4" height="12" fill="#b9850c"/>',
 qongiroq:'<path d="M48 14h4v8h-4z" fill="#8a4b20"/><path d="M26 72Q26 26 50 22Q74 26 74 72Z" fill="#f2b21c"/><rect x="20" y="70" width="60" height="8" rx="4" fill="#d79a22"/><circle cx="50" cy="84" r="6" fill="#8a4b20"/><path d="M38 40q4-8 10-10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>',
 eshak:'<path d="M34 30L28 4l14 22zM62 30l10-26-4 28z" fill="#8d8d99"/><ellipse cx="50" cy="52" rx="22" ry="26" fill="#a5a5b2"/><ellipse cx="50" cy="74" rx="16" ry="12" fill="#d9d4cc"/><circle cx="41" cy="46" r="4" fill="#222"/><circle cx="59" cy="46" r="4" fill="#222"/><circle cx="44" cy="76" r="2.5" fill="#555"/><circle cx="56" cy="76" r="2.5" fill="#555"/>',
 ari:'<ellipse cx="38" cy="30" rx="14" ry="20" fill="#e8f6ff" stroke="#9cc" transform="rotate(-25 38 30)"/><ellipse cx="62" cy="30" rx="14" ry="20" fill="#e8f6ff" stroke="#9cc" transform="rotate(25 62 30)"/><ellipse cx="50" cy="62" rx="30" ry="22" fill="#f6c518"/><path d="M38 42v40M52 40v44M66 44v36" stroke="#222" stroke-width="7"/><circle cx="25" cy="58" r="4" fill="#222"/>',
 mashina:'<path d="M10 62l8-20h44l14 16h14v14H10z" fill="#d7263d"/><path d="M24 46h16v12H20zM44 46h14l9 12H44z" fill="#bfe8ff"/><circle cx="28" cy="74" r="9" fill="#222"/><circle cx="72" cy="74" r="9" fill="#222"/><circle cx="28" cy="74" r="3" fill="#ccc"/><circle cx="72" cy="74" r="3" fill="#ccc"/>',
 ketmon:'<path d="M20 88L74 14" stroke="#8a4b20" stroke-width="7" stroke-linecap="round"/><path d="M64 8l26 10-6 16-30-8z" fill="#7d8790"/>',
 yomgir:'<g fill="#9fb4c8"><circle cx="34" cy="40" r="16"/><circle cx="56" cy="32" r="20"/><circle cx="72" cy="44" r="13"/><rect x="22" y="40" width="60" height="16" rx="8"/></g><g stroke="#2f5fb3" stroke-width="4" stroke-linecap="round"><path d="M34 66l-4 10M52 66l-4 12M70 66l-4 10M43 84l-3 7M61 84l-3 7"/></g>',
 nota:'<g fill="#d7263d"><ellipse cx="32" cy="72" rx="13" ry="10"/><ellipse cx="70" cy="64" rx="13" ry="10"/><rect x="41" y="20" width="5" height="54"/><rect x="79" y="14" width="5" height="52"/><path d="M41 20l43-8v12l-43 8z"/></g>',
 tarvuz:'<path d="M8 40a42 42 0 0 0 84 0z" fill="#2f8f3a"/><path d="M14 40a36 36 0 0 0 72 0z" fill="#e8f0c8"/><path d="M18 40a32 32 0 0 0 64 0z" fill="#e6394a"/>'+[[34,50],[50,58],[66,50],[42,64],[58,64]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="2.5" ry="4" fill="#222"/>`).join(''),
 sandiq:'<rect x="14" y="40" width="72" height="44" rx="6" fill="#a0522d"/><path d="M14 46q0-26 36-26t36 26z" fill="#c97b3a"/><rect x="14" y="44" width="72" height="6" fill="#f2b21c"/><rect x="44" y="50" width="12" height="16" rx="3" fill="#f2b21c"/>'
};
// Bola rasmlari (avatar): 25 bolalik guruhda ham har biriga alohida rasm yetishi uchun
const RAY=(n,r0,r1)=>[...Array(n)].map((_,i)=>{const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a);return `M${(50+r0*c).toFixed(1)} ${(50+r0*s).toFixed(1)}L${(50+r1*c).toFixed(1)} ${(50+r1*s).toFixed(1)}`}).join('');
Object.assign(IC,{
 olma:'<path d="M50 30c-10-8-34-6-34 22 0 22 16 40 26 40 4 0 6-2 8-2s4 2 8 2c10 0 26-18 26-40 0-28-24-30-34-22z" fill="#e6394a"/><path d="M50 30q0-14 6-20" stroke="#5a3410" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M54 20q14-12 26-4q-12 12-26 4z" fill="#3a9d4a"/><ellipse cx="32" cy="50" rx="5" ry="9" fill="#fff" opacity=".45"/>',
 quyosh:`<path d="${RAY(12,30,46)}" stroke="#f2b21c" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="24" fill="#f6c518"/><circle cx="42" cy="46" r="3" fill="#7a3a12"/><circle cx="58" cy="46" r="3" fill="#7a3a12"/><path d="M40 56q10 9 20 0" stroke="#7a3a12" stroke-width="3" fill="none" stroke-linecap="round"/>`,
 oy:'<path d="M62 12A38 38 0 1 0 62 88A44 44 0 0 1 62 12z" fill="#f6c518"/><path d="M80 22l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#f2b21c"/><circle cx="84" cy="62" r="3" fill="#f2b21c"/>',
 yulduz:'<path transform="translate(2 2) scale(4)" d="M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z" fill="#ffb703" stroke="#d97706" stroke-width=".9" stroke-linejoin="round"/><circle cx="43" cy="52" r="3" fill="#7a3a12"/><circle cx="57" cy="52" r="3" fill="#7a3a12"/><path d="M44 60q6 5 12 0" stroke="#7a3a12" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
 gul:'<path d="M50 54V96" stroke="#3a9d4a" stroke-width="5"/><path d="M50 82q-20-4-24-18q18 0 24 18z" fill="#3a9d4a"/>'+[0,1,2,3,4,5].map(i=>`<ellipse cx="50" cy="22" rx="11" ry="16" fill="#e94f8a" transform="rotate(${i*60} 50 38)"/>`).join('')+'<circle cx="50" cy="38" r="10" fill="#f2b21c"/>',
 baliq:'<path d="M70 50L95 28v44z" fill="#f28c28"/><ellipse cx="44" cy="50" rx="36" ry="24" fill="#f6a23a"/><path d="M52 30q10 20 0 40" stroke="#d9771a" stroke-width="3" fill="none"/><path d="M38 26l10-12 8 14z" fill="#f28c28"/><circle cx="24" cy="44" r="6" fill="#fff"/><circle cx="23" cy="44" r="3" fill="#222"/><path d="M10 56q6 3 10 0" stroke="#7a3a12" stroke-width="2" fill="none"/>',
 mushuk:'<path d="M20 46L24 10l26 22zM80 46L76 10 50 32z" fill="#f28c28"/><path d="M27 38l0-18 12 12zM73 38l0-18-12 12z" fill="#f9c3a0"/><ellipse cx="50" cy="58" rx="34" ry="30" fill="#f6a23a"/><ellipse cx="38" cy="52" rx="5" ry="7" fill="#3a9d4a"/><ellipse cx="62" cy="52" rx="5" ry="7" fill="#3a9d4a"/><ellipse cx="38" cy="53" rx="2" ry="5" fill="#222"/><ellipse cx="62" cy="53" rx="2" ry="5" fill="#222"/><path d="M45 64h10l-5 6z" fill="#e94f8a"/><path d="M42 74q8 6 16 0M14 62l20 2M14 72l20-4M86 62l-20 2M86 72l-20-4" stroke="#7a3a12" stroke-width="2" fill="none" stroke-linecap="round"/>',
 qush:'<path d="M20 56L4 44l6 22z" fill="#1d6fb8"/><ellipse cx="44" cy="58" rx="30" ry="22" fill="#2f8fd8"/><circle cx="70" cy="38" r="15" fill="#2f8fd8"/><path d="M82 34l14 5-14 5z" fill="#f28c28"/><circle cx="73" cy="35" r="3.5" fill="#222"/><path d="M26 54q18-14 34 4q-18 10-34-4z" fill="#1d6fb8"/><ellipse cx="50" cy="66" rx="16" ry="9" fill="#bfe8ff"/><path d="M40 80v12M52 80v12" stroke="#f28c28" stroke-width="3" stroke-linecap="round"/>',
 kapalak:'<ellipse cx="30" cy="34" rx="22" ry="18" fill="#8e5cd6" transform="rotate(-20 30 34)"/><ellipse cx="70" cy="34" rx="22" ry="18" fill="#8e5cd6" transform="rotate(20 70 34)"/><ellipse cx="34" cy="68" rx="15" ry="13" fill="#e94f8a"/><ellipse cx="66" cy="68" rx="15" ry="13" fill="#e94f8a"/><circle cx="28" cy="32" r="6" fill="#f2b21c"/><circle cx="72" cy="32" r="6" fill="#f2b21c"/><rect x="46" y="22" width="8" height="62" rx="4" fill="#3b2a1a"/><path d="M48 24q-6-12-14-14M52 24q6-12 14-14" stroke="#3b2a1a" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
 anor:'<path d="M40 24l2-14 8 8 8-8 2 14z" fill="#8f1d2c"/><circle cx="50" cy="58" r="36" fill="#c1272d"/><circle cx="50" cy="58" r="36" fill="none" stroke="#8f1d2c" stroke-width="3"/><ellipse cx="34" cy="46" rx="6" ry="11" fill="#fff" opacity=".35"/><g fill="#ffb3c1">'+[[56,62],[64,54],[64,70],[72,62]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5"/>`).join('')+'</g>',
 uzum:'<path d="M50 6v14" stroke="#5a3410" stroke-width="4" stroke-linecap="round"/><path d="M52 14q18-12 34-2q-16 16-34 2z" fill="#3a9d4a"/><g fill="#6a3fa0" stroke="#4a2777" stroke-width="2">'+[[34,28],[50,28],[66,28],[42,42],[58,42],[26,42],[74,42],[34,56],[50,56],[66,56],[42,70],[58,70],[50,84]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9"/>`).join('')+'</g>',
 choynak:'<path d="M74 52q16-6 20-22" stroke="#2f5fb3" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M24 48q-18 4-14 18t18 8" stroke="#2f5fb3" stroke-width="7" fill="none"/><ellipse cx="50" cy="60" rx="30" ry="26" fill="#2f5fb3"/><rect x="26" y="82" width="48" height="8" rx="4" fill="#1d3d78"/><ellipse cx="50" cy="36" rx="18" ry="6" fill="#1d3d78"/><circle cx="50" cy="28" r="5" fill="#f2b21c"/><g fill="#fff">'+[[40,56],[60,56],[50,70],[32,68],[68,68]].map(([x,y])=>`<path d="M${x} ${y-6}q4 6 0 12q-4-6 0-12zM${x-6} ${y}q6-4 12 0q-6 4-12 0z"/>`).join('')+'</g>',
 kema:'<path d="M50 10v58" stroke="#5a3410" stroke-width="4"/><path d="M54 14q28 20 26 50H54z" fill="#fff" stroke="#d7263d" stroke-width="3"/><path d="M46 22q-22 20-20 42h20z" fill="#f2b21c"/><path d="M12 68h76l-12 18H24z" fill="#a0522d"/><path d="M4 92q8-6 16 0t16 0 16 0 16 0 16 0 16 0" stroke="#2f8fd8" stroke-width="4" fill="none" stroke-linecap="round"/>',
 daraxt:'<rect x="44" y="58" width="12" height="34" rx="3" fill="#8a4b20"/><g fill="#3a9d4a"><circle cx="50" cy="32" r="22"/><circle cx="30" cy="50" r="18"/><circle cx="70" cy="50" r="18"/><circle cx="50" cy="56" r="16"/></g><g fill="#e6394a"><circle cx="40" cy="30" r="4"/><circle cx="62" cy="38" r="4"/><circle cx="30" cy="54" r="4"/><circle cx="68" cy="58" r="4"/></g>'
});
const icon=(k,c='ic')=>`<svg class="${c}" viewBox="0 0 100 100" aria-hidden="true">${IC[k]||IC.nota}</svg>`;
const sndIcon=k=>['alla','raqs','tantana','xalq','zamonaviy'].includes(k)?'nota':k;
const STAR=on=>`<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z" fill="${on?'#f2b21c':'#0002'}" stroke="#fff" stroke-width="1.2"/></svg>`;
const CHK='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#3a9d4a" stroke-width="9"/><path d="M28 52l16 16 30-34" fill="none" stroke="#3a9d4a" stroke-width="11" stroke-linecap="round"/></svg>';
const CRS='<svg viewBox="0 0 100 100"><path d="M18 18l64 64M82 18L18 82" stroke="#d7263d" stroke-width="12" stroke-linecap="round"/></svg>';
const RIC={clap:'<path d="M38 82c-12-6-20-24-18-40l4-20c1-4 7-3 7 1v18l6-30c1-4 7-3 7 1l-2 28 8-26c1-4 7-3 6 1l-6 28 9-18c2-4 7-2 6 2l-10 30c-4 16-8 30-17 25z" fill="#f2b21c" stroke="#b9850c" stroke-width="2"/><path d="M70 20l8-8M76 30l10-4M64 14l2-10" stroke="#d7263d" stroke-width="4" stroke-linecap="round"/>',
 stomp:'<path d="M30 10h24v46l22 10c8 4 8 20-2 20H30z" fill="#2f5fb3"/><rect x="28" y="80" width="50" height="10" rx="4" fill="#1d3d78"/><path d="M14 92h12M84 92h8" stroke="#d7263d" stroke-width="4" stroke-linecap="round"/>'};
const ric=k=>`<svg viewBox="0 0 100 100" aria-hidden="true">${RIC[RTOK[k][0]]}</svg>`;
// Qahramon: qismlarga ajratilgan (jonlantirish uchun — src/lib/heroanim.js):
//   .h-all — butun gavda (nafas olish), .h-head — bosh (gapirganda bosh irgʻaydi), .h-eyes — koʻzlar (koʻz qisish),
//   .h-armr — oʻng qoʻl (imo-ishora), .h-m0…h-m3 — ogʻiz shakllari (yopiq, kichik, katta, «o»).
// Rasmli (realistik) qahramonlar: public/heroes/<qahramon>/ papkasidagi kadrlar, roʻyxati heroes.json da
// (scripts/heroes.mjs yaratadi). Rasmi bor qahramon SVG oʻrniga rasm bilan chiziladi, jonlantirish bir xil ishlaydi.
const HIMG={};let HBASE='/';
const HFRAMES=['blink','m1','m2','m3','joy'];
function setHeroImages(man,base='/'){HBASE=base;for(const k of Object.keys(HIMG))delete HIMG[k];
 for(const [k,v] of Object.entries(man||{}))if(HER[k]&&v&&/^(png|webp)$/.test(v.ext)&&v.w>0&&v.h>0)HIMG[k]={ext:v.ext,w:+v.w,h:+v.h,frames:(v.frames||[]).filter(f=>HFRAMES.includes(f)),v:String(v.v||'')};
 return Object.keys(HIMG)}
const heroSrc=(k,f)=>{const m=HIMG[k];return `${HBASE}heroes/${k}/${f}.${m.ext}${m.v?'?v='+encodeURIComponent(m.v):''}`};
const heroFrames=k=>HIMG[k]?['base',...HIMG[k].frames].map(f=>heroSrc(k,f)):[];
function heroImg(key,bd,g){const m=HIMG[key],cls={blink:'h-blink',m1:'h-m h-m1',m2:'h-m h-m2',m3:'h-m h-m3',joy:'h-joy'};
 return `<span class="hero-svg hero-img" data-hero="${key}"${g?' data-guide="1"':''} aria-hidden="true" style="--bd:-${bd}s;aspect-ratio:${m.w}/${m.h}"><span class="h-all"><img src="${heroSrc(key,'base')}" alt="" draggable="false">${['m1','m2','m3','blink','joy'].filter(f=>m.frames.includes(f)).map(f=>`<img class="${cls[f]}" src="${heroSrc(key,f)}" alt="" draggable="false">`).join('')}</span></span>`}
// k='guide' — bola tanlagan yoʻlboshchi (Barchinoy / Alpomish), tanlanmagan boʻlsa Aziza
function hero(k){const g=k==='guide';k=heroKey(k);const key=HER[k]?k:'aziza',h=HER[key],sk='#f6cfa8',my=h.beard?81:76,bd=((key.charCodeAt(0)*7+key.length*13)%40)/10;
 if(HIMG[key])return heroImg(key,bd,g);
 if(isGuideArt(key))return guideSvg(key,bd,g);
 let s=`<svg class="hero-svg" data-hero="${key}"${g?' data-guide="1"':''} viewBox="0 0 120 200" aria-hidden="true" style="--bd:-${bd}s">`;
 s+=`<ellipse cx="60" cy="194" rx="34" ry="5" fill="#0002"/><g class="h-all"><ellipse cx="48" cy="190" rx="10" ry="6" fill="#5a3410"/><ellipse cx="72" cy="190" rx="10" ry="6" fill="#5a3410"/>`;
 if(h.girl)s+=`<path d="M40 70q-8 40 -2 80M80 70q8 40 2 80" stroke="#2b1a12" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="38" cy="152" r="5" fill="${h.r2}"/><circle cx="82" cy="152" r="5" fill="${h.r2}"/>`;
 s+=`<path d="M30 188L42 96Q60 86 78 96L90 188Z" fill="${h.robe}"/>`;
 s+=h.girl?[110,128,146,164].map(y=>`<path d="M${36-(y-96)*.1} ${y}l8 -8 8 8 8 -8 8 8 8 -8 8 8 8 -8" stroke="${h.r2}" stroke-width="4" fill="none"/>`).join(''):`<rect x="38" y="124" width="44" height="9" fill="${h.r2}"/><path d="M60 92v96" stroke="#0003" stroke-width="2"/>`;
 s+=`<path d="M42 100q-16 24-12 48" stroke="${h.robe}" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="30" cy="150" r="6" fill="${sk}"/>`;
 s+=`<g class="h-armr"><path d="M78 100q16 24 12 48" stroke="${h.robe}" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="90" cy="150" r="6" fill="${sk}"/></g>`;
 s+=`<rect x="53" y="80" width="14" height="14" fill="${sk}"/><g class="h-head"><circle cx="60" cy="62" r="26" fill="${sk}"/>`;
 if(h.girl)s+=`<path d="M34 62q0-28 26-28t26 28q-6-14-26-14t-26 14z" fill="#2b1a12"/>`;
 if(h.beard)s+=`<path d="M38 66q2 32 22 34t22-34q-6 14-22 14t-22-14z" fill="${h.beard}"/>`;
 s+=`<g class="h-eyes"><ellipse cx="50" cy="62" rx="4" ry="5" fill="#2b1a12"/><ellipse cx="70" cy="62" rx="4" ry="5" fill="#2b1a12"/><circle cx="51.5" cy="60" r="1.5" fill="#fff"/><circle cx="71.5" cy="60" r="1.5" fill="#fff"/></g><circle cx="44" cy="72" r="5" fill="#f59a9a" opacity=".7"/><circle cx="76" cy="72" r="5" fill="#f59a9a" opacity=".7"/>`;
 s+=h.beard?`<path class="h-m h-m0" d="M52 80q8 5 16 0" stroke="#7a3a12" stroke-width="2.5" fill="none" stroke-linecap="round"/>`:`<path class="h-m h-m0" d="M52 74q8 8 16 0" stroke="#a33" stroke-width="3" fill="none" stroke-linecap="round"/>`;
 // gapirganda: kichik ochiq, katta ochiq (til bilan), «o» shakli
 s+=`<ellipse class="h-m h-m1" cx="60" cy="${my}" rx="5" ry="2.4" fill="#7a1f1f"/><g class="h-m h-m2"><ellipse cx="60" cy="${my}" rx="6.5" ry="5" fill="#7a1f1f"/><ellipse cx="60" cy="${my+2.6}" rx="3.6" ry="1.8" fill="#e57373"/></g><ellipse class="h-m h-m3" cx="60" cy="${my}" rx="3.6" ry="4.4" fill="#7a1f1f"/>`;
 if(h.mus)s+=`<path d="M48 77q12-6 24 0q-12-2-24 0z" fill="#2b1a12" stroke="#2b1a12" stroke-width="3"/>`;
 s+=h.salla?`<ellipse cx="60" cy="40" rx="30" ry="14" fill="#fff" stroke="#ddd"/><ellipse cx="60" cy="30" rx="22" ry="12" fill="#fff" stroke="#ddd"/><circle cx="60" cy="34" r="4" fill="#d7263d"/>`:`<path d="M37 46L40 28Q60 22 80 28L83 46Z" fill="${h.hat}"/><g fill="#fff">${[46,60,74].map(x=>`<path d="M${x} 40q-4-6 0-10q4 4 0 10z"/>`).join('')}</g>`;
 return s+'</g></g></svg>'}
function mosaic(list,doneFn,size=200){const n=Math.max(list.length,1),R=92,r=30,c=100,PAL=['#d7263d','#f2b21c','#0f8b8d','#3a9d4a','#2f5fb3','#e94f8a','#8a4b20'];let s=`<svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-label="Mozaika">`;
 list.forEach((st,i)=>{const a0=(-90+i*360/n)*Math.PI/180,a1=(-90+(i+1)*360/n)*Math.PI/180,lg=(a1-a0)>Math.PI?1:0,P=(rr,a)=>`${(c+rr*Math.cos(a)).toFixed(1)} ${(c+rr*Math.sin(a)).toFixed(1)}`,done=doneFn(st);
  const d=n===1?`M${c-R} ${c}a${R} ${R} 0 1 0 ${2*R} 0a${R} ${R} 0 1 0 ${-2*R} 0z`:`M${P(R,a0)}A${R} ${R} 0 ${lg} 1 ${P(R,a1)}L${P(r,a1)}A${r} ${r} 0 ${lg} 0 ${P(r,a0)}z`;
  const am=(a0+a1)/2,mx=c+61*Math.cos(am),my=c+61*Math.sin(am);
  s+=`<path d="${d}" fill="${done?PAL[i%PAL.length]:'var(--empty)'}" stroke="var(--bg)" stroke-width="4"/>`;
  s+=done?`<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${(am*180/Math.PI+90).toFixed(0)})"><path d="M0 -16q12 10 0 26q-12-16 0-26z" fill="#fff" opacity=".85"/><circle r="4" cy="-2" fill="${PAL[(i+2)%PAL.length]}"/></g>`:`<text x="${mx.toFixed(1)}" y="${(my+6).toFixed(1)}" text-anchor="middle" font-size="18" font-weight="800" fill="var(--mut)">?</text>`});
 return s+`<circle cx="100" cy="100" r="26" fill="var(--sun)"/><g transform="translate(76 76) scale(.48)">${IC.doira}</g></svg>`}
// logotip va koshin hoshiya — milliy.js (eski nomlar bilan ham ishlatiladi)

export { IC, icon, sndIcon, STAR, CHK, CRS, RIC, ric, hero, setHeroImages, heroFrames, mosaic, LOGO, IKAT };
