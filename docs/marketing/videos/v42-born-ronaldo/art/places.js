// =====================================================================
// PLACES 1 — Madeira 1985-1997 and Lisbon (the chibi years)
// Every SCENES.x(o) returns a full 1920x1080 SVG with no text UI (pills/stamps are added by the compositor).
// =====================================================================
window.SCENES={};
const SVG=(inner,defs='')=>`<svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${inner}</svg>`;
function R0(seed){let r=seed;return()=>{r=(r*9301+49297)%233280;return r/233280}}
const GL=(id,stops,v=true)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}">${stops.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const RG=(id,stops,cx=.5,cy=.5,r=.6)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a??1}"/>`).join('')}</radialGradient>`;
const lightRect=(id,a=0.35)=>`<rect width="1920" height="1080" fill="url(#${id})" opacity="${a}"/>`;
function bananaPlant(x,y,s=1,col='#7f8f52',dk='#55603a'){
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C4 -110 8 -220 0 -300" stroke="#6d6a44" stroke-width="26" fill="none" stroke-linecap="round"/>
   ${[[-170,-90],[-130,-190],[0,-230],[140,-170],[180,-60],[-160,20]].map(([dx,dy])=>`<path d="M0 -290 Q${dx*0.5} ${-290+dy*0.9} ${dx} ${-290+dy} Q${dx*0.8} ${-290+dy*0.4} 0 -285Z" fill="${col}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M0 -288 Q${dx*0.5} ${-290+dy*0.7} ${dx} ${-290+dy}" stroke="${dk}" stroke-width="3" fill="none"/>`).join('')}</g>`;
}
function basaltWall(x,y,w,h,seed=3){
  const R=R0(seed); let s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#4a4b49" stroke="${INK}" stroke-width="3"/>`;
  for(let j=0;j<h/46;j++)for(let i=0;i<w/70+1;i++){const bx=x+i*70-(j%2)*35+R()*6, by=y+j*46+R()*4; s+=`<rect x="${bx}" y="${by}" width="${62+R()*8}" height="${38+R()*4}" rx="9" fill="${['#565755','#4f504e','#5d5e5b'][(i+j)%3]}" stroke="#2e2f2d" stroke-width="2"/>`;}
  return `<g><clipPath id="bw${seed}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#bw${seed})">${s}</g></g>`;
}
function cobbles(y,h=300,col='#8f8a80',dk='#6f6a62'){
  let s=`<rect x="0" y="${y}" width="1920" height="${h}" fill="${col}"/>`;
  for(let j=0;j<h/30;j++) for(let i=0;i<70;i++){ const cx=i*30+(j%2)*15, cy=y+j*30+12; s+=`<ellipse cx="${cx}" cy="${cy}" rx="13" ry="10" fill="${dk}" opacity=".55"/>`; }
  return s;
}
function hillTown(y0,seed=11,n=90,col='#D9D3C4'){ // stepped houses on a slope rising to the right
  const R=R0(seed); let s='';
  const hs=[]; for(let i=0;i<n;i++){ const x=R()*2000-40; const base=y0-x*0.22+R()*220; hs.push([x,base,26+R()*26]); }
  hs.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,w] of hs){ const h=w*0.75;
    s+=`<rect x="${x}" y="${y}" width="${w*1.3}" height="${h}" fill="${R()<0.25?'#e6dccb':col}" stroke="#4a4540" stroke-width="1.6"/>
      <path d="M${x-3} ${y} L${x+w*0.65} ${y-h*0.45} L${x+w*1.3+3} ${y}Z" fill="${R()<0.3?'#8E9396':'#B0674A'}" stroke="#4a4540" stroke-width="1.6"/>
      <rect x="${x+w*0.25}" y="${y+h*0.3}" width="${w*0.22}" height="${h*0.3}" fill="#5c6670"/>`; }
  return s;
}
// ---------------------------------------------------------------- the room (approved still)
SCENES.room=o=>{
  let s=sceneC2(0,Object.assign({noUi:true},o));
  if(o.question) s=s.replace('</svg>',`<g transform="translate(1250 360) rotate(10)"><text font-family="Fred" font-weight="600" font-size="190" fill="#fbf8f1" stroke="${INK}" stroke-width="6" paint-order="stroke">?</text></g></svg>`);
  if(o.adult) s=s.replace('</svg>','</svg>');
  return s;
};
// ---------------------------------------------------------------- Funchal hill
SCENES.hill=o=>{
  const t=o.time||'dawn';
  const sky={dawn:[['0','#e9c9a7'],['.45','#d9cfc2'],['1','#c7cdcf']],day:[['0','#b9c6cc'],['1','#dfe2df']],dusk:[['0','#5d5a72'],['.6','#a8807a'],['1','#d6a27e']],night:[['0','#1d2333'],['1','#3a4152']]}[t];
  const R=R0(7); let clouds='';
  for(let i=0;i<14;i++) clouds+=`<ellipse cx="${i*150+R()*60}" cy="${150+R()*60}" rx="${160+R()*80}" ry="${34+R()*18}" fill="${t==='night'?'#2d3446':'#eceeec'}" opacity=".92"/>`;
  let s=`<rect width="1920" height="1080" fill="url(#hsky)"/>
   ${t==='dawn'?`<circle cx="1540" cy="300" r="70" fill="#f7e1b8" opacity=".9"/><circle cx="1540" cy="300" r="150" fill="#f7e1b8" opacity=".2"/>`:''}
   ${t==='night'?`<circle cx="1500" cy="190" r="40" fill="#e9e4d4"/>`:''}
   <path d="M-20 420 L200 250 L420 330 L700 180 L980 300 L1250 160 L1560 270 L1940 200 V620 H-20Z" fill="${t==='night'?'#2b3240':'#6F7C78'}"/>
   <path d="M-20 450 L260 340 L560 400 L900 330 L1300 380 L1940 320 V620 H-20Z" fill="${t==='night'?'#252b37':'#5f6d66'}"/>
   ${clouds}
   <rect x="0" y="560" width="1920" height="160" fill="${t==='night'?'#28303e':'#5F7E8C'}"/>
   <path d="M0 566 H1920" stroke="#8fa6b0" stroke-width="3" opacity=".7"/>
   <path d="M140 640 h260 M90 690 h170 M600 620 h200" stroke="#8fa6b0" stroke-width="3" opacity=".6"/>
   <path d="M120 612 h70 l-10 14 h-50Z M140 612 v-18 h24 v18" fill="#3e4447"/>
   <path d="M-20 1100 V760 C300 700 700 560 1100 470 C1400 400 1700 330 1960 300 V1100Z" fill="${t==='night'?'#2c3328':'#7d8665'}"/>
   ${hillTown(1120,o.seed||11,o.n||110)}
   ${bananaPlant(140,1080,1.2)}${bananaPlant(1800,1100,1.0)}
   <path d="M-20 1100 V980 C400 960 900 1000 1960 900 V1100Z" fill="${t==='night'?'#1d221b':'#55603a'}"/>`;
  if(t==='night') s+=`<rect width="1920" height="1080" fill="#0b1020" opacity=".35"/>`;
  if(o.pin) s+=`<g transform="translate(${o.pin[0]} ${o.pin[1]})"><ellipse cx="0" cy="6" rx="22" ry="7" fill="#000" opacity=".35"/><path d="M0 0 C-30 -40 -38 -60 -38 -78 A38 38 0 1 1 38 -78 C38 -60 30 -40 0 0Z" fill="#c8231e" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-80" r="14" fill="#fbf8f1"/></g>`;
  if(o.ball) s+=ball(960,o.ballY||420,60,{noShadow:true});
  if(o.kid) s+=kid({x:960,y:1010,h:420,pose:'juggle',kit:'plain',expr:'happy'})+ball(1040,720-(o.bounce||0)*60,34,{noShadow:true});
  return SVG(s,GL('hsky',sky));
};
// ---------------------------------------------------------------- a white chapel on the hill
SCENES.chapel=o=>{
  let s=`<rect width="1920" height="1080" fill="url(#csky)"/>
   <path d="M-20 600 C400 520 900 560 1960 480 V1100 H-20Z" fill="#7d8665"/>
   ${hillTown(1250,5,40)}
   <g transform="translate(980 0)">
    <rect x="-260" y="330" width="520" height="430" fill="#ece6d8" stroke="${INK}" stroke-width="4"/>
    <rect x="160" y="330" width="100" height="430" fill="#cfc7b6"/>
    <path d="M-300 340 L0 170 L300 340Z" fill="#B0674A" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <rect x="-70" y="90" width="140" height="250" fill="#ece6d8" stroke="${INK}" stroke-width="4"/>
    <path d="M-90 100 L0 20 L90 100Z" fill="#B0674A" stroke="${INK}" stroke-width="4"/>
    <path d="M0 -20 V20 M-16 -4 H16" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <path d="M-35 160 a35 35 0 0 1 70 0 V230 H-35Z" fill="#3b3d3e" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="195" r="16" fill="#b59a5a" stroke="${INK}" stroke-width="3"/>
    <path d="M-80 760 V560 a80 80 0 0 1 160 0 V760Z" fill="#5a3b28" stroke="${INK}" stroke-width="4"/>
    <path d="M0 500 V760" stroke="${INK}" stroke-width="3"/>
    ${[-190,190].map(x=>`<path d="M${x-36} 520 V440 a36 36 0 0 1 72 0 V520Z" fill="#6a8a9a" stroke="${INK}" stroke-width="3"/>`).join('')}
   </g>
   ${[0,1,2,3,4,5].map(i=>`<rect x="${760-i*40}" y="${760+i*40}" width="${440+i*80}" height="42" fill="${i%2?'#bdb6a8':'#cbc4b5'}" stroke="${INK}" stroke-width="3"/>`).join('')}
   <rect x="0" y="1000" width="1920" height="80" fill="#8f8a80"/>`;
  // priest at the door checking his watch, family rushing up
  s+=family('priest',1180,780,{scale:0.62,expr:o.priestExpr||'neutral'});
  s+=`<g transform="translate(1180 640)"><circle cx="-38" cy="40" r="10" fill="#e0c060" stroke="${INK}" stroke-width="2"/></g>`;
  s+=family('dad',560,1030,{scale:0.5,expr:'worried'})+family('mum',700,1000,{scale:0.5,expr:'happy',armsHold:null})+kid({x:430,y:1050,h:190,pose:'run',kit:'plain',hair:HK.boy2})+family('godfather',840,960,{scale:0.46});
  s+=`<g transform="translate(700 760)">${babyBundle(10,0,70)}</g>`;
  return SVG(s,GL('csky',[['0','#cfd3d0'],['1','#e7e2d6']]));
};
// ---------------------------------------------------------------- siblings by a height chart
SCENES.siblings=o=>{
  let s=`<rect width="1920" height="1080" fill="#D9D3C4"/><rect y="860" width="1920" height="220" fill="#8b857b"/>
   <path d="M0 860 H1920" stroke="${INK}" stroke-width="4"/>
   <rect x="300" y="160" width="90" height="700" fill="#d9b483" stroke="${INK}" stroke-width="3"/>
   ${Array.from({length:15},(_,i)=>`<path d="M300 ${850-i*46} h${i%2?20:36}" stroke="${INK}" stroke-width="3"/>`).join('')}
   <path d="M120 120 C300 140 500 90 700 130" stroke="#b9b1a0" stroke-width="4" fill="none" opacity=".6"/>`;
  s+=family('elma',720,860,{expr:'happy'})+family('hugo',1060,860,{expr:'neutral'})+family('katia',1380,860,{expr:'happy'});
  s+=`<g transform="translate(1650 700)">${babyBundle(0,0,90)}</g>`;
  return SVG(s);
};
// ---------------------------------------------------------------- kitchen
SCENES.kitchen=o=>{
  const mode=o.mode||'coins';
  let s=`<rect width="1920" height="1080" fill="#D9D3C4"/><rect y="0" width="1920" height="40" fill="#8E9396"/>
   <rect y="760" width="1920" height="320" fill="#7d776d"/>
   <path d="M0 760 H1920" stroke="${INK}" stroke-width="4"/>
   <path d="M200 200 l30 120 M1600 140 c20 60 -10 120 10 200" stroke="#b9b1a0" stroke-width="3" fill="none"/>
   <!-- Our Lady picture -->
   <g transform="translate(1420 170)"><rect width="150" height="190" fill="#7a5a3a" stroke="${INK}" stroke-width="3"/><rect x="14" y="14" width="122" height="162" fill="#c9d6e0"/>
    <path d="M75 40 C50 40 40 70 42 110 L36 170 H114 L108 110 C110 70 100 40 75 40Z" fill="#f4f1ea" stroke="${INK}" stroke-width="2.5"/><circle cx="75" cy="60" r="16" fill="#e8c9a8" stroke="${INK}" stroke-width="2"/>
    <circle cx="75" cy="58" r="26" fill="none" stroke="#e0b43a" stroke-width="3"/></g>
   <!-- gas cooker -->
   <g transform="translate(1300 520)"><rect width="300" height="250" fill="#e6e2d8" stroke="${INK}" stroke-width="4"/><rect y="-20" width="300" height="24" fill="#cfcabd" stroke="${INK}" stroke-width="3"/>
    <rect x="30" y="60" width="240" height="150" rx="8" fill="#3a3c3e" stroke="${INK}" stroke-width="3"/>
    ${[50,110,170,230].map(x=>`<circle cx="${x}" cy="35" r="10" fill="#2a2a2a"/>`).join('')}
    <path d="M70 -90 h160 v70 h-160Z" fill="#6a6e72" stroke="${INK}" stroke-width="4"/><path d="M60 -90 h180" stroke="${INK}" stroke-width="6"/>
    ${mode==='cooker'?`<path d="M110 -110 q10 -30 0 -60 M150 -110 q10 -30 0 -60 M190 -110 q10 -30 0 -60" stroke="#fff" stroke-width="6" opacity=".6" fill="none" stroke-linecap="round"/>`:''}
   </g>
   <g transform="translate(1660 640)"><path d="M0 130 V30 C0 0 90 0 90 30 V130Z" fill="#B8693C" stroke="${INK}" stroke-width="3"/><rect x="28" y="-12" width="34" height="22" fill="#6b6c69" stroke="${INK}" stroke-width="3"/></g>`;
  // table with oilcloth
  const table=`<g><path d="M180 700 L1100 700 L1180 800 L100 800Z" fill="#cfd9d4" stroke="${INK}" stroke-width="4"/>
    ${Array.from({length:10},(_,i)=>`<path d="M${200+i*95} 700 L${150+i*105} 800" stroke="#9fb9ae" stroke-width="10" opacity=".6"/>`).join('')}
    <rect x="100" y="800" width="1080" height="34" fill="#b7c6bf" stroke="${INK}" stroke-width="4"/>
    <rect x="150" y="834" width="34" height="200" fill="#6b4a2e" stroke="${INK}" stroke-width="3"/><rect x="1100" y="834" width="34" height="200" fill="#6b4a2e" stroke="${INK}" stroke-width="3"/></g>`;
  if(mode==='coins'){
    s+=family('mum',640,980,{expr:'worried',browTilt:0.9});
    s+=table+[[520,740],[580,752],[610,735],[700,748]].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="22" ry="9" fill="${i%2?'#c9a64a':'#b0b0aa'}" stroke="${INK}" stroke-width="2.5"/>`).join('');
  } else if(mode==='cooker'){
    s+=table+family('mum',1240,960,{expr:'neutral',flip:true});
  } else if(mode==='godfather'){
    s+=family('godfather',420,980,{expr:'happy'})+family('mum',860,980,{expr:'worried'})+table+
      `<g transform="translate(640 730) rotate(-6)"><rect x="-60" y="-30" width="120" height="70" fill="#f4f1ea" stroke="${INK}" stroke-width="3"/><path d="M-40 -10 h80 M-40 5 h60 M-40 20 h70" stroke="#999" stroke-width="3"/></g>`;
  }
  return SVG(s);
};
// ---------------------------------------------------------------- a plain book
SCENES.book=o=>{
  return SVG(`<rect width="1920" height="1080" fill="#6b5a4a"/><rect width="1920" height="1080" fill="url(#bk)"/>
   <g transform="translate(960 560) rotate(-4)">
    <rect x="-270" y="-360" width="560" height="740" rx="10" fill="#000" opacity=".3" transform="translate(18 18)"/>
    <rect x="-280" y="-370" width="560" height="740" rx="10" fill="#e7dfcf" stroke="${INK}" stroke-width="5"/>
    <rect x="-280" y="-370" width="44" height="740" fill="#cbbfa8" stroke="${INK}" stroke-width="4"/>
    <rect x="-200" y="-300" width="420" height="300" fill="#c7cdcf" stroke="${INK}" stroke-width="3"/>
    <path d="M-200 -90 C-100 -150 0 -110 100 -170 C160 -200 200 -190 220 -200 V0 H-200Z" fill="#7d8665"/>
    <path d="M-200 -60 H220" stroke="#5F7E8C" stroke-width="22"/>
    ${[0,1,2,3].map(i=>`<rect x="${-120+i*80}" y="${-150+i*12}" width="40" height="30" fill="#D9D3C4" stroke="${INK}" stroke-width="2"/>`).join('')}
    <rect x="-180" y="80" width="380" height="26" rx="6" fill="#8a7d66"/><rect x="-150" y="130" width="320" height="20" rx="6" fill="#a89a80"/>
    <rect x="-120" y="250" width="260" height="16" rx="6" fill="#a89a80"/>
   </g>`,RG('bk',[['0','#000',0],['1','#000',.6]]));
};
// ---------------------------------------------------------------- the woman running up the lane at dusk (silhouette)
SCENES.runner=o=>{
  return SVG(`<rect width="1920" height="1080" fill="url(#rs)"/>
   <path d="M-20 1100 L-20 700 C400 640 900 520 1960 300 V1100Z" fill="#2c2a33"/>
   <path d="M-20 1100 L-20 860 C500 800 1000 650 1960 460 V1100Z" fill="#3a3640"/>
   ${hillTown(1500,19,50,'#4b4652').replace(/#B0674A|#8E9396|#e6dccb|#5c6670/g,'#3b3742')}
   <path d="M300 1100 L760 760 L1960 470 V520 L860 800 L520 1100Z" fill="#4a4550"/>
   <g transform="translate(1060 690) rotate(-14)" fill="#15131a">
    <circle cx="0" cy="-150" r="30"/><path d="M-26 -120 Q0 -130 26 -120 L36 -20 L-30 -20Z"/>
    <path d="M-30 -30 L60 -40 L40 10 L-34 10Z"/>
    <path d="M-10 -10 L-60 60 L-90 140 L-70 146 L-36 70 L10 10Z"/><path d="M20 -10 L70 40 L120 30 L124 50 L64 66 L0 20Z"/>
    <path d="M-20 -110 L-70 -60 L-60 -20 L-44 -24 L-50 -60 L-10 -90Z"/><path d="M20 -110 L60 -70 L90 -110 L104 -100 L66 -44 L10 -90Z"/>
    <path d="M-28 -160 C-50 -150 -56 -110 -36 -100 L-20 -140Z"/>
   </g>`,GL('rs',[['0','#4c4762'],['.55','#9a6f72'],['1','#d39a72']]));
};
// ---------------------------------------------------------------- adult him and his mum laughing (flash-forward)
SCENES.laughTable=o=>{
  let s=`<rect width="1920" height="1080" fill="url(#lt)"/>
   <rect x="0" y="0" width="1920" height="1080" fill="#ffd9a0" opacity=".12"/>
   <path d="M1300 0 h380 v520 h-380Z" fill="#f6e2b8" opacity=".55"/><path d="M1490 0 V520 M1300 260 H1680" stroke="#c9a36a" stroke-width="10"/>`;
  s+=man({hx:620,hy:400,u:78,kit:'tee',arms:'relaxed',expr:'grin',crop:true,rim:'#ffe3b0'});
  s+=man({hx:1240,hy:430,u:74,kit:'tee',arms:'relaxed',expr:'grin',crop:true,hair:'bunF',female:true,skin:SKIN.mum,skinS:SKIN.mumS,jaw:'soft',rim:'#ffe3b0'}).replace(/#f1efe9/g,'#a65a6a').replace(/#cfcbc0/g,'#87485a');
  s+=`<path d="M0 860 H1920 V1080 H0Z" fill="#8a5a3a"/><path d="M0 860 H1920" stroke="${INK}" stroke-width="5"/>
   <g transform="translate(940 860)"><path d="M-40 -60 h80 l-8 60 h-64Z" fill="#f4f1ea" stroke="${INK}" stroke-width="3"/><path d="M-34 -50 h68" stroke="#c9a36a" stroke-width="8"/></g>`;
  return SVG(s,GL('lt',[['0','#e9b980'],['1','#b4784a']]));
};
// ---------------------------------------------------------------- the telly with rabbit ears
SCENES.tv=o=>{
  let s=`<rect width="1920" height="1080" fill="#D9D3C4"/><rect y="820" width="1920" height="260" fill="#8b857b"/>
   <g transform="translate(960 520)">
    <rect x="-520" y="-360" width="1040" height="700" rx="40" fill="#000" opacity=".25" transform="translate(20 22)"/>
    <rect x="-520" y="-360" width="1040" height="700" rx="40" fill="#7a5132" stroke="${INK}" stroke-width="6"/>
    <rect x="-460" y="-300" width="760" height="560" rx="60" fill="#2b2f2e" stroke="${INK}" stroke-width="5"/>
    <clipPath id="tvs"><rect x="-440" y="-280" width="720" height="520" rx="54"/></clipPath>
    <g clip-path="url(#tvs)"><rect x="-440" y="-280" width="720" height="520" fill="#8aa3b8"/>
     <rect x="-440" y="140" width="720" height="120" fill="#6a5a4a"/>
     <path d="M-300 -120 h40 v-60 h40 v60 h40" stroke="#c9d4dc" stroke-width="6" fill="none"/>
     ${man({hx:-80,hy:-90,u:62,kit:'suit',arms:'wave',expr:'smile',crop:true,hair:'grey',skin:'#e7b99a',skinS:'#c99a7a',rim:false,tie:'#2a3a8a'})}
     <rect x="-440" y="140" width="720" height="40" fill="#6a5a4a"/>
     ${Array.from({length:26},(_,i)=>`<rect x="-440" y="${-280+i*20}" width="720" height="6" fill="#000" opacity=".12"/>`).join('')}
     <rect x="-440" y="-280" width="720" height="520" fill="url(#tvg)"/></g>
    <circle cx="400" cy="-200" r="40" fill="#3a2a1c" stroke="${INK}" stroke-width="4"/><circle cx="400" cy="-80" r="40" fill="#3a2a1c" stroke="${INK}" stroke-width="4"/>
    ${[0,1,2,3,4].map(i=>`<path d="M350 ${40+i*30} h100" stroke="#3a2a1c" stroke-width="6"/>`).join('')}
    <path d="M-40 -360 L-260 -620 M60 -360 L240 -640" stroke="#3a3a3a" stroke-width="8" stroke-linecap="round"/><circle cx="0" cy="-368" r="34" fill="#3a3a3a"/>
   </g>`;
  return SVG(s,RG('tvg',[['0','#fff',.18],['1','#000',.35]],.4,.35,.8));
};
// ---------------------------------------------------------------- dad: gardener, kit man
function swallow(x,y,s=1,col='#1d2b4a'){return `<g transform="translate(${x} ${y}) scale(${s})"><circle r="46" fill="#f2f0ea" stroke="${INK}" stroke-width="4"/><path d="M-30 6 C-10 -4 4 -2 14 -10 L36 -26 L22 -6 L38 4 L14 4 C6 14 -14 16 -30 6Z" fill="${col}"/></g>`;}
SCENES.dadWork=o=>{
  const bag=o.mode==='bag';
  let s=`<rect width="1920" height="1080" fill="url(#dw)"/>
    ${basaltWall(0,560,1920,260,4)}
    ${bananaPlant(260,820,1.1)}${bananaPlant(1700,820,1.2)}
    <rect y="820" width="1920" height="260" fill="#7b7466"/>
    ${[...Array(30)].map((_,i)=>`<path d="M${i*70} 840 q10 -26 20 0" stroke="#5f7a3e" stroke-width="5" fill="none"/>`).join('')}`;
  if(!bag){
    s+=family('dad',960,960,{expr:'neutral'});
    s+=`<path d="M1060 560 L1150 960" stroke="#7a5a32" stroke-width="12" stroke-linecap="round"/><path d="M1110 950 h100 M1120 950 v24 M1150 950 v24 M1180 950 v24 M1205 950 v24" stroke="#5a5a5a" stroke-width="6" stroke-linecap="round"/>`;
    s+=`<g>${[...Array(9)].map((_,i)=>`<ellipse cx="${1260+i*22}" cy="${975-(i%3)*6}" rx="16" ry="6" fill="${['#9a6a3a','#b08040','#7a8a40'][i%3]}"/>`).join('')}</g>`;
  } else {
    s+=family('dad',900,960,{expr:'happy'});
    s+=`<g transform="translate(1030 620) rotate(-12)"><path d="M-30 0 C-10 -40 120 -40 150 0 L170 160 C120 190 0 190 -30 160Z" fill="#3a5a8a" stroke="${INK}" stroke-width="4"/>
      <path d="M-10 10 C10 -24 110 -24 130 10" fill="none" stroke="${INK}" stroke-width="4"/><path d="M0 60 h140" stroke="#2a4a7a" stroke-width="8"/>
      <path d="M20 -10 l20 -40 h60 l20 40" fill="#2f5fae" stroke="${INK}" stroke-width="3"/><path d="M50 -50 v30 M70 -50 v30" stroke="#16181c" stroke-width="8"/></g>
      ${swallow(1110,720,0.9)}`;
  }
  return SVG(s,GL('dw',[['0','#c7cdcf'],['1','#e2ddd0']]));
};
// ---------------------------------------------------------------- the house on the hill (outside)
function theHouse(x,y,s=1,o={}){
  const faces=o.faces?[[150,150,'him'],[270,150,'mum'],[150,330,'dad'],[270,330,'sis'],[520,330,'bro'],[620,330,'sis2']]:[];
  let f='';
  for(const [fx,fy,who] of faces){ const hair=who==='mum'?H.mum:who==='dad'?H.dad:who==='bro'?H.bro:who==='sis'?H.sisA:who==='sis2'?H.sisB:HK.him;
    f+=face(fx,fy+20,34,{expr:who==='him'?'wonder':'happy',hair,skin:SKIN.kid,skinS:SKIN.kidS,blush:.3,sw:2.4}); }
  return `<g transform="translate(${x} ${y}) scale(${s})">
   <rect x="0" y="0" width="760" height="500" fill="#D9D3C4" stroke="${INK}" stroke-width="5"/>
   <rect x="600" y="0" width="160" height="500" fill="#c0b9aa"/>
   <path d="M30 40 c40 60 -10 140 20 220 M700 300 c-20 60 10 120 -10 180" stroke="#a9a293" stroke-width="5" fill="none"/>
   <rect x="0" y="0" width="760" height="500" fill="url(#grime)" opacity=".5"/>
   <!-- zinc roof add-on -->
   <path d="M-40 10 L380 -110 L800 10Z" fill="#8E9396" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
   ${[...Array(20)].map((_,i)=>`<path d="M${-20+i*42} ${10-Math.max(0,Math.min(i,20-i))*0} L${380+(i-10)*6} -100" stroke="#6f7478" stroke-width="3" opacity=".6"/>`).join('')}
   <rect x="440" y="-80" width="200" height="90" fill="#9ea3a6" stroke="${INK}" stroke-width="4"/>
   ${[...Array(9)].map((_,i)=>`<path d="M${448+i*22} -80 v90" stroke="#7d8286" stroke-width="5"/>`).join('')}
   <!-- windows -->
   ${[[100,90],[220,90],[100,270],[220,270],[470,270],[570,270]].map(([wx,wy])=>`<rect x="${wx}" y="${wy}" width="100" height="120" fill="#3e4a52" stroke="${INK}" stroke-width="4"/><rect x="${wx-8}" y="${wy+120}" width="116" height="12" fill="#bdb6a8" stroke="${INK}" stroke-width="3"/>`).join('')}
   ${f}
   ${faces.length?'':[[100,90],[220,90],[100,270],[220,270],[470,270],[570,270]].map(([wx,wy])=>`<path d="M${wx+50} ${wy} v120 M${wx} ${wy+60} h100" stroke="#D9D3C4" stroke-width="6"/>`).join('')}
   <!-- door -->
   <rect x="350" y="330" width="90" height="170" fill="#5E7A63" stroke="${INK}" stroke-width="4"/><circle cx="425" cy="420" r="6" fill="#c9a64a"/>
   <!-- outside staircase up the right side -->
   ${[...Array(9)].map((_,i)=>`<rect x="${780+i*0}" y="${470-i*50}" width="${160-i*10}" height="34" fill="#bdb6a8" stroke="${INK}" stroke-width="3" transform="translate(${-i*14} 0)"/>`).join('')}
   <path d="M940 500 L780 40" stroke="${INK}" stroke-width="6"/><path d="M940 500 V420 M900 380 V300 M860 270 V190 M820 150 V80" stroke="${INK}" stroke-width="5"/>
   <rect x="760" y="20" width="80" height="140" fill="#5E7A63" stroke="${INK}" stroke-width="4"/>
   <!-- washing line -->
   <path d="M-120 -40 Q300 60 640 -20" stroke="#444" stroke-width="3" fill="none"/>
   ${[[-60,0,'#c8473d'],[40,20,'#e8e4da'],[150,32,'#5a7fa0'],[260,34,'#d9c27a'],[380,26,'#e8e4da']].map(([cx,cy,c])=>`<path d="M${cx} ${cy-8} h70 l10 30 h-16 v60 h-58 v-60 h-16Z" fill="${c}" stroke="${INK}" stroke-width="3"/>`).join('')}
   <!-- orange gas bottle -->
   <g transform="translate(470 400)"><path d="M0 100 V20 C0 -6 70 -6 70 20 V100Z" fill="#c8692e" stroke="${INK}" stroke-width="3"/><rect x="22" y="-18" width="26" height="18" fill="#666" stroke="${INK}" stroke-width="3"/></g>
   ${o.portugal?`<g transform="translate(120 400)">${ptFlag(0,0,120,80,0)}</g>`:''}
  </g>`;
}
SCENES.house=o=>{
  const night=o.night, car=o.carpark;
  let s=`<rect width="1920" height="1080" fill="url(#hs2)"/>
   <rect x="0" y="380" width="1920" height="200" fill="${night?'#1f2733':'#5F7E8C'}"/>
   <path d="M-20 420 L300 300 L700 360 L1100 260 L1500 330 L1940 250 V440 H-20Z" fill="${night?'#283040':'#6F7C78'}"/>
   <rect x="0" y="420" width="1920" height="140" fill="${night?'#1f2733':'#5F7E8C'}"/>
   ${hillTown(900,31,60)}`;
  if(!car){
    s+=`<rect y="880" width="1920" height="200" fill="#6f6a62"/>`+theHouse(420,370,1,{faces:o.faces})+bananaPlant(220,900,1.0)+bananaPlant(1700,900,1.1);
    if(o.dadNight) s+=`<g transform="translate(1210 560)">${family('dad',0,250,{scale:0.42,expr:'sad'})}<path d="M44 150 h14 v-34 l6 -10 v-18 h-10 v18 l-6 10Z" fill="#1a1a1a"/></g>`;
  } else {
    s+=`<rect y="760" width="1920" height="320" fill="#5d5a57"/>
     ${[...Array(7)].map((_,i)=>`<path d="M${160+i*240} 800 L${100+i*260} 1080" stroke="#e8e4d6" stroke-width="10" opacity=".8"/>`).join('')}
     <rect x="0" y="740" width="1920" height="26" fill="#8a8680" stroke="${INK}" stroke-width="3"/>
     ${[[300,880,'#8a9aa8'],[820,900,'#b9a27a'],[1350,880,'#7a7f86']].map(([x,y,c])=>`<g transform="translate(${x} ${y})"><path d="M0 60 V20 Q10 -20 60 -24 L180 -24 Q230 -20 250 20 V60Z" fill="${c}" stroke="${INK}" stroke-width="4"/><path d="M50 -20 L70 -60 H180 L210 -20Z" fill="#c9d4dc" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="62" r="26" fill="#222" stroke="${INK}" stroke-width="4"/><circle cx="200" cy="62" r="26" fill="#222" stroke="${INK}" stroke-width="4"/></g>`).join('')}`;
  }
  if(night) s+=`<rect width="1920" height="1080" fill="#0a0f1e" opacity=".42"/><circle cx="1500" cy="150" r="36" fill="#e9e4d4" opacity=".8"/>`;
  return SVG(s,GL('hs2',night?[['0','#141a28'],['1','#2c3446']]:[['0','#c7cdcf'],['1','#e2ddd0']])+`<pattern id="grime" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M20 30 c30 40 10 80 40 120 M140 10 c-10 50 20 90 0 140" stroke="#9c9586" stroke-width="10" opacity=".3" fill="none"/></pattern>`);
};
// ---------------------------------------------------------------- the lane: juggling / walking down to the pitch
SCENES.lane=o=>{
  const mode=o.mode||'juggle';
  let s=`<rect width="1920" height="1080" fill="url(#ls)"/>
    ${bananaPlant(200,700,1.2)}${bananaPlant(520,690,0.9)}${bananaPlant(1500,700,1.1)}${bananaPlant(1800,690,1.3)}
    ${basaltWall(0,440,1920,330,8)}
    ${cobbles(770,310)}`;
  if(mode==='juggle'){
    const b=o.b??0; // 0..1 ball phase
    const by=470-Math.sin(b*Math.PI)*170;
    s+=kid({x:900,y:990,h:470,pose:'juggle',kit:'plain',expr:'determined',ex:2,eyy:3});
    s+=ball(1035,by,40,{noShadow:true,rot:b*200});
    s+=`<ellipse cx="1030" cy="1000" rx="${36-b*10}" ry="7" fill="#000" opacity=".2"/>`;
  } else if(mode==='walk'){
    s+=`<g transform="translate(0 0)">${family('dad',980,1000,{scale:0.9})}</g>`;
    s+=kid({x:1210,y:1010,h:330,pose:'walk',kit:'plain',back:false,expr:'happy'});
  }
  return SVG(s,GL('ls',[['0','#c7cdcf'],['1','#e6e1d4']]));
};
// close-up: the big hand and the small hand
SCENES.hands=o=>{
  // from behind: dad and the boy walk down the lane hand in hand, toward the little pitch. bigFade fades dad out.
  const big=o.bigFade??1, k=o.kx??1130, d=o.dx??760;
  const dadBack=(x,y)=>`<g>
    <path d="M${x-70} ${y-420} L${x-80} ${y-20} M${x+70} ${y-420} L${x+80} ${y-20}" stroke="${INK}" stroke-width="96" stroke-linecap="round"/>
    <path d="M${x-70} ${y-420} L${x-80} ${y-20} M${x+70} ${y-420} L${x+80} ${y-20}" stroke="#4f4134" stroke-width="86" stroke-linecap="round"/>
    <ellipse cx="${x-84}" cy="${y-6}" rx="56" ry="24" fill="#2a1d14" stroke="${INK}" stroke-width="5"/><ellipse cx="${x+84}" cy="${y-6}" rx="56" ry="24" fill="#2a1d14" stroke="${INK}" stroke-width="5"/>
    <path d="M${x-150} ${y-760} C${x-170} ${y-600} ${x-160} ${y-480} ${x-140} ${y-400} H${x+140} C${x+160} ${y-480} ${x+170} ${y-600} ${x+150} ${y-760} Q${x} ${y-800} ${x-150} ${y-760}Z" fill="#e6e0d0" stroke="${INK}" stroke-width="7"/>
    <path d="M${x-150} ${y-740} C${x-200} ${y-620} ${x-210} ${y-520} ${x-200} ${y-430}" stroke="${INK}" stroke-width="66" stroke-linecap="round" fill="none"/>
    <path d="M${x-150} ${y-740} C${x-200} ${y-620} ${x-210} ${y-520} ${x-200} ${y-430}" stroke="#e6e0d0" stroke-width="58" stroke-linecap="round" fill="none"/>
    <circle cx="${x-200}" cy="${y-410}" r="34" fill="${SKIN.dad}" stroke="${INK}" stroke-width="5"/>
    <path d="M${x+150} ${y-740} C${x+210} ${y-640} ${x+260} ${y-540} ${k-x>0?k-60:x+250} ${y-420}" stroke="${INK}" stroke-width="66" stroke-linecap="round" fill="none"/>
    <path d="M${x+150} ${y-740} C${x+210} ${y-640} ${x+260} ${y-540} ${k-x>0?k-60:x+250} ${y-420}" stroke="#e6e0d0" stroke-width="58" stroke-linecap="round" fill="none"/>
    <rect x="${x-34}" y="${y-830}" width="68" height="70" fill="${SKIN.dadS}" stroke="${INK}" stroke-width="6"/>
    <circle cx="${x}" cy="${y-900}" r="98" fill="#2b1c15" stroke="${INK}" stroke-width="7"/><path d="M${x-40} ${y-812} Q${x} ${y-800} ${x+40} ${y-812}" stroke="#4a3426" stroke-width="5" fill="none"/>
    <ellipse cx="${x-98}" cy="${y-890}" rx="16" ry="26" fill="${SKIN.dad}" stroke="${INK}" stroke-width="5"/><ellipse cx="${x+98}" cy="${y-890}" rx="16" ry="26" fill="${SKIN.dad}" stroke="${INK}" stroke-width="5"/>
  </g>`;
  const kidBack=(x,y)=>`<g>
    <path d="M${x-36} ${y-170} L${x-40} ${y-14} M${x+36} ${y-170} L${x+40} ${y-14}" stroke="${INK}" stroke-width="54" stroke-linecap="round"/>
    <path d="M${x-36} ${y-170} L${x-40} ${y-14} M${x+36} ${y-170} L${x+40} ${y-14}" stroke="${SKIN.kid}" stroke-width="46" stroke-linecap="round"/>
    <path d="M${x-72} ${y-250} L${x-76} ${y-160} H${x+76} L${x+72} ${y-250}Z" fill="#3b4a63" stroke="${INK}" stroke-width="6"/>
    <ellipse cx="${x-44}" cy="${y-6}" rx="34" ry="16" fill="#e8e4dc" stroke="${INK}" stroke-width="5"/><ellipse cx="${x+44}" cy="${y-6}" rx="34" ry="16" fill="#e8e4dc" stroke="${INK}" stroke-width="5"/>
    <path d="M${x-90} ${y-400} C${x-96} ${y-330} ${x-86} ${y-280} ${x-78} ${y-240} H${x+78} C${x+86} ${y-280} ${x+96} ${y-330} ${x+90} ${y-400} Q${x} ${y-426} ${x-90} ${y-400}Z" fill="#f4f1ea" stroke="${INK}" stroke-width="6"/>
    <path d="M${x+86} ${y-390} C${x+120} ${y-330} ${x+130} ${y-290} ${x+126} ${y-250}" stroke="${INK}" stroke-width="40" stroke-linecap="round" fill="none"/><path d="M${x+86} ${y-390} C${x+120} ${y-330} ${x+130} ${y-290} ${x+126} ${y-250}" stroke="${SKIN.kid}" stroke-width="32" stroke-linecap="round" fill="none"/>
    <path d="M${x-86} ${y-390} C${x-120} ${y-380} ${x-150} ${y-400} ${x-170} ${y-412}" stroke="${INK}" stroke-width="40" stroke-linecap="round" fill="none"/><path d="M${x-86} ${y-390} C${x-120} ${y-380} ${x-150} ${y-400} ${x-170} ${y-412}" stroke="${SKIN.kid}" stroke-width="32" stroke-linecap="round" fill="none"/>
    ${[-70,-30,10,50].map(dx=>`<path d="M${x+dx-4} ${y-600} l18 -46 l18 44Z" fill="#2a1a12" stroke="${INK}" stroke-width="4"/>`).join('')}
    <circle cx="${x}" cy="${y-510}" r="112" fill="#2a1a12" stroke="${INK}" stroke-width="6"/>
    <ellipse cx="${x-112}" cy="${y-500}" rx="18" ry="28" fill="${SKIN.kid}" stroke="${INK}" stroke-width="5"/><ellipse cx="${x+112}" cy="${y-500}" rx="18" ry="28" fill="${SKIN.kid}" stroke="${INK}" stroke-width="5"/>
  </g>`;
  let s=`<rect width="1920" height="1080" fill="url(#hs)"/>
   <path d="M-20 420 L300 300 L700 360 L1100 260 L1500 330 L1940 250 V620 H-20Z" fill="#6F7C78"/>${hillTown(760,41,50)}
   ${basaltWall(0,470,1920,170,12)}${bananaPlant(160,660,1.3)}${bananaPlant(1760,660,1.5)}
   <path d="M0 1080 L520 640 H1400 L1920 1080Z" fill="#8a857b"/>${cobbles(640,440,'#8a857b','#6a655d')}
   <ellipse cx="${d}" cy="1050" rx="180" ry="26" fill="#000" opacity=".2"/><ellipse cx="${k}" cy="1050" rx="100" ry="18" fill="#000" opacity=".2"/>`;
  s+=`<g opacity="${big}">${dadBack(d,1050)}</g>`;
  s+=kidBack(k,1050);
  // the joined hands, drawn on top
  s+=`<g opacity="${big}"><circle cx="${k-150}" cy="${1050-418}" r="36" fill="${SKIN.dad}" stroke="${INK}" stroke-width="5"/></g>
      <circle cx="${k-172}" cy="${1050-414}" r="22" fill="${SKIN.kid}" stroke="${INK}" stroke-width="4"/>`;
  return SVG(s,GL('hs',[['0','#bfc5c7'],['1','#d8d3c6']]));
};
// ---------------------------------------------------------------- the little dirt pitch (Andorinha)
function dirtPitch(){
  return `<rect width="1920" height="1080" fill="url(#ds)"/>
   <path d="M-20 420 L300 300 L700 360 L1100 260 L1500 330 L1940 250 V520 H-20Z" fill="#6F7C78"/>
   ${hillTown(760,41,50)}
   ${basaltWall(0,470,1920,90,21)}
   <rect y="560" width="1920" height="520" fill="#a8916e"/>
   ${[...Array(40)].map((_,i)=>`<ellipse cx="${(i*197)%1920}" cy="${600+(i*83)%460}" rx="${30+(i%5)*10}" ry="6" fill="#937c5b" opacity=".6"/>`).join('')}
   <path d="M0 640 H1920 M960 560 V1080" stroke="#ece4d2" stroke-width="6" opacity=".7"/>
   <ellipse cx="960" cy="800" rx="230" ry="80" fill="none" stroke="#ece4d2" stroke-width="6" opacity=".7"/>
   <g transform="translate(1720 600)"><path d="M0 0 V-140 H160 V0" fill="none" stroke="#f2f0ea" stroke-width="10"/><path d="M8 -132 L60 -60 M60 -132 L110 -60 M110 -132 L150 -70" stroke="#ddd" stroke-width="2" opacity=".6"/></g>`;
}
SCENES.pitch=o=>{
  const mode=o.mode||'wide';
  let s=dirtPitch();
  const boys=(arr)=>arr.map(([x,y,h,k,p,e,hair])=>kid({x,y,h,kit:k,pose:p,expr:e,hair:hair||HK.boy2})).join('');
  if(mode==='wide'){
    s+=boys([[420,760,230,'andorinha','run','happy',HK.boy3],[1500,780,240,'plain','run','determined'],[1180,700,200,'andorinha','stand','neutral',HK.boy3]]);
    s+=kid({x:860,y:900,h:300,pose:'run',kit:'andorinha',expr:'determined'})+ball(990,880,22,{noShadow:true});
  } else if(mode==='dad'){
    s+=boys([[1200,720,200,'andorinha','run','happy',HK.boy3],[1500,760,220,'plain','run','neutral']]);
    s+=family('dad',560,1040,{expr:'happy'});
    s+=`<g transform="translate(700 900)"><path d="M0 0 C10 -40 140 -40 150 0 L160 120 C110 140 30 140 -10 120Z" fill="#3a5a8a" stroke="${INK}" stroke-width="4"/>${swallow(76,50,0.6)}</g>`;
  } else if(mode==='zip'){
    s+=boys([[700,900,360,'plain','stand','scared',HK.boy2],[1250,880,350,'plain','run','scared',HK.boy3]]);
    s+=`${[...Array(6)].map((_,i)=>`<path d="M${520-i*30} ${760+i*30} h-${200+i*20}" stroke="#fbf8f1" stroke-width="8" stroke-linecap="round" opacity=".8"/>`).join('')}`;
    s+=kid({x:960,y:960,h:300,pose:'run',kit:'andorinha',expr:'determined'})+ball(1100,930,24,{noShadow:true});
  } else if(mode==='bee'){
    s+=kid({x:960,y:1250,h:900,pose:'stand',kit:'andorinha',expr:o.expr||'happy'});
  } else if(mode==='cry'){
    s+=boys([[1500,760,240,'plain','run','happy']])+ball(1630,740,20,{noShadow:true});
    s+=kid({x:860,y:1020,h:480,pose:'armsOut',kit:'andorinha',expr:'wail'});
  } else if(mode==='lost'){
    s+=`<g transform="translate(1340 160)"><rect x="-10" y="-10" width="430" height="230" fill="#2a2a2a" stroke="${INK}" stroke-width="5"/><rect width="410" height="210" fill="#141414"/>
      <text x="205" y="140" text-anchor="middle" font-family="Inter" font-weight="900" font-size="110" fill="#e64a3a" letter-spacing="8">LOST</text><path d="M60 230 v200 M350 230 v200" stroke="#3a3a3a" stroke-width="16"/></g>`;
    s+=kid({x:760,y:1020,h:480,pose:'cry',kit:'andorinha',expr:'cry'});
  } else if(mode==='tear'){
    s+=kid({x:960,y:2050,h:2000,pose:'stand',kit:'andorinha',expr:'cry'});
  } else if(mode==='nacional'){
    s+=boys([[1500,760,240,'nacional','run','happy',HK.boy3]]);
    s+=kid({x:900,y:1000,h:440,pose:'stand',kit:'nacional',expr:'determined'})+ball(1090,990,30,{noShadow:true,shadowOp:.2});
  } else if(mode==='kidSad'){
    s+=kid({x:960,y:1040,h:500,pose:'cry',kit:'andorinha',expr:'cry'});
  }
  return SVG(s,GL('ds',[['0','#c7cdcf'],['1','#e2ddd0']]));
};
// ---------------------------------------------------------------- the debt: two badges and a bill
function shield(x,y,s,c1,c2,kind){ // generic shields — no real crests
  const id=uid('sh');
  let pat=kind==='stripes'?[0,1,2].map(i=>`<rect x="${-40+i*30}" y="-60" width="14" height="140" fill="${c2}"/>`).join(''):kind==='hoops'?[0,1,2].map(i=>`<rect x="-60" y="${-40+i*34}" width="120" height="16" fill="${c2}"/>`).join(''):`<circle r="24" fill="${c2}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><clipPath id="${id}"><path d="M-55 -60 H55 V10 C55 50 20 70 0 80 C-20 70 -55 50 -55 10Z"/></clipPath>
   <path d="M-55 -60 H55 V10 C55 50 20 70 0 80 C-20 70 -55 50 -55 10Z" fill="${c1}"/><g clip-path="url(#${id})">${pat}</g>
   <path d="M-55 -60 H55 V10 C55 50 20 70 0 80 C-20 70 -55 50 -55 10Z" fill="none" stroke="${INK}" stroke-width="5"/></g>`;
}
SCENES.desk=o=>{
  const torn=o.torn;
  let s=`<rect width="1920" height="1080" fill="#5a4636"/>${[...Array(12)].map((_,i)=>`<path d="M0 ${90*i+30} C600 ${90*i+10} 1300 ${90*i+50} 1920 ${90*i+20}" stroke="#4d3b2d" stroke-width="10" fill="none"/>`).join('')}
   <rect width="1920" height="1080" fill="url(#dl)"/>
   ${shield(330,300,2.0,'#f2f0ea','#16181c','stripes')}${shield(1590,300,2.0,'#f2f0ea','#0b8a4f','hoops')}`;
  if(o.kid) s+=kid({x:960,y:1000,h:520,pose:'hold',kit:'plain',expr:'worried'})+`<g transform="translate(960 900)"><path d="M-70 -40 h140 l10 110 h-160Z" fill="#6b5a46" stroke="${INK}" stroke-width="4"/><path d="M-40 -40 q40 -60 80 0" fill="none" stroke="${INK}" stroke-width="6"/></g>`;
  const bill=(dx,rot,clip)=>`<g transform="translate(${960+dx} 560) rotate(${rot})"><rect x="-430" y="-120" width="860" height="260" fill="#f4eedc" stroke="${INK}" stroke-width="5"/>
    ${[0,1,2,3,4].map(i=>`<path d="M-380 ${-70+i*40} h${i===4?300:700}" stroke="#a49a86" stroke-width="8"/>`).join('')}
    <path d="M200 90 h180" stroke="${INK}" stroke-width="4"/></g>`;
  if(!torn) s+=bill(0,-2);
  else s+=`<g clip-path="url(#tl)">${bill(-260,-14)}</g><g clip-path="url(#tr)">${bill(260,12)}</g>`;
  return SVG(s,RG('dl',[['0','#000',0],['1','#000',.55]])+`<clipPath id="tl"><path d="M0 0 H960 L930 300 L990 500 L920 760 L960 1080 H0Z"/></clipPath><clipPath id="tr"><path d="M1920 0 H960 L930 300 L990 500 L920 760 L960 1080 H1920Z"/></clipPath>`);
};
// ---------------------------------------------------------------- plane over a grey sea / plane inside / island from plane
SCENES.sea=o=>{
  const p=o.p??0.5;
  return SVG(`<rect width="1920" height="1080" fill="url(#ss)"/>
   <rect y="640" width="1920" height="440" fill="#5F7E8C"/>${[...Array(30)].map((_,i)=>`<path d="M${(i*263)%1920} ${680+(i*41)%380} h${60+(i%4)*30}" stroke="#8fa6b0" stroke-width="4" opacity=".6"/>`).join('')}
   <path d="M80 640 C140 600 220 590 300 620 L340 640Z" fill="#5f6d66"/>
   ${[...Array(8)].map((_,i)=>`<ellipse cx="${i*280+100}" cy="${220+(i%3)*40}" rx="200" ry="40" fill="#e6e8e6" opacity=".8"/>`).join('')}
   <g transform="translate(${300+p*1300} ${420-p*120}) rotate(-6)" fill="#2b2f36">
    <path d="M-180 0 C-120 -18 120 -22 190 -8 C210 -4 210 8 190 12 C120 24 -120 22 -180 10Z"/>
    <path d="M-20 -6 L-90 -110 L-50 -110 L50 -6Z M-30 10 L-60 90 L-30 90 L30 10Z M-160 -2 L-200 -70 L-176 -70 L-130 -4Z"/></g>`,
   GL('ss',[['0','#aab3b7'],['1','#d6d9d6']]));
};
SCENES.plane=o=>{
  let s=`<rect width="1920" height="1080" fill="#cfc9bb"/>
   <path d="M0 0 H1920 V200 C1400 140 500 140 0 200Z" fill="#e4dfd2" stroke="${INK}" stroke-width="4"/>
   <g transform="translate(1440 430)"><rect x="-200" y="-230" width="400" height="460" rx="190" fill="#bab3a3" stroke="${INK}" stroke-width="5"/>
    <rect x="-160" y="-190" width="320" height="380" rx="160" fill="url(#pw)" stroke="${INK}" stroke-width="4"/>
    <path d="M-150 80 C-60 40 60 60 150 20 V140 H-150Z" fill="#5F7E8C"/><ellipse cx="-20" cy="-90" rx="110" ry="24" fill="#fff" opacity=".85"/></g>
   ${[0,1].map(i=>`<g transform="translate(${470+i*480} 620)"><rect x="-190" y="-380" width="380" height="560" rx="60" fill="#3d5a7a" stroke="${INK}" stroke-width="5"/><rect x="-170" y="-360" width="340" height="120" rx="30" fill="#e8e4da" stroke="${INK}" stroke-width="3"/></g>`).join('')}`;
  s+=family('godfather',470,1100,{scale:0.9,expr:'happy'});
  s+=kid({x:950,y:1080,h:520,pose:'sit',kit:'plain',expr:o.expr||'wonder',ex:6});
  if(o.iou) s+=`<g transform="translate(1040 830) rotate(8)"><rect x="-70" y="-46" width="140" height="92" fill="#f6f0dc" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-36" r="7" fill="#c8231e" stroke="${INK}" stroke-width="2"/><text y="18" text-anchor="middle" font-family="Zilla" font-weight="700" font-size="42" fill="#2a1c16">IOU</text></g>`;
  s+=`<rect y="880" width="1920" height="200" fill="#2f4a68" stroke="${INK}" stroke-width="5"/>`;
  return SVG(s,GL('pw',[['0','#c6d6e0'],['1','#eef2f2']]));
};
SCENES.planeWindow=o=>{
  return SVG(`<rect width="1920" height="1080" fill="#cfc9bb"/>
   <g transform="translate(960 540)"><rect x="-430" y="-470" width="860" height="940" rx="400" fill="#bab3a3" stroke="${INK}" stroke-width="6"/>
    <clipPath id="pwc"><rect x="-370" y="-410" width="740" height="820" rx="350"/></clipPath>
    <g clip-path="url(#pwc)"><rect x="-400" y="-420" width="800" height="840" fill="#9fb4c0"/>
     <rect x="-400" y="-60" width="800" height="480" fill="#5F7E8C"/>
     <path d="M-260 40 C-180 -60 -60 -120 60 -110 C180 -100 260 -20 300 40 C200 70 -120 80 -260 40Z" fill="#6f7c58" stroke="#4a5a3a" stroke-width="3"/>
     <path d="M-100 -90 C-40 -120 40 -120 80 -100 L60 -70 C20 -80 -40 -80 -80 -70Z" fill="#5f6d66"/>
     ${[...Array(10)].map((_,i)=>`<rect x="${-200+i*30}" y="${0+(i%3)*8}" width="14" height="10" fill="#D9D3C4"/>`).join('')}
     <ellipse cx="-160" cy="-260" rx="220" ry="40" fill="#fff" opacity=".85"/><ellipse cx="160" cy="-320" rx="200" ry="36" fill="#fff" opacity=".8"/>
    </g><rect x="-370" y="-410" width="740" height="820" rx="350" fill="none" stroke="${INK}" stroke-width="5"/></g>`);
};
// ---------------------------------------------------------------- Sporting training pitch
SCENES.training=o=>{
  let s=`<rect width="1920" height="1080" fill="url(#ts)"/>
   <rect y="500" width="1920" height="580" fill="#4f8a4a"/>${[...Array(9)].map((_,i)=>`<rect x="${i*220}" y="500" width="110" height="580" fill="#5a9654"/>`).join('')}
   <path d="M0 520 H1920" stroke="#f2f2f2" stroke-width="6"/>
   <rect y="400" width="1920" height="100" fill="#3f4a46"/>${[...Array(30)].map((_,i)=>`<rect x="${i*66}" y="420" width="50" height="60" fill="#0b8a4f" opacity=".6"/>`).join('')}
   ${[200,1720].map(x=>`<path d="M${x} 500 V120" stroke="#3a3a3a" stroke-width="12"/><rect x="${x-60}" y="90" width="120" height="50" fill="#e9e6da" stroke="${INK}" stroke-width="4"/>`).join('')}`;
  s+=kid({x:1500,y:780,h:260,pose:'run',kit:'sporting',expr:'happy',hair:HK.boy2})+kid({x:420,y:800,h:270,pose:'stand',kit:'sporting',expr:'neutral',hair:HK.boy3});
  s+=kid({x:960,y:1000,h:440,pose:o.pose||'run',kit:'sporting',expr:o.expr||'determined'})+ball(1110,980,30,{noShadow:true});
  return SVG(s,GL('ts',[['0','#a9bcc4'],['1','#dfe4e0']]));
};
// ---------------------------------------------------------------- Lisbon, big and grey-blue
SCENES.lisbon=o=>{
  const R=R0(77); let b='';
  for(let i=0;i<60;i++){ const x=R()*2000-40, h=80+R()*240, w=60+R()*90, y=700-R()*140; b+=`<rect x="${x}" y="${y-h}" width="${w}" height="${h+400}" fill="${['#9aa8b6','#8796a6','#a9b4bf','#7d8b9a'][i%4]}" stroke="#56606c" stroke-width="2"/>
     ${[...Array(Math.floor(h/40))].map((_,k)=>`<rect x="${x+10}" y="${y-h+14+k*40}" width="${w-20}" height="12" fill="#5d6a78" opacity=".5"/>`).join('')}
     <path d="M${x-4} ${y-h} L${x+w/2} ${y-h-20} L${x+w+4} ${y-h}Z" fill="#a86a52" opacity=".7"/>`; }
  let s=`<rect width="1920" height="1080" fill="url(#lb)"/>
   <rect y="500" width="1920" height="140" fill="#7c94a8"/>
   <path d="M0 470 L600 470 M700 470 L1920 470" stroke="#5d6a78" stroke-width="0"/>
   <path d="M380 520 V300 M1100 520 V290 M380 300 Q740 470 1100 290" stroke="#b75a3e" stroke-width="12" fill="none"/>
   <path d="M120 470 H1700" stroke="#b75a3e" stroke-width="14"/>
   ${b}
   <rect y="900" width="1920" height="180" fill="#6c7886"/>`;
  s+=kid({x:960,y:1010,h:150,pose:'stand',kit:'plain',expr:'scared'});
  return SVG(s,GL('lb',[['0','#8ea2b6'],['1','#c9d3dc']]));
};
// ---------------------------------------------------------------- the boys laughing
SCENES.laugh=o=>{
  let s=`<rect width="1920" height="1080" fill="#8fa0ae"/>${[...Array(10)].map((_,i)=>`<rect x="${i*200}" y="0" width="100" height="1080" fill="#859667" opacity=".0"/>`).join('')}
   <rect y="760" width="1920" height="320" fill="#5f6e7a"/>`;
  const bub=(x,y,t,a,sc=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${sc})"><path d="M-130 -60 H130 Q160 -60 160 -30 V30 Q160 60 130 60 H-20 L-60 100 L-50 60 H-130 Q-160 60 -160 30 V-30 Q-160 -60 -130 -60Z" fill="#fbf8f1" stroke="${INK}" stroke-width="5"/>
     <text x="0" y="22" text-anchor="middle" font-family="Fred" font-weight="600" font-size="64" fill="#1b1411">${t}</text></g>`;
  s+=kid({x:380,y:980,h:400,kit:'sporting',expr:'laugh',hair:HK.boy2,pose:'point'})+kid({x:1560,y:980,h:410,kit:'sporting',expr:'laugh',hair:HK.boy3,pose:'point',flip:true});
  s+=kid({x:960,y:1010,h:460,kit:'sporting',expr:'worried',pose:'stand'});
  s+=bub(380,330,'HA HA',-8)+bub(1560,320,'HA HA',8)+bub(700,180,'HA!',-4,0.7)+bub(1230,170,'HA HA',5,0.8);
  s+=`<g transform="translate(1080 430) rotate(4)"><path d="M-110 -50 H110 Q130 -50 130 -30 V30 Q130 50 110 50 H40 L10 90 L14 50 H-110 Q-130 50 -130 30 V-30 Q-130 -50 -110 -50Z" fill="#fbf8f1" stroke="${INK}" stroke-width="4" stroke-dasharray="14 8"/><text x="0" y="18" text-anchor="middle" font-family="Fred" font-size="50" fill="#1b1411">uh... olá</text></g>`;
  return SVG(s);
};
// ---------------------------------------------------------------- the dorm: two beds
SCENES.dorm=o=>{
  const night=o.night;
  let s=`<rect width="1920" height="1080" fill="${night?'#2b3446':'#cdd2cf'}"/><rect y="780" width="1920" height="300" fill="${night?'#232a38':'#9a8f7e'}"/>
   <g transform="translate(960 140)"><rect x="-200" y="0" width="400" height="300" fill="${night?'#1a2236':'#a9c2d4'}" stroke="${INK}" stroke-width="5"/><path d="M0 0 V300 M-200 150 H200" stroke="${INK}" stroke-width="5"/>
    ${night?`<circle cx="-90" cy="70" r="26" fill="#e9e4d4" opacity=".8"/>`:''}</g>`;
  const bed=(x,flip)=>`<g transform="translate(${x} 700)"><rect x="-300" y="-40" width="600" height="160" rx="16" fill="#8a6a4a" stroke="${INK}" stroke-width="4"/>
     <rect x="-290" y="-70" width="580" height="80" rx="20" fill="${night?'#6d7a92':'#e8e4da'}" stroke="${INK}" stroke-width="4"/>
     <rect x="${flip?150:-280}" y="-110" width="130" height="60" rx="24" fill="#f4f1ea" stroke="${INK}" stroke-width="4"/>
     <rect x="-310" y="-170" width="30" height="300" fill="#7a5a3a" stroke="${INK}" stroke-width="4"/></g>`;
  if(!night){
    s+=bed(430,false)+bed(1490,true);
    const ring=o.ring??0;
    s+=`<g transform="translate(960 640) rotate(${ring*8})"><circle r="70" fill="#d23a2a" stroke="${INK}" stroke-width="5"/><circle r="54" fill="#fbf8f1" stroke="${INK}" stroke-width="3"/>
      <path d="M0 0 V-38 M0 0 L26 10" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="-50" cy="-60" r="22" fill="#d23a2a" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="-60" r="22" fill="#d23a2a" stroke="${INK}" stroke-width="4"/>
      <path d="M-100 -60 l-30 -20 M100 -60 l30 -20 M-110 0 h-40 M110 0 h40" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>
      <rect x="880" y="710" width="160" height="200" fill="#7a5a3a" stroke="${INK}" stroke-width="4"/>`;
    s+=kid({x:1500,y:1040,h:380,pose:'run',kit:'tee',expr:'scared',hair:HK.boy3,flip:true})+kid({x:1750,y:1050,h:390,pose:'run',kit:'tee',expr:'scared',flip:true});
    s+=`<rect x="1820" y="300" width="140" height="560" fill="#6b4a2e" stroke="${INK}" stroke-width="5"/>`;
  } else {
    s+=`<g transform="translate(960 760)"><rect x="-560" y="-60" width="1120" height="200" rx="20" fill="#5a4636" stroke="${INK}" stroke-width="5"/>
      <rect x="-540" y="-120" width="1080" height="110" rx="40" fill="#5d6a82" stroke="${INK}" stroke-width="5"/></g>`;
    s+=`<g transform="translate(560 560)">${face(0,0,120,{expr:'closed',hair:(cx,cy,r)=>HK.him(cx,cy,r),skin:'#c9a58a',skinS:'#a8876e',browTilt:1})}${tearDrops(0,0,120,1)}</g>`;
    s+=`<rect x="300" y="640" width="1300" height="120" rx="40" fill="#5d6a82" stroke="${INK}" stroke-width="5"/>`;
    s+=`<rect width="1920" height="1080" fill="#0b1226" opacity=".35"/>`;
  }
  return SVG(s);
};
// ---------------------------------------------------------------- map: Madeira <-> Lisbon / Texas
SCENES.map=o=>{
  let s=`<rect width="1920" height="1080" fill="#e8dfc8"/>${[...Array(20)].map((_,i)=>`<path d="M0 ${i*60} H1920" stroke="#d9ceb4" stroke-width="2"/><path d="M${i*100} 0 V1080" stroke="#d9ceb4" stroke-width="2"/>`).join('')}
   <rect width="1920" height="1080" fill="#9fb6c0" opacity=".55"/>`;
  if((o.kind||'pt')==='pt'){
    s+=`<path d="M1280 80 C1320 200 1300 300 1340 420 C1360 520 1300 600 1330 700 C1350 780 1380 860 1360 1000 L1920 1000 V80Z" fill="#e8dfc8" stroke="#7a6a50" stroke-width="4"/>
      <text x="1450" y="330" font-family="Zilla" font-weight="700" font-size="60" fill="#7a6a50" letter-spacing="6">PORTUGAL</text>
      <circle cx="1345" cy="560" r="14" fill="#c8231e" stroke="${INK}" stroke-width="3"/><text x="1380" y="575" font-family="Inter" font-weight="800" font-size="34" fill="${INK}">LISBON</text>
      <path d="M380 860 C420 840 470 835 520 850 C540 860 520 875 480 876 C430 878 390 874 380 860Z" fill="#e8dfc8" stroke="#7a6a50" stroke-width="4"/>
      <circle cx="470" cy="858" r="12" fill="#c8231e" stroke="${INK}" stroke-width="3"/><text x="380" y="930" font-family="Inter" font-weight="800" font-size="34" fill="${INK}">MADEIRA</text>
      <path d="M480 840 Q900 500 1335 560" stroke="${INK}" stroke-width="6" stroke-dasharray="20 14" fill="none"/>`;
    const p=o.p??0.5, dir=o.dir||1; const t=dir>0?p:1-p;
    const x=(1-t)*(1-t)*480+2*(1-t)*t*900+t*t*1335, y=(1-t)*(1-t)*840+2*(1-t)*t*500+t*t*560;
    s+=`<g transform="translate(${x} ${y}) rotate(${dir>0?-20:200}) scale(1.3)"><path d="M-40 0 C-20 -6 30 -6 44 -2 C50 0 50 4 44 6 C30 8 -20 8 -40 4Z M0 -2 L-20 -34 L-8 -34 L16 -2Z M0 6 L-12 30 L-2 30 L14 6Z" fill="#2b2f36"/></g>`;
  } else {
    s+=`<path d="M200 100 H1700 L1720 400 C1600 420 1500 520 1400 700 C1300 820 1180 900 1100 1000 L980 1000 C900 860 780 760 600 720 L420 620 L300 520 L200 400Z" fill="#e8dfc8" stroke="#7a6a50" stroke-width="4"/>
      <path d="M600 400 H1100 V560 L1250 600 L1300 760 L1150 860 L1020 960 L900 800 L760 720 L620 640Z" fill="#ddd0b0" stroke="#7a6a50" stroke-width="4"/>
      <text x="840" y="560" font-family="Zilla" font-weight="700" font-size="56" fill="#7a6a50" letter-spacing="6">TEXAS</text>
      <g transform="translate(1080 660)"><ellipse cx="0" cy="6" rx="22" ry="7" fill="#000" opacity=".35"/><path d="M0 0 C-30 -40 -38 -60 -38 -78 A38 38 0 1 1 38 -78 C38 -60 30 -40 0 0Z" fill="#c8231e" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-80" r="14" fill="#fbf8f1"/></g>
      <text x="1130" y="690" font-family="Inter" font-weight="800" font-size="36" fill="${INK}">ARLINGTON</text>`;
  }
  return SVG(s);
};
// ---------------------------------------------------------------- classroom, chair in the air
SCENES.classroom=o=>{
  let s=`<rect width="1920" height="1080" fill="#d8d0b8"/><rect y="760" width="1920" height="320" fill="#a08a6a"/>
   <rect x="380" y="120" width="1160" height="420" fill="#2f4a3e" stroke="#6b4a2e" stroke-width="20"/>
   <path d="M460 220 h300 M460 290 h420 M460 360 h260" stroke="#e8e4da" stroke-width="8" opacity=".6"/>
   ${[0,1,2].map(i=>`<g transform="translate(${360+i*600} 820)"><rect x="-140" y="-30" width="280" height="30" fill="#8a6a4a" stroke="${INK}" stroke-width="4"/><path d="M-120 0 v150 M120 0 v150" stroke="${INK}" stroke-width="8"/></g>`).join('')}
   <g transform="translate(1100 420) rotate(-28)"><rect x="-90" y="-20" width="180" height="24" fill="#a0784e" stroke="${INK}" stroke-width="4"/><rect x="-90" y="-150" width="24" height="140" fill="#a0784e" stroke="${INK}" stroke-width="4"/><rect x="66" y="-150" width="24" height="140" fill="#a0784e" stroke="${INK}" stroke-width="4"/><rect x="-90" y="-150" width="180" height="40" fill="#a0784e" stroke="${INK}" stroke-width="4"/><path d="M-80 4 v120 M80 4 v120" stroke="${INK}" stroke-width="10"/></g>
   ${[...Array(5)].map((_,i)=>`<path d="M${880-i*30} ${560+i*20} q-40 -20 -80 0" stroke="${INK}" stroke-width="5" fill="none" opacity=".6"/>`).join('')}`;
  s+=kid({x:620,y:1010,h:440,pose:'armsOut',kit:'tee',expr:'determined'});
  return SVG(s);
};
// ---------------------------------------------------------------- night alley and the back door
SCENES.alley=o=>{
  const mode=o.mode||'door';
  let s=`<rect width="1920" height="1080" fill="#151a26"/>
   <rect x="0" y="0" width="1920" height="820" fill="#232a3a"/>${[...Array(14)].map((_,j)=>[...Array(16)].map((_,i)=>`<rect x="${i*130-(j%2)*65}" y="${j*60}" width="120" height="52" fill="#283044" stroke="#1a2030" stroke-width="3"/>`).join('')).join('')}
   <rect y="820" width="1920" height="260" fill="#1c2130"/>
   <polygon points="760,820 1160,820 1500,1080 420,1080" fill="#f7c873" opacity=".22"/>
   <g transform="translate(960 300)"><rect x="-200" y="0" width="400" height="520" fill="#f8d68a" stroke="${INK}" stroke-width="6"/><rect x="-200" y="0" width="400" height="520" fill="url(#door)"/>
    <rect x="-260" y="-70" width="520" height="60" fill="#b23a2a" stroke="${INK}" stroke-width="5"/>
    <rect x="-120" y="-200" width="240" height="90" rx="10" fill="#2a2a2a" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="-155" r="28" fill="#f2c230"/></g>
   ${[[300,740],[1600,760]].map(([x,y])=>`<g transform="translate(${x} ${y})"><rect x="-70" y="-110" width="140" height="190" rx="10" fill="#3a4a3a" stroke="${INK}" stroke-width="4"/><rect x="-80" y="-130" width="160" height="34" fill="#2e3a2e" stroke="${INK}" stroke-width="4"/></g>`).join('')}`;
  if(mode!=='door'){
    s+=kid({x:620,y:1060,h:400,pose:'stand',kit:'tee',expr:'worried',hair:HK.boy2})+kid({x:820,y:1070,h:420,pose:'hold',kit:'tee',expr:'wonder'})+kid({x:1290,y:1060,h:390,pose:'stand',kit:'tee',expr:'worried',hair:HK.boy3});
    s+=family('edna',1060,830,{scale:0.92,expr:'happy'});
    s+=`<g transform="translate(960 820) rotate(-6)"><path d="M-55 -70 h110 l10 140 h-130Z" fill="#c9a77a" stroke="${INK}" stroke-width="4"/><path d="M-50 -70 l10 -20 h80 l10 20" fill="#b8956a" stroke="${INK}" stroke-width="3"/><path d="M-30 -20 q30 20 60 0" stroke="#8a6a4a" stroke-width="5" fill="none"/></g>`;
  }
  s+=`<rect width="1920" height="1080" fill="url(#avig)"/>`;
  return SVG(s,GL('door',[['0','#fff3c4'],['1','#f2b860']])+RG('avig',[['0.3','#000',0],['1','#000',.6]]));
};
// ---------------------------------------------------------------- the heart
SCENES.ecg=o=>{
  const ph=o.ph??0, calm=o.calm, bg=o.bg||'#0a0c10';
  let d='M0 540'; const step=calm?380:150;
  for(let x=-step+((ph*step)%step);x<2000;x+=step){ d+=` L${x+step*0.35} 540 L${x+step*0.42} ${calm?500:470} L${x+step*0.47} 540 L${x+step*0.52} ${calm?380:250} L${x+step*0.58} ${calm?640:720} L${x+step*0.64} 540 L${x+step} 540`; }
  return SVG(`<rect width="1920" height="1080" fill="${bg}"/>${[...Array(30)].map((_,i)=>`<path d="M${i*70} 0 V1080" stroke="#13321f" stroke-width="2"/><path d="M0 ${i*70} H1920" stroke="#13321f" stroke-width="2"/>`).join('')}
   <path d="${d}" stroke="#3dff8a" stroke-width="16" fill="none" opacity=".25"/><path d="${d}" stroke="#7dffb0" stroke-width="6" fill="none" stroke-linejoin="round"/>`);
};
function heartShape(x,y,s,col='#d8343a'){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 30 C-60 -10 -70 -60 -40 -80 C-20 -94 0 -80 0 -60 C0 -80 20 -94 40 -80 C70 -60 60 -10 0 30Z" fill="${col}" stroke="${INK}" stroke-width="${4/s}"/><path d="M-36 -64 q-10 10 -8 26" stroke="#fff" stroke-width="${6/s}" opacity=".5" fill="none" stroke-linecap="round"/></g>`;}
SCENES.bench15=o=>{
  const beat=o.beat??0;
  let s=`<rect width="1920" height="1080" fill="#cdd6d0"/><rect y="700" width="1920" height="380" fill="#5a9654"/><rect y="600" width="1920" height="100" fill="#3f4a46"/>
   <g transform="translate(960 830)"><rect x="-500" y="-30" width="1000" height="40" fill="#8a6a4a" stroke="${INK}" stroke-width="4"/><path d="M-440 10 v120 M440 10 v120" stroke="${INK}" stroke-width="12"/></g>`;
  s+=kid({x:960,y:1000,h:560,pose:'sit',kit:'sporting',expr:'scared'});
  s+=heartShape(1260,560,0.9+beat*0.3);
  s+=`<g opacity="${beat}">${[0,1,2].map(i=>`<path d="M${1380+i*28} ${520-i*10} q20 -20 0 -40" stroke="#d8343a" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('')}</g>`;
  return SVG(s);
};
SCENES.doctor=o=>{
  let s=`<rect width="1920" height="1080" fill="#e4e8e6"/><rect y="760" width="1920" height="320" fill="#b9c2c0"/>
   <rect x="1260" y="160" width="420" height="300" fill="#bcd2de" stroke="${INK}" stroke-width="6"/><path d="M1470 160 V460 M1260 310 H1680" stroke="${INK}" stroke-width="6"/>
   <rect x="160" y="620" width="900" height="50" fill="#8a6a4a" stroke="${INK}" stroke-width="5"/>`;
  s+=man({hx:1300,hy:430,u:66,kit:'tee',arms:'holdOut',expr:'sad',crop:true,hair:'grey',skin:SKIN.pale,skinS:SKIN.paleS,rim:false}).replace(/#f1efe9/g,'#f6f7f5');
  s+=`<g transform="translate(1440 650) rotate(8)"><rect x="-80" y="-110" width="160" height="220" rx="8" fill="#8a6a4a" stroke="${INK}" stroke-width="4"/><rect x="-66" y="-90" width="132" height="190" fill="#fbf8f1" stroke="${INK}" stroke-width="3"/>${heartShape(0,-10,0.5)}<path d="M-50 60 h100 M-50 80 h70" stroke="#888" stroke-width="5"/></g>`;
  s+=kid({x:560,y:1020,h:520,pose:'sit',kit:'sporting',expr:'worried'});
  return SVG(s);
};
SCENES.heartDiagram=o=>{
  return SVG(`<rect width="1920" height="1080" fill="#101418"/>${[...Array(30)].map((_,i)=>`<path d="M${i*70} 0 V1080" stroke="#1a2228" stroke-width="2"/><path d="M0 ${i*70} H1920" stroke="#1a2228" stroke-width="2"/>`).join('')}
   ${heartShape(960,620,6.2,'#c8474a')}
   <path d="M760 220 L905 455" stroke="#7dffb0" stroke-width="8" stroke-dasharray="18 10"/>
   <circle cx="910" cy="462" r="${18+(o.glow??0)*14}" fill="#7dffb0" opacity=".35"/><circle cx="910" cy="462" r="12" fill="#eafff2"/>
   <rect x="700" y="150" width="130" height="80" rx="16" fill="#5a6470" stroke="#9aa4ae" stroke-width="4" transform="rotate(58 765 190)"/>`);
};
SCENES.clock=o=>{
  const h=o.h??9, m=o.m??0; const ha=(h%12+m/60)*30, ma=m*6;
  return SVG(`<rect width="1920" height="1080" fill="#d8dcd8"/>
   <g transform="translate(960 540)"><circle r="340" fill="#000" opacity=".2" transform="translate(16 18)"/><circle r="340" fill="#fbf8f1" stroke="${INK}" stroke-width="12"/>
    ${[...Array(12)].map((_,i)=>`<path d="M0 -300 V-260" stroke="${INK}" stroke-width="12" transform="rotate(${i*30})"/>`).join('')}
    <path d="M0 0 V-170" stroke="${INK}" stroke-width="22" stroke-linecap="round" transform="rotate(${ha})"/><path d="M0 0 V-260" stroke="${INK}" stroke-width="12" stroke-linecap="round" transform="rotate(${ma})"/>
    <circle r="22" fill="#c8231e" stroke="${INK}" stroke-width="5"/></g>
   ${h<12?`<circle cx="1640" cy="240" r="90" fill="#f7d36a" stroke="${INK}" stroke-width="5"/>`:`<circle cx="1640" cy="300" r="90" fill="#f0a35a" stroke="${INK}" stroke-width="5"/>`}`);
};
