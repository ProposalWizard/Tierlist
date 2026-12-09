// =====================================================================
// PLACES 2 + PROPS — the adult years. SCENES.stage({bg, bgo, items}) composes a background with items.
// items: [name, opts] — name is a key of ITEMS. Order = drawing order (back to front).
// =====================================================================
const BG={}, ITEMS={};
function crowd(y0,y1,cols,seed=3,dens=1,size=14){
  const R=R0(seed); let s='';
  const rows=Math.floor((y1-y0)/(size*1.5));
  for(let j=0;j<rows;j++){ const y=y0+j*size*1.5; const n=Math.floor(1920/(size*1.6)*dens);
    for(let i=0;i<n;i++){ const x=(i+R()*0.6)*1920/n; const c=cols[Math.floor(R()*cols.length)];
      s+=`<circle cx="${x.toFixed(0)}" cy="${(y+R()*4).toFixed(0)}" r="${(size*0.55).toFixed(1)}" fill="${c}"/><rect x="${(x-size*0.6).toFixed(0)}" y="${(y+size*0.45).toFixed(0)}" width="${(size*1.2).toFixed(0)}" height="${size}" fill="${c}" opacity=".85"/>`; } }
  return s;
}
function floodlight(x,y,s=1,on=true){
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V420" stroke="#2a2e36" stroke-width="16"/><rect x="-90" y="-70" width="180" height="90" fill="#2a2e36" stroke="#111" stroke-width="4"/>
   ${[...Array(8)].map((_,i)=>`<circle cx="${-66+(i%4)*44}" cy="${-46+Math.floor(i/4)*44}" r="16" fill="${on?'#fffbe8':'#666'}"/>`).join('')}
   ${on?`<circle cx="0" cy="-25" r="260" fill="url(#fl)" opacity=".7"/>`:''}</g>`;
}
BG.stadium=(o={})=>{
  const night=o.night!==false, cols=o.crowd||['#c8202a','#e8e4da','#2a2a2a'];
  const sky=night?(o.sky||['#0d1424','#24304a']):['#9fb8cc','#dbe4ea'];
  let s=`<rect width="1920" height="1080" fill="url(#sky1)"/>
   ${night?[...Array(40)].map((_,i)=>`<circle cx="${(i*197)%1920}" cy="${(i*61)%260}" r="2" fill="#fff" opacity=".5"/>`).join(''):''}
   ${floodlight(170,120,0.9,night)}${floodlight(1750,120,0.9,night)}
   <path d="M-20 260 L1940 230 V640 H-20Z" fill="${o.roof||'#2c3240'}"/>
   <g>${crowd(270,470,cols,o.seed||3,1,13)}</g>
   <rect y="470" width="1920" height="22" fill="${o.tier||'#3a4152'}"/>
   <g>${crowd(492,640,cols,(o.seed||3)+1,1,16)}</g>
   <rect y="640" width="1920" height="44" fill="${o.boards||'#1a1e26'}"/>${[...Array(8)].map((_,i)=>`<rect x="${i*240+16}" y="648" width="200" height="28" rx="4" fill="${o.boardCol||'#e9e6da'}" opacity=".18"/>`).join('')}
   <rect y="684" width="1920" height="396" fill="${o.grass||'#3f8a44'}"/>
   ${[...Array(7)].map((_,i)=>`<path d="M${-200+i*360} 684 L${-700+i*520} 1080 L${-440+i*520} 1080 L${-20+i*360} 684Z" fill="#000" opacity=".08"/>`).join('')}
   <path d="M0 720 H1920" stroke="#e8f0e6" stroke-width="5" opacity=".75"/>`;
  if(o.rain) s+=`<g opacity=".55">${[...Array(140)].map((_,i)=>{const x=(i*137+(o.ph||0)*90)%1960-20, y=((i*91)+(o.ph||0)*400)%1080; return `<path d="M${x} ${y} l-14 46" stroke="#cfe0ee" stroke-width="2.5"/>`}).join('')}</g>`;
  if(o.mist!==false&&night) s+=`<rect width="1920" height="1080" fill="url(#haze)"/>`;
  return s;
};
BG.tunnel=(o={})=>{
  let s=`<rect width="1920" height="1080" fill="#1d2027"/>`;
  for(let i=0;i<9;i++){ const k=i/9, w=1920*(1-k*0.85), h=1080*(1-k*0.8), x=(1920-w)/2, y=(1080-h)/2-k*60;
    s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${60*(1-k)}" fill="none" stroke="${i%2?'#2c303a':'#343945'}" stroke-width="${40*(1-k)+4}"/>`; }
  s+=`<rect x="860" y="380" width="200" height="200" fill="url(#tend)"/>
    <path d="M300 1080 L860 580 H1060 L1620 1080Z" fill="#2a2e36"/>${[...Array(8)].map((_,i)=>`<path d="M${300+i*0} ${1080} L860 580" stroke="#000" opacity="0"/>`).join('')}
    ${[...Array(6)].map((_,i)=>`<rect x="${880-i*0}" y="${120+i*0}" width="160" height="14" rx="7" fill="#fdf6d8" opacity="${0.9-i*0.12}" transform="translate(0 ${i*45}) scale(1 1)"/>`).join('')}`;
  return s;
};
BG.dressing=(o={})=>{
  const c=o.col||'#7a1d1a';
  let s=`<rect width="1920" height="1080" fill="#3a3f48"/><rect y="0" width="1920" height="700" fill="${c}" opacity=".55"/>
   ${[...Array(8)].map((_,i)=>`<g transform="translate(${130+i*240} 160)"><rect x="-100" y="0" width="200" height="480" fill="#2b2f37" stroke="#111" stroke-width="4"/><rect x="-80" y="40" width="160" height="200" rx="8" fill="${o.shirt||'#c8202a'}" stroke="#111" stroke-width="3"/><path d="M-100 0 h200" stroke="#555" stroke-width="10"/><text x="0" y="170" text-anchor="middle" font-family="Inter" font-weight="900" font-size="80" fill="#f4f1ea" opacity=".9">${[4,9,10,11,14,17,18,21][i]}</text></g>`).join('')}
   <rect y="640" width="1920" height="70" fill="#5a4636" stroke="#111" stroke-width="4"/>
   <rect y="710" width="1920" height="370" fill="#2a2d33"/>${[...Array(12)].map((_,i)=>`<path d="M${i*170} 710 L${i*190-100} 1080" stroke="#22252b" stroke-width="6"/>`).join('')}`;
  return s;
};
BG.corridor=(o={})=>{
  let s=`<rect width="1920" height="1080" fill="#3b2f2a"/>
   <path d="M0 0 L760 380 V720 L0 1080Z" fill="#5a3f34"/><path d="M1920 0 L1160 380 V720 L1920 1080Z" fill="#4e362c"/>
   <path d="M0 0 H1920 L1160 380 H760Z" fill="#2a2220"/><path d="M0 1080 H1920 L1160 720 H760Z" fill="#6a2e2a"/>
   ${[...Array(6)].map((_,i)=>`<path d="M${960-80-i*140} ${720+i*60} H${960+80+i*140}" stroke="#5a2420" stroke-width="6" opacity=".6"/>`).join('')}
   <rect x="760" y="380" width="400" height="340" fill="#1e1816"/>
   ${[0,1,2].map(i=>`<ellipse cx="960" cy="${40+i*120}" rx="${50-i*12}" ry="${14-i*3}" fill="#ffe7b0" opacity=".8"/>`).join('')}
   <g transform="translate(1300 140)"><path d="M0 0 L300 -110 V1050 L0 850Z" fill="#7a4a30" stroke="${INK}" stroke-width="5"/><path d="M40 20 L260 -60 V980 L40 830Z" fill="none" stroke="#5a3420" stroke-width="5"/>
    <path d="M50 470 l40 -14" stroke="#d9b45a" stroke-width="14" stroke-linecap="round"/><text x="150" y="80" font-family="Inter" font-weight="800" font-size="36" fill="#d9b45a" transform="skewY(-20)">712</text></g>
   <rect width="1920" height="1080" fill="url(#cv)"/>`;
  return s;
};
BG.studio=(o={})=>`<rect width="1920" height="1080" fill="#14161c"/><rect width="1920" height="1080" fill="url(#st)"/>
   ${[0,1,2,3,4,5,6].map(i=>`<rect x="${i*290}" y="80" width="200" height="420" fill="#1d2230" stroke="#2c3346" stroke-width="4"/>`).join('')}
   <ellipse cx="960" cy="930" rx="900" ry="150" fill="#232838"/>
   ${[300,1620].map(x=>`<g transform="translate(${x} 160)"><path d="M0 0 V200" stroke="#444" stroke-width="10"/><rect x="-60" y="-50" width="120" height="70" rx="10" fill="#333" stroke="#111" stroke-width="4"/><circle cy="-15" r="26" fill="#fffbe8"/></g>`).join('')}`;
BG.court=(o={})=>`<rect width="1920" height="1080" fill="#cfc6b6"/>
   ${[...Array(12)].map((_,i)=>`<rect x="${i*170}" y="0" width="150" height="620" fill="#b9ad98" opacity=".5"/>`).join('')}
   <rect x="360" y="330" width="1200" height="260" fill="#6b4a2e" stroke="${INK}" stroke-width="6"/><rect x="340" y="300" width="1240" height="40" fill="#7a5638" stroke="${INK}" stroke-width="5"/>
   ${[600,960,1320].map(x=>`<g transform="translate(${x} 250)"><rect x="-60" y="-90" width="120" height="160" rx="10" fill="#4a2e1a" stroke="${INK}" stroke-width="4"/></g>`).join('')}
   <g transform="translate(960 120)"><circle r="60" fill="#e0c060" stroke="${INK}" stroke-width="5"/><path d="M-30 10 L0 -30 L30 10Z M0 -30 V40 M-40 40 H40" stroke="${INK}" stroke-width="5" fill="none"/></g>
   <rect y="590" width="1920" height="490" fill="#8a7a62"/>${[...Array(4)].map((_,i)=>`<rect x="${160+i*440}" y="760" width="360" height="40" fill="#6b4a2e" stroke="${INK}" stroke-width="4"/>`).join('')}`;
BG.londonWindow=(o={})=>{
  let s=`<rect width="1920" height="1080" fill="#0f1420"/>
   <rect x="160" y="80" width="1600" height="1000" fill="#3a3f4a" stroke="#111" stroke-width="6"/>
   ${[...Array(4)].map((_,j)=>[...Array(5)].map((_,i)=>`<rect x="${240+i*310}" y="${140+j*240}" width="220" height="170" fill="${i===2&&j===1?'#f3d590':'#1a2030'}" stroke="#111" stroke-width="5"/>`).join('')).join('')}
   <rect x="860" y="380" width="200" height="140" fill="#f8e2a8" opacity=".5"/>
   <g opacity=".7">${[...Array(160)].map((_,i)=>{const x=(i*131+(o.ph||0)*70)%1940, y=(i*77+(o.ph||0)*500)%1080; return `<path d="M${x} ${y} l-10 40" stroke="#9fb4cc" stroke-width="2.4"/>`}).join('')}</g>`;
  return s;
};
BG.moscow=(o={})=>{
  let s=`<rect width="1920" height="1080" fill="url(#ms)"/>${[...Array(50)].map((_,i)=>`<circle cx="${(i*173)%1920}" cy="${(i*47)%400}" r="2" fill="#fff" opacity=".6"/>`).join('')}
   <circle cx="1560" cy="180" r="50" fill="#e9e4d4" opacity=".85"/>`;
  const dome=(x,w,h,c)=>`<rect x="${x-w*0.4}" y="${720-h}" width="${w*0.8}" height="${h}" fill="#20242e"/><path d="M${x-w*0.55} ${720-h} C${x-w*0.6} ${720-h-w*0.9} ${x} ${720-h-w*1.2} ${x} ${720-h-w*1.5} C${x} ${720-h-w*1.2} ${x+w*0.6} ${720-h-w*0.9} ${x+w*0.55} ${720-h}Z" fill="${c}"/><path d="M${x} ${720-h-w*1.5} v-40" stroke="#d9b45a" stroke-width="5"/>`;
  s+=[[300,90,200,'#2a3040'],[520,120,260,'#2c3344'],[760,140,320,'#323a4e'],[980,100,240,'#2a3040'],[1200,160,380,'#343c52'],[1430,110,250,'#2a3040'],[1650,90,180,'#2c3344']].map(a=>dome(...a)).join('');
  s+=`<rect y="720" width="1920" height="360" fill="#141821"/>${[...Array(40)].map((_,i)=>`<rect x="${(i*97)%1900}" y="${740+(i*53)%300}" width="10" height="14" fill="#f3d590" opacity=".6"/>`).join('')}`;
  return s;
};
BG.room=(o={})=>`<rect width="1920" height="1080" fill="${o.wall||'#d9d0c0'}"/><rect y="780" width="1920" height="300" fill="${o.floor||'#8a7a62'}"/><path d="M0 780 H1920" stroke="${INK}" stroke-width="4"/>
   ${o.window!==false?`<rect x="1300" y="140" width="420" height="380" fill="${o.view||'#bcd2de'}" stroke="${INK}" stroke-width="8"/><path d="M1510 140 V520 M1300 330 H1720" stroke="${INK}" stroke-width="6"/>`:''}`;
BG.black=(o={})=>`<rect width="1920" height="1080" fill="${o.col||'#050505'}"/>`;
BG.white=(o={})=>`<rect width="1920" height="1080" fill="url(#wl)"/>`;
BG.desk=(o={})=>`<rect width="1920" height="1080" fill="${o.col||'#4a3a2e'}"/>${[...Array(12)].map((_,i)=>`<path d="M0 ${90*i+30} C600 ${90*i+10} 1300 ${90*i+50} 1920 ${90*i+20}" stroke="#3d3026" stroke-width="10" fill="none"/>`).join('')}<rect width="1920" height="1080" fill="url(#dl2)"/>`;
BG.trainEmpty=(o={})=>`<rect width="1920" height="1080" fill="url(#ge)"/><rect y="520" width="1920" height="560" fill="#5c7d58"/>${[...Array(9)].map((_,i)=>`<rect x="${i*220}" y="520" width="110" height="560" fill="#66885f"/>`).join('')}
   <path d="M0 540 H1920" stroke="#eee" stroke-width="5"/><path d="M100 520 C500 470 1400 480 1820 520" stroke="#7a8a7a" stroke-width="0"/>
   ${[...Array(14)].map((_,i)=>`<path d="M${i*150} 520 V${380+(i%3)*20}" stroke="#4a5a4a" stroke-width="40" stroke-linecap="round"/>`).join('')}
   ${[...Array(9)].map((_,i)=>`<path d="M${200+i*180} 700 l-16 34 h32Z" fill="#f08a2a"/>`).join('')}`;
BG.coach=(o={})=>`<rect width="1920" height="1080" fill="#20252e"/>
   <path d="M0 120 H1920 V200 H0Z" fill="#2c323e"/>${[...Array(4)].map((_,i)=>`<rect x="${80+i*470}" y="220" width="420" height="260" rx="30" fill="#3a4a5e" stroke="#111" stroke-width="6"/>`).join('')}
   ${[...Array(3)].map((_,j)=>[0,1].map(k=>`<g transform="translate(${360+k*1200} ${560+j*0})"><rect x="-180" y="-180" width="360" height="460" rx="50" fill="${o.seat||'#a01d1a'}" stroke="#111" stroke-width="6"/><rect x="-160" y="-170" width="320" height="110" rx="34" fill="#d8d4ca" stroke="#111" stroke-width="4"/></g>`).join('')).join('')}
   <g transform="translate(960 600)"><rect x="-220" y="-220" width="440" height="560" rx="60" fill="${o.seat||'#a01d1a'}" stroke="#111" stroke-width="7"/><rect x="-200" y="-205" width="400" height="130" rx="40" fill="#d8d4ca" stroke="#111" stroke-width="5"/><rect x="-200" y="200" width="400" height="140" rx="20" fill="#7a1614" stroke="#111" stroke-width="5"/></g>`;
BG.sea=(o={})=>`<rect width="1920" height="1080" fill="url(#sw)"/><rect y="560" width="1920" height="520" fill="#6a9ab0"/>${[...Array(26)].map((_,i)=>`<path d="M${(i*263)%1920} ${600+(i*41)%400} h${80+(i%4)*30}" stroke="#d8ecf2" stroke-width="5" opacity=".6"/>`).join('')}<circle cx="1500" cy="470" r="120" fill="#ffd9a0" opacity=".9"/><rect y="880" width="1920" height="200" fill="#e8d2a8"/>`;
BG.desert=(o={})=>BG.stadium(Object.assign({crowd:['#ffd100','#004c97','#f4f1ea','#ffd100'],sky:['#1b1a3a','#7a4a5a'],roof:'#2a2240',tier:'#3a3052',grass:'#4a8a44'},o));
BG.paper=(o={})=>`<rect width="1920" height="1080" fill="#3a332c"/><rect width="1920" height="1080" fill="url(#dl2)"/>`;
// ---------------------------------------------------------------- items
ITEMS.cr=o=>cr(o); ITEMS.man=o=>man(o); ITEMS.kid=o=>kid(o); ITEMS.fam=o=>family(o.who,o.x,o.y,o);
ITEMS.ball=o=>ball(o.x,o.y,o.r||24,{noShadow:true,rot:o.rot||0});
ITEMS.goal=o=>{ const x=o.x,y=o.y,w=o.w||700,h=o.h||260,b=o.bulge||0;
  return `<g><path d="M${x-w/2} ${y} V${y-h} H${x+w/2} V${y}" fill="none" stroke="#f4f4f2" stroke-width="14"/>
   <g opacity=".55">${[...Array(14)].map((_,i)=>`<path d="M${x-w/2+i*w/13} ${y-h} Q${x-w/2+i*w/13+(i>4&&i<10?0:0)} ${y-h/2+b*30} ${x-w/2+i*w/13} ${y+b*20}" stroke="#e6e6e6" stroke-width="3" fill="none"/>`).join('')}
   ${[...Array(7)].map((_,j)=>`<path d="M${x-w/2} ${y-h+j*h/6} Q${x} ${y-h+j*h/6+b*60*Math.sin(j/6*Math.PI)} ${x+w/2} ${y-h+j*h/6}" stroke="#e6e6e6" stroke-width="3" fill="none"/>`).join('')}</g></g>`; };
ITEMS.cup=o=>{ const c=o.col||'#d9dde2', s=o.s||1; // a generic big-eared trophy
  return `<g transform="translate(${o.x} ${o.y}) scale(${s})"><path d="M-70 -200 H70 C70 -100 40 -50 14 -30 V40 H-14 V-30 C-40 -50 -70 -100 -70 -200Z" fill="${c}" stroke="${INK}" stroke-width="5"/>
   <path d="M-70 -180 C-140 -180 -140 -80 -30 -60 M70 -180 C140 -180 140 -80 30 -60" fill="none" stroke="${INK}" stroke-width="16"/><path d="M-70 -180 C-140 -180 -140 -80 -30 -60 M70 -180 C140 -180 140 -80 30 -60" fill="none" stroke="${c}" stroke-width="9"/>
   <path d="M-60 40 H60 L74 100 H-74Z" fill="${o.base||'#2a2a2a'}" stroke="${INK}" stroke-width="5"/><path d="M-40 -190 C-40 -120 -20 -80 0 -60" stroke="#fff" stroke-width="10" opacity=".55" fill="none" stroke-linecap="round"/></g>`;};
ITEMS.goldBall=o=>{ const s=o.s||1; return `<g transform="translate(${o.x} ${o.y}) scale(${s})"><path d="M-50 100 H50 L70 160 H-70Z" fill="#2a2420" stroke="${INK}" stroke-width="5"/><path d="M-26 60 H26 L40 100 H-40Z" fill="#b8902a" stroke="${INK}" stroke-width="4"/>
   <circle cy="-10" r="76" fill="url(#gold)" stroke="${INK}" stroke-width="5"/><path d="M-50 -40 C-30 -70 10 -80 30 -70" stroke="#fff6cc" stroke-width="10" fill="none" opacity=".8" stroke-linecap="round"/>
   <path d="M-70 0 C-30 20 30 20 70 0 M0 -86 C-30 -40 -30 40 0 66 M0 -86 C30 -40 30 40 0 66" stroke="#8a6a1a" stroke-width="3" fill="none" opacity=".6"/></g>`;};
ITEMS.redCard=o=>`<g transform="translate(${o.x} ${o.y}) rotate(${o.rot||-8})">${hand(0,40,3.2,0,SKIN.pale,SKIN.paleS)}<rect x="-50" y="-170" width="100" height="150" rx="8" fill="${o.col||'#d8261e'}" stroke="${INK}" stroke-width="5"/></g>`;
ITEMS.board=o=>`<g transform="translate(${o.x} ${o.y})"><rect x="-150" y="-90" width="300" height="180" rx="14" fill="#1a1a1a" stroke="${INK}" stroke-width="6"/>
   <text x="-60" y="40" text-anchor="middle" font-family="Inter" font-weight="900" font-size="110" fill="#ff3a2a">${o.out||'18'}</text><text x="70" y="40" text-anchor="middle" font-family="Inter" font-weight="900" font-size="110" fill="#3aff6a">${o.in||'7'}</text>
   <rect x="-20" y="90" width="40" height="160" fill="#333" stroke="${INK}" stroke-width="4"/></g>`;
ITEMS.contract=o=>`<g transform="translate(${o.x} ${o.y}) rotate(${o.rot||-3})"><rect x="-300" y="-380" width="600" height="760" fill="#000" opacity=".3" transform="translate(16 16)"/><rect x="-300" y="-380" width="600" height="760" fill="${o.col||'#f6f2e6'}" stroke="${INK}" stroke-width="5"/>
   <rect x="-220" y="-320" width="440" height="40" fill="${o.head||'#c8202a'}"/>${[...Array(10)].map((_,i)=>`<path d="M-230 ${-220+i*46} h${i%3===2?300:460}" stroke="#a49a86" stroke-width="10"/>`).join('')}
   <path d="M-40 300 C0 260 40 330 80 280 C110 250 140 300 200 290" stroke="#1b2a6a" stroke-width="6" fill="none" opacity="${o.signed?1:0}"/><path d="M-60 320 h280" stroke="${INK}" stroke-width="4"/></g>`;
ITEMS.pen=o=>`<g transform="translate(${o.x} ${o.y}) rotate(${o.rot||35})"><rect x="-14" y="-200" width="28" height="300" rx="12" fill="${o.col||'#1a1a1a'}" stroke="${INK}" stroke-width="4"/><path d="M-14 100 L0 150 L14 100Z" fill="#d9b45a" stroke="${INK}" stroke-width="3"/></g>`;
ITEMS.shirt=o=>{ const k=KIT[o.kit||'united'], s=o.s||1;
  const d='M-170 -230 L-60 -260 Q0 -220 60 -260 L170 -230 L280 -100 L200 -30 L160 -80 L160 260 L-160 260 L-160 -80 L-200 -30 L-280 -100Z';
  return `<g transform="translate(${o.x} ${o.y}) scale(${s}) rotate(${o.rot||0})" opacity="${o.op??1}">${o.hanger?`<path d="M0 -300 q0 -30 24 -30 q24 0 24 22 M0 -300 L-180 -230 M0 -300 L180 -230" stroke="#9a9aa0" stroke-width="10" fill="none"/>`:''}
   <path d="${d}" fill="${k.shirt}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M60 -250 L170 -230 L280 -100 L200 -30 L160 -80 L160 260 L60 260Z" fill="#000" opacity=".14"/>
   ${o.num!=null?`<text x="0" y="${o.name?150:120}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${o.name?250:290}" fill="${k.trim||'#f4f2ec'}" stroke="${INK}" stroke-width="4">${o.num}</text>`:''}
   ${o.name?`<text x="0" y="-110" text-anchor="middle" font-family="Inter" font-weight="900" font-size="64" letter-spacing="6" fill="${k.trim||'#f4f2ec'}">${o.name}</text>`:''}</g>`;};
ITEMS.shoe=o=>`<g transform="translate(${o.x} ${o.y}) scale(${o.s||1})" opacity="${o.op??1}"><path d="M-80 30 C-90 -10 -70 -60 -20 -60 C10 -60 20 -30 40 -20 C80 -10 100 10 96 30 C90 46 -70 50 -80 30Z" fill="${o.col||'#9fc8e8'}" stroke="${INK}" stroke-width="5"/>
   <path d="M-50 -30 C-20 -20 10 -24 30 -16" stroke="#fff" stroke-width="6" fill="none" opacity=".7"/><path d="M-84 30 C-60 46 80 46 96 30" stroke="#f4f1ea" stroke-width="10" fill="none"/></g>`;
ITEMS.paper=o=>`<g transform="translate(${o.x} ${o.y}) rotate(${o.rot||0}) scale(${o.s||1})"><rect x="-260" y="-340" width="520" height="680" fill="#000" opacity=".3" transform="translate(14 14)"/><rect x="-260" y="-340" width="520" height="680" fill="#efebe2" stroke="${INK}" stroke-width="4"/>
   <rect x="-230" y="-310" width="460" height="70" fill="${o.mast||'#1a1a1a'}"/><path d="M-230 -220 h460" stroke="${INK}" stroke-width="3"/>
   <text x="0" y="-130" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${o.fs||84}" fill="#111">${o.head||''}</text>
   <rect x="-230" y="-90" width="220" height="180" fill="#b9b3a6"/>${[...Array(7)].map((_,i)=>`<path d="M10 ${-80+i*26} h220 M-230 ${110+i*26} h460" stroke="#a49a86" stroke-width="8"/>`).join('')}</g>`;
ITEMS.sheet=o=>`<g transform="translate(${o.x} ${o.y}) rotate(${o.rot||-2})"><rect x="-300" y="-420" width="600" height="840" fill="#f4f2ec" stroke="${INK}" stroke-width="5"/>
   <rect x="-300" y="-420" width="600" height="90" fill="#c0182b"/><rect x="-300" y="-330" width="600" height="16" fill="#0f6a3a"/>
   ${[...Array(11)].map((_,i)=>`<text x="-240" y="${-250+i*58}" font-family="Inter" font-weight="800" font-size="34" fill="#222">${i+1}</text><rect x="-180" y="${-275+i*58}" width="${260+(i*53)%140}" height="26" rx="6" fill="#cfc8b8"/>`).join('')}
   <path d="M-260 400 h520" stroke="#999" stroke-width="3"/></g>`;
ITEMS.babyArms=o=>`<g transform="translate(${o.x} ${o.y})">${babyBundle(0,0,o.r||80)}</g>`;
ITEMS.chair=o=>`<g transform="translate(${o.x} ${o.y}) scale(${o.s||1})"><rect x="-120" y="-60" width="240" height="60" rx="20" fill="${o.col||'#3a3f4c'}" stroke="${INK}" stroke-width="5"/><rect x="-110" y="-320" width="220" height="270" rx="30" fill="${o.col||'#3a3f4c'}" stroke="${INK}" stroke-width="5"/><path d="M-80 0 L-100 160 M80 0 L100 160" stroke="${INK}" stroke-width="12"/></g>`;
ITEMS.raw=o=>o.svg;
ITEMS.crack=o=>`<g transform="translate(${o.x} ${o.y})" stroke="#fff" stroke-width="5" fill="none" opacity=".95">${[...Array(9)].map((_,i)=>{const a=i*0.7+0.2; return `<path d="M0 0 L${Math.cos(a)*90} ${Math.sin(a)*70} L${Math.cos(a+0.2)*200} ${Math.sin(a+0.2)*160} L${Math.cos(a)*330} ${Math.sin(a)*260}"/>`}).join('')}<circle r="40"/><circle r="110"/></g>`;
ITEMS.confetti=o=>{const R=R0(o.seed||5); let s=''; for(let i=0;i<120;i++){ const x=R()*1920, y=(R()*1080+(o.ph||0)*300)%1080; s+=`<rect x="${x}" y="${y}" width="14" height="22" fill="${['#e8c14a','#f6e7a0','#d4af37','#fff'][i%4]}" transform="rotate(${R()*180} ${x} ${y})"/>`;} return s;};
ITEMS.glow=o=>`<ellipse cx="${o.x}" cy="${o.y}" rx="${o.rx||500}" ry="${o.ry||400}" fill="url(#warm)" opacity="${o.op??0.8}"/>`;
ITEMS.dim=o=>`<rect width="1920" height="1080" fill="${o.col||'#000'}" opacity="${o.op??0.4}"/>`;
ITEMS.scarves=o=>{ let s=''; const R=R0(o.seed||9); for(let i=0;i<70;i++){ const x=R()*1920, y=280+R()*320, c=o.cols[i%o.cols.length]; const w=(o.ph||0)*12*Math.sin(i);
   s+=`<g transform="translate(${x} ${y}) rotate(${-8+w})"><rect x="-40" y="-8" width="80" height="16" fill="${c}"/><rect x="-40" y="-8" width="14" height="16" fill="#f4f1ea"/><rect x="26" y="-8" width="14" height="16" fill="#f4f1ea"/></g>`; } return s; };
ITEMS.bench=o=>`<g transform="translate(${o.x} ${o.y})"><rect x="-500" y="-260" width="1000" height="300" rx="20" fill="#2b313c" stroke="#111" stroke-width="6"/><path d="M-500 -260 Q0 -380 500 -260" fill="#9cb4c8" opacity=".35" stroke="#111" stroke-width="5"/>
   ${[-360,-120,120,360].map(x=>`<rect x="${x-100}" y="-120" width="200" height="140" rx="20" fill="${o.seat||'#8a1a18'}" stroke="#111" stroke-width="4"/>`).join('')}</g>`;
ITEMS.tv=o=>`<g transform="translate(${o.x} ${o.y}) scale(${o.s||1})"><rect x="-180" y="-120" width="360" height="240" rx="20" fill="#2a2a2a" stroke="${INK}" stroke-width="6"/><rect x="-160" y="-100" width="320" height="200" rx="10" fill="#7c94a8"/></g>`;
SCENES.stage=o=>{
  let s=(BG[o.bg||'black'])(o.bgo||{});
  for(const it of (o.items||[])){ const f=ITEMS[it[0]]; if(f) s+=f(it[1]||{}); }
  if(o.vig!==false) s+=`<rect width="1920" height="1080" fill="url(#vg)"/>`;
  return SVG(s,GL('sky1',[[0,(o.bgo&&o.bgo.sky||['#0d1424','#24304a'])[0]],[1,(o.bgo&&o.bgo.sky||['#0d1424','#24304a'])[1]]])+
    RG('fl',[['0','#fffbe0',.9],['1','#fffbe0',0]])+RG('haze',[['0','#cfe0ff',.0],['1','#0d1424',.35]],.5,.35,.9)+RG('vg',[['0.55','#000',0],['1','#000',.45]])+
    RG('warm',[['0','#ffd28a',.85],['1','#ffd28a',0]])+GL('tend',[['0','#fff6d8'],['1','#9aa0a8']])+GL('ms',[['0','#0b1020'],['1','#2a3048']])+RG('cv',[['0.3','#000',0],['1','#000',.55]])+
    RG('st',[['0','#3a4a7a',.6],['1','#000',0]],.5,.3,.7)+GL('sw',[['0','#f2c58a'],['1','#f6e3c0']])+RG('dl2',[['0','#000',0],['1','#000',.55]])+GL('ge',[['0','#a9b2b4'],['1','#d0d4d0']])+
    RG('wl',[['0','#ffffff'],['1','#e8e2d0']])+RG('gold',[['0','#fff3b0'],['.6','#e0b43a'],['1','#9a7414']],.35,.3,.8));
};
