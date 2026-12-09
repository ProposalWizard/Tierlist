// The approved 1985 room (c_baby_v2.png). Do not restyle.
// SCENE C v2 — 1985 Santo António: poor, greyed, Madeira through the window
const P85={wall:'#D9D3C4',wallS:'#A9A293',tile:'#B0674A',tileS:'#7E4A38',zinc:'#8E9396',basalt:'#3F4140',basaltH:'#6B6C69',
  banana:'#8E9A5B',olive:'#4F5A3A',shutter:'#5E7A63',sea:'#5F7E8C',sky:'#C7CDCF',ridge:'#6F7C78',ink:'#2B2A28',
  red:'#C8102E',green:'#006600',gold:'#E0B43A'};

function rng(seed){let r=seed;return()=>{r=(r*9301+49297)%233280;return r/233280}}

function corrugated(x,y,w,h,col,shade,vertical){
  // corrugated sheet: ridges as alternating stripes
  let s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}"/>`;
  const step=18;
  if(vertical){ for(let i=0;i<w/step;i++) s+=`<rect x="${x+i*step}" y="${y}" width="${step*0.45}" height="${h}" fill="${shade}" opacity=".55"/><path d="M${x+i*step+step*0.45} ${y} v${h}" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>`; }
  else { for(let i=0;i<h/step;i++) s+=`<rect x="${x}" y="${y+i*step}" width="${w}" height="${step*0.45}" fill="${shade}" opacity=".55"/>`; }
  return s;
}

function viewMadeira(x,y,w,h){
  const R=rng(21);
  let s=`<clipPath id="vw2"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#vw2)">`;
  // overcast sky
  s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${P85.sky}"/>`;
  s+=`<ellipse cx="${x+w*0.3}" cy="${y+h*0.08}" rx="${w*0.4}" ry="${h*0.08}" fill="#dfe2e1"/>`;
  // far mountains (behind the bay, across) with a cloud band on the peaks
  s+=`<path d="M${x-10} ${y+h*0.36} L${x+w*0.12} ${y+h*0.2} L${x+w*0.25} ${y+h*0.26} L${x+w*0.42} ${y+h*0.12} L${x+w*0.58} ${y+h*0.22} L${x+w*0.75} ${y+h*0.1} L${x+w+10} ${y+h*0.2} V${y+h*0.5} H${x-10}Z" fill="${P85.ridge}"/>`;
  s+=`<path d="M${x-10} ${y+h*0.36} L${x+w*0.12} ${y+h*0.27} L${x+w*0.3} ${y+h*0.33} L${x+w*0.5} ${y+h*0.28} L${x+w+10} ${y+h*0.32} V${y+h*0.5} H${x-10}Z" fill="#5f6d66"/>`;
  for(let i=0;i<12;i++){ const cx=x+i*w/11+R()*30-15, cy=y+h*(0.15+R()*0.05); s+=`<ellipse cx="${cx}" cy="${cy}" rx="${w*0.11+R()*30}" ry="${h*0.05+R()*8}" fill="#e6e8e6" opacity=".95"/>`; }
  // the grey Atlantic bay, low left
  s+=`<rect x="${x}" y="${y+h*0.36}" width="${w}" height="${h*0.2}" fill="${P85.sea}"/>`;
  s+=`<path d="M${x} ${y+h*0.37} H${x+w}" stroke="#8fa6b0" stroke-width="2"/>`;
  s+=`<path d="M${x+w*0.1} ${y+h*0.45} h${w*0.12} M${x+w*0.04} ${y+h*0.5} h${w*0.08}" stroke="#8fa6b0" stroke-width="2" opacity=".7"/>`;
  // harbour wall + a ship
  s+=`<path d="M${x+w*0.05} ${y+h*0.47} L${x+w*0.3} ${y+h*0.45}" stroke="#9a9a92" stroke-width="4"/>`;
  s+=`<path d="M${x+w*0.14} ${y+h*0.42} h30 l-4 6 h-24Z M${x+w*0.14+8} ${y+h*0.42} v-8 h10 v8" fill="#4a4e50"/>`;
  // steep hillside, descending from right-top to the sea at left
  const hill=`M${x+w*0.12} ${y+h*0.56} C${x+w*0.35} ${y+h*0.4} ${x+w*0.6} ${y+h*0.3} ${x+w+10} ${y+h*0.24} V${y+h+10} H${x-10} V${y+h*0.6}Z`;
  s+=`<path d="${hill}" fill="#7d8665"/>`;
  // stacked houses on the slope (rows following the hill)
  let houses=[];
  for(let row=0;row<9;row++){
    const t0=row/9;
    for(let i=0;i<16;i++){
      const u=i/15+R()*0.05;
      const hx=x+w*(0.14+u*0.9);
      // hill top line at that x
      const yTop=y+h*(0.56-(u)*0.3) ;
      const hy=yTop+row*h*0.045+R()*8;
      if(hy>y+h*0.86) continue;
      const sc=0.6+row*0.09;
      houses.push([hy,hx,sc]);
    }
  }
  houses.sort((a,b)=>a[0]-b[0]);
  for(const [hy,hx,sc] of houses){
    const ww=(20+R()*16)*sc, hh=(14+R()*10)*sc;
    const wallc=['#D9D3C4','#cfc8b8','#ddd8cc','#c9bfae','#d6c9c0'][Math.floor(R()*5)];
    const roofc=R()<0.25?P85.zinc:(R()<0.5?P85.tile:'#9c5d45');
    s+=`<rect x="${hx}" y="${hy}" width="${ww}" height="${hh}" fill="${wallc}" stroke="#55524a" stroke-width="1"/>`;
    if(roofc===P85.zinc) s+=`<path d="M${hx-2} ${hy+1} L${hx+ww+2} ${hy-3*sc} V${hy+2} H${hx-2}Z" fill="${roofc}" stroke="#55524a" stroke-width="1"/>`;
    else s+=`<path d="M${hx-3} ${hy+1} L${hx+ww*0.5} ${hy-hh*0.45} L${hx+ww+3} ${hy+1}Z" fill="${roofc}" stroke="#55524a" stroke-width="1"/>`;
    // tiny window dots
    s+=`<rect x="${hx+ww*0.2}" y="${hy+hh*0.35}" width="${3*sc}" height="${4*sc}" fill="#5b5f5e"/><rect x="${hx+ww*0.6}" y="${hy+hh*0.35}" width="${3*sc}" height="${4*sc}" fill="#5b5f5e"/>`;
    if(R()<0.35) s+=`<circle cx="${hx+ww+4*sc}" cy="${hy+hh*0.3}" r="${6*sc}" fill="${P85.olive}"/>`;
  }
  // foreground banana terraces on black basalt walls
  for(let k=0;k<3;k++){
    const ty=y+h*(0.74+k*0.1);
    const wallH=16+k*6;
    // banana plants on the terrace
    for(let i=0;i<5+k*2;i++){
      const bx=x+(i+0.5)*w/(5+k*2)+R()*30-15, by=ty-2, sz=(34+k*20)*(0.85+R()*0.3);
      const top=by-sz*0.7;
      s+=`<path d="M${bx-3-k} ${by} L${bx-2} ${top} L${bx+2} ${top} L${bx+3+k} ${by}Z" fill="#76704c"/>`;
      const angs=[-160,-125,-90,-55,-20];
      for(let j=0;j<5;j++){
        const A=(angs[j]+R()*16-8)*Math.PI/180, L=sz*(0.85+R()*0.3);
        const droop=Math.abs(Math.cos(A))*L*0.35;
        const ex=bx+Math.cos(A)*L, ey=top+Math.sin(A)*L*0.75+droop;
        const mx=(bx+ex)/2, my=(top+ey)/2-L*0.12;
        const nx=-(ey-top)/L, ny=(ex-bx)/L, wd=L*0.2;
        const c=j%2?P85.banana:'#7f8c52';
        s+=`<path d="M${bx} ${top} Q${mx+nx*wd*1.6} ${my+ny*wd*1.6} ${ex} ${ey} Q${mx-nx*wd*1.6} ${my-ny*wd*1.6} ${bx} ${top}Z" fill="${c}" stroke="${P85.olive}" stroke-width="1.4"/>`;
        s+=`<path d="M${bx} ${top} Q${mx} ${my} ${ex} ${ey}" stroke="#b3b884" stroke-width="1.4" fill="none"/>`;
        for(const f of [0.45,0.7]){ const qx=bx+(ex-bx)*f, qy=top+(ey-top)*f-L*0.06; s+=`<path d="M${qx} ${qy} l${nx*wd*0.9} ${ny*wd*0.9}" stroke="${P85.olive}" stroke-width="1.4"/>`; }
      }
    }
    s+=`<rect x="${x-5}" y="${ty}" width="${w+10}" height="${wallH}" fill="${P85.basalt}"/>`;
    for(let i=0;i<w/14;i++) s+=`<rect x="${x+i*14+R()*4}" y="${ty+2+R()*(wallH-8)}" width="${8+R()*6}" height="${4+R()*3}" rx="2" fill="${P85.basaltH}" opacity=".7"/>`;
    s+=`<rect x="${x-5}" y="${ty+wallH}" width="${w+10}" height="${h*0.1}" fill="#6f7650"/>`;
  }
  // wooden pole with sagging wires
  const px=x+w*0.82;
  s+=`<rect x="${px-5}" y="${y+h*0.2}" width="10" height="${h*0.8}" fill="#5c4a38" stroke="${P85.ink}" stroke-width="1.5"/>`;
  s+=`<rect x="${px-22}" y="${y+h*0.24}" width="44" height="5" fill="#5c4a38"/>`;
  for(const dy of [0,10]) s+=`<path d="M${x-10} ${y+h*0.2+dy} Q${x+w*0.4} ${y+h*0.32+dy} ${px-20} ${y+h*0.245+dy} Q${px+40} ${y+h*0.3+dy} ${x+w+10} ${y+h*0.27+dy}" fill="none" stroke="#2f2e2b" stroke-width="1.6"/>`;
  // neighbour's corrugated roof edge, bottom left, with rust
  s+=`<g transform="translate(${x-10} ${y+h*0.88}) skewY(-6)">${corrugated(0,0,w*0.32,h*0.2,P85.zinc,'#6f7477',true)}
      <rect x="0" y="0" width="${w*0.55}" height="6" fill="#5e6365"/>
      <path d="M40 8 v40 M120 8 v55 M200 8 v30" stroke="#8a5a3e" stroke-width="7" opacity=".55"/></g>`;
  // washing line from the left edge to the pole, clothes pegged
  const ly0=y+h*0.56, ly1=y+h*0.5;
  const lineY=u=>ly0+(ly1-ly0)*u+Math.sin(u*Math.PI)*22;
  s+=`<path d="M${x-10} ${ly0} Q${x+w*0.4} ${ly0+44} ${px} ${ly1}" fill="none" stroke="#e8e4da" stroke-width="2"/>`;
  const clothes=[['shirt','#B9A88E'],['sheet','#dcd8cc'],['sock','#9FA9AE'],['shirt','#a0675a'],['pants','#7f8a92'],['sock','#c9bfa8']];
  let u=0.06;
  for(const [k,c] of clothes){
    const cx=x+ (px-x)*u, cy=lineY(u)+2;
    if(k==='shirt') s+=`<path d="M${cx-24} ${cy} l-12 12 l8 8 l6 -5 v34 h44 v-34 l6 5 l8 -8 l-12 -12Z" fill="${c}" stroke="${P85.ink}" stroke-width="1.8" stroke-linejoin="round"/>`;
    if(k==='sheet') s+=`<path d="M${cx-34} ${cy} h68 v70 l-10 4 l-12 -3 l-14 4 l-14 -3 l-18 3Z" fill="${c}" stroke="${P85.ink}" stroke-width="1.8"/>`;
    if(k==='sock') s+=`<path d="M${cx-5} ${cy} h12 v24 l8 6 l-4 6 l-16 -8Z" fill="${c}" stroke="${P85.ink}" stroke-width="1.6"/>`;
    if(k==='pants') s+=`<path d="M${cx-20} ${cy} h40 l2 56 h-16 l-6 -36 l-6 36 h-16Z" fill="${c}" stroke="${P85.ink}" stroke-width="1.8"/>`;
    s+=`<rect x="${cx-3}" y="${cy-5}" width="5" height="9" fill="#c7a06a"/>`;
    u+= k==='sheet'?0.19:k==='sock'?0.09:0.15;
  }
  // the house's own tin roof eave, seen at the top of the window
  s+=`<g>${corrugated(x-10,y-4,w+20,34,P85.zinc,'#6a6f72',true)}<rect x="${x-10}" y="${y+28}" width="${w+20}" height="5" fill="#5a5f61"/>
     <path d="M${x+60} ${y+30} v14 M${x+260} ${y+30} v20 M${x+430} ${y+30} v10" stroke="#8a5a3e" stroke-width="6" opacity=".6" stroke-linecap="round"/></g>`;
  s+=`</g>`;
  return s;
}

function ptFlag(x,y,w,h,t){
  // Portuguese flag pinned to the wall, slight sag/wave. Green 2/5, red 3/5, sphere on the seam.
  const sag=10;
  const top=`M${x} ${y} Q${x+w/2} ${y+sag} ${x+w} ${y}`;
  const bot=`L${x+w-4} ${y+h} Q${x+w/2} ${y+h+sag+6} ${x+4} ${y+h}Z`;
  const id='flagclip';
  const sx=x+w*0.4, sy=y+h*0.5+sag*0.5, sr=h*0.27;
  return `<clipPath id="${id}"><path d="${top} ${bot}"/></clipPath>
  <path d="${top} ${bot}" transform="translate(6 8)" fill="#000" opacity=".18"/>
  <g clip-path="url(#${id})">
   <rect x="${x-5}" y="${y-5}" width="${w*0.4+5}" height="${h+30}" fill="${P85.green}"/>
   <rect x="${x+w*0.4}" y="${y-5}" width="${w*0.6+5}" height="${h+30}" fill="${P85.red}"/>
   ${[0.18,0.55,0.8].map(f=>`<path d="M${x+w*f} ${y} q-10 ${h*0.5} 4 ${h+10}" stroke="#000" stroke-opacity=".14" stroke-width="22" fill="none"/>`).join('')}
   ${[0.33,0.68].map(f=>`<path d="M${x+w*f} ${y} q-8 ${h*0.5} 4 ${h+10}" stroke="#fff" stroke-opacity=".14" stroke-width="12" fill="none"/>`).join('')}
  </g>
  <!-- armillary sphere (simplified) -->
  <g>
   <circle cx="${sx}" cy="${sy}" r="${sr}" fill="none" stroke="${P85.gold}" stroke-width="7"/>
   <circle cx="${sx}" cy="${sy}" r="${sr}" fill="none" stroke="#7a5a10" stroke-width="1.5"/>
   <ellipse cx="${sx}" cy="${sy}" rx="${sr}" ry="${sr*0.35}" fill="none" stroke="${P85.gold}" stroke-width="5" transform="rotate(-20 ${sx} ${sy})"/>
   <ellipse cx="${sx}" cy="${sy}" rx="${sr*0.35}" ry="${sr}" fill="none" stroke="${P85.gold}" stroke-width="4"/>
   <path d="M${sx-sr*0.55} ${sy-sr*0.55} H${sx+sr*0.55} V${sy+sr*0.15} Q${sx+sr*0.55} ${sy+sr*0.7} ${sx} ${sy+sr*0.8} Q${sx-sr*0.55} ${sy+sr*0.7} ${sx-sr*0.55} ${sy+sr*0.15}Z" fill="${P85.red}" stroke="#5a1010" stroke-width="1.5"/>
   <path d="M${sx-sr*0.38} ${sy-sr*0.4} H${sx+sr*0.38} V${sy+sr*0.1} Q${sx+sr*0.38} ${sy+sr*0.52} ${sx} ${sy+sr*0.6} Q${sx-sr*0.38} ${sy+sr*0.52} ${sx-sr*0.38} ${sy+sr*0.1}Z" fill="#f4f1ea"/>
   ${[[0,-0.22],[-0.2,0.02],[0,0.02],[0.2,0.02],[0,0.26]].map(([dx,dy])=>`<rect x="${sx+dx*sr-4}" y="${sy+dy*sr-5}" width="8" height="10" rx="2" fill="#1f3f8f"/>`).join('')}
  </g>
  <path d="${top} ${bot}" fill="none" stroke="${INK}" stroke-width="2.6"/>
  ${[[x+6,y+4],[x+w-6,y+4],[x+w/2,y+sag/2+3]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="5" fill="#9a9a96" stroke="${INK}" stroke-width="1.6"/>`).join('')}`;
}

function metalCrib(cx,railY){
  const w=560, x0=cx-w/2, x1=cx+w/2, bot=railY+165;
  const tube='#C9C8C1', tubeS='#9a998f';
  let back=`<rect x="${x0+6}" y="${railY-26}" width="${w-12}" height="14" rx="7" fill="${tubeS}" stroke="${INK}" stroke-width="2.6"/>`;
  // thin mattress with ticking stripes
  back+=`<rect x="${x0+10}" y="${bot-58}" width="${w-20}" height="40" rx="8" fill="#d7d3c6" stroke="${INK}" stroke-width="2.6"/>`;
  for(let i=0;i<18;i++) back+=`<path d="M${x0+24+i*30} ${bot-56} v36" stroke="#8a96a0" stroke-width="5" opacity=".55"/>`;
  let front='';
  for(let i=0;i<=14;i++){
    const bx=x0+20+i*(w-40)/14;
    front+=`<rect x="${bx-4}" y="${railY+8}" width="8" height="${bot-railY-14}" rx="4" fill="${tube}" stroke="${INK}" stroke-width="2"/>`;
    if(i%4===1) front+=`<rect x="${bx-3}" y="${railY+60+i*4}" width="6" height="9" rx="2" fill="#8a5a3e" opacity=".75"/>`;
  }
  // grey wool blanket, folded over the rail, small, at the right
  front+=`<path d="M${x1-170} ${railY-8} H${x1-40} C${x1-34} ${railY+40} ${x1-44} ${railY+80} ${x1-36} ${railY+110} L${x1-70} ${railY+102} L${x1-100} ${railY+114} L${x1-130} ${railY+102} L${x1-164} ${railY+112} C${x1-172} ${railY+70} ${x1-164} ${railY+30} ${x1-170} ${railY-8}Z" fill="#8E8A80" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M${x1-160} ${railY+30} H${x1-46} M${x1-162} ${railY+80} H${x1-42}" stroke="#a9a598" stroke-width="6"/>`;
  // top rail & bottom rail (tubes)
  front+=`<rect x="${x0}" y="${railY-10}" width="${w}" height="20" rx="10" fill="${tube}" stroke="${INK}" stroke-width="3"/>
    <path d="M${x0+10} ${railY-3} H${x1-10}" stroke="#ecebe4" stroke-width="4" stroke-linecap="round"/>
    <rect x="${x0+120}" y="${railY-6}" width="16" height="7" rx="3" fill="#8a5a3e" opacity=".7"/><rect x="${x0+380}" y="${railY-2}" width="10" height="6" rx="3" fill="#8a5a3e" opacity=".7"/>
    <rect x="${x0}" y="${bot-10}" width="${w}" height="16" rx="8" fill="${tube}" stroke="${INK}" stroke-width="3"/>`;
  // corner posts with ball caps, legs with little castors
  for(const px of [x0-6,x1+6]){
    front+=`<rect x="${px-11}" y="${railY-30}" width="22" height="${bot-railY+50}" rx="10" fill="${tube}" stroke="${INK}" stroke-width="3"/>
      <rect x="${px+2}" y="${railY-24}" width="5" height="${bot-railY+38}" rx="2" fill="${tubeS}"/>
      <circle cx="${px}" cy="${railY-36}" r="15" fill="${tube}" stroke="${INK}" stroke-width="3"/>
      <circle cx="${px-5}" cy="${railY-41}" r="4" fill="#fff" opacity=".6"/>
      <circle cx="${px}" cy="${bot+28}" r="10" fill="#3a3936" stroke="${INK}" stroke-width="2"/>`;
  }
  return [back,front,bot];
}

function sceneC2(t,o={}){
  const T=o.T||4.2, k=smooth(t/T);
  const z=1.0+0.05*k, px=-14*k;
  const blink=(o.blinkAt!=null&&Math.abs(t-o.blinkAt)<0.09);
  const bx=1060, br=112, railY=772;
  const by=railY-218;
  const head=face(bx,by,br,{expr:blink?'closed':(o.expr||'wonder'),hair:babyHair,eyeRy:0.17,eyeRx:0.115,ex:-3,eyy:-2,browTilt:-0.4,browGap:0.2});
  const on='#E6E1D6', onS='#bdb7a8';
  const nY=by+br*0.9;
  const body=`
   <path d="M${bx-118} ${railY+40} C${bx-122} ${nY+50} ${bx-90} ${nY+8} ${bx} ${nY+4} C${bx+90} ${nY+8} ${bx+122} ${nY+50} ${bx+118} ${railY+40}Z" fill="${on}" stroke="${INK}" stroke-width="3"/>
   <path d="M${bx+50} ${nY+12} C${bx+100} ${nY+30} ${bx+118} ${nY+80} ${bx+118} ${railY+40} L${bx+70} ${railY+40} C${bx+72} ${nY+80} ${bx+66} ${nY+40} ${bx+50} ${nY+12}Z" fill="${onS}"/>
   ${[0,1,2,3].map(i=>`<path d="M${bx-112+i*2} ${nY+40+i*34} H${bx+112-i*2}" stroke="#93a4ab" stroke-width="8" opacity=".6"/>`).join('')}
   <path d="M${bx-36} ${nY+6} q36 24 72 0" fill="none" stroke="${INK}" stroke-width="3"/>
   <circle cx="${bx}" cy="${nY+56}" r="5" fill="#cfc8b6" stroke="${INK}" stroke-width="2"/><circle cx="${bx}" cy="${nY+84}" r="5" fill="#cfc8b6" stroke="${INK}" stroke-width="2"/>`;
  // arms: shoulder down to the rail
  const arm=(sg,fill)=>{const d=`M${bx+sg*88} ${nY+44} C${bx+sg*128} ${nY+60} ${bx+sg*146} ${railY-70} ${bx+sg*148} ${railY-30}`;
    return `<path d="${d}" stroke="${INK}" stroke-width="50" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${fill}" stroke-width="44" stroke-linecap="round" fill="none"/>
    <path d="M${bx+sg*128} ${railY-44} q${sg*20} 4 ${sg*42} -2" stroke="${onS}" stroke-width="5" fill="none" stroke-linecap="round"/>`};
  const arms=arm(-1,on)+arm(1,onS);
  const hands=babyHandOnRail(bx-150,railY-4,-1)+babyHandOnRail(bx+150,railY-4,1);
  const [cribBack,cribFront,cribBot]=metalCrib(1060,railY);

  // ---- the room ----
  const R=rng(5);
  let stains='';
  for(let i=0;i<7;i++){ const sx=R()*1920, sy=180+R()*400; stains+=`<ellipse cx="${sx}" cy="${sy}" rx="${40+R()*90}" ry="${20+R()*50}" fill="${P85.wallS}" opacity="${0.18+R()*0.2}"/>`; }
  const room=`
  <defs>
   <linearGradient id="c2light" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
   <linearGradient id="c2floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b7a74"/><stop offset="1" stop-color="#94928a"/></linearGradient>
   <radialGradient id="bulbG" r=".5"><stop offset="0" stop-color="#fff3d0" stop-opacity=".5"/><stop offset="1" stop-color="#fff3d0" stop-opacity="0"/></radialGradient>
  </defs>
  <!-- back wall: bare render, stained -->
  <rect x="0" y="0" width="1920" height="800" fill="${P85.wall}"/>
  ${stains}
  <!-- damp rising from the floor -->
  <path d="M0 800 V700 C120 690 160 720 260 700 C360 680 420 720 560 705 C700 690 760 730 900 712 C1100 690 1200 725 1360 705 C1500 690 1640 720 1920 698 V800Z" fill="${P85.wallS}" opacity=".55"/>
  <!-- missing plaster showing block -->
  <g><path d="M1240 470 l40 -14 l56 10 l20 30 l-30 26 l-60 -4 l-24 -20Z" fill="#b8b2a3" stroke="#8a8476" stroke-width="2"/>
    <path d="M1250 480 h90 M1262 498 h80 M1290 466 v14 M1320 480 v18" stroke="#8a8476" stroke-width="2"/></g>
  <path d="M760 70 l14 60 l-10 40 l20 70" stroke="#9b958a" stroke-width="2" fill="none"/>
  <path d="M1720 300 l-30 50 l10 40 l-24 60" stroke="#9b958a" stroke-width="2" fill="none"/>
  <!-- ceiling: underside of the tin roof on a timber beam -->
  ${corrugated(0,0,1920,64,'#7c8184','#5e6366',true)}
  <rect x="0" y="58" width="1920" height="22" fill="#5a4636" stroke="${INK}" stroke-width="2.5"/>
  <rect x="0" y="80" width="1920" height="14" fill="#000" opacity=".12"/>
  <!-- bare bulb on a wire -->
  <path d="M1360 80 V176" stroke="${P85.ink}" stroke-width="2.5"/>
  <rect x="1352" y="176" width="16" height="16" fill="#3a3936"/>
  <circle cx="1360" cy="205" r="16" fill="#f3ecd6" stroke="${INK}" stroke-width="2.4"/>
  <circle cx="1360" cy="205" r="80" fill="url(#bulbG)"/>
  <!-- window: grey stone frame, green shutters opened -->
  <g>
   <rect x="160" y="150" width="620" height="490" fill="#8f8f8a" stroke="${INK}" stroke-width="3.2"/>
   ${viewMadeira(190,180,560,430)}
   <rect x="160" y="150" width="620" height="30" fill="#9b9b95" stroke="${INK}" stroke-width="2.6"/>
   <rect x="160" y="150" width="30" height="490" fill="#9b9b95" stroke="${INK}" stroke-width="2.6"/>
   <rect x="750" y="150" width="30" height="490" fill="#85857f" stroke="${INK}" stroke-width="2.6"/>
   <rect x="140" y="636" width="660" height="26" fill="#9b9b95" stroke="${INK}" stroke-width="3"/>
   <rect x="140" y="662" width="660" height="8" fill="#000" opacity=".15"/>
   <!-- open shutters -->
   <g><path d="M160 150 L80 170 L80 630 L160 640Z" fill="${P85.shutter}" stroke="${INK}" stroke-width="3"/>
     ${Array.from({length:16},(_,i)=>`<path d="M84 ${190+i*27} L156 ${180+i*28}" stroke="#46604c" stroke-width="3"/>`).join('')}
     <path d="M100 300 l20 -6 l-6 30Z M130 470 l14 -2 l-4 22Z" fill="#a9a79a"/></g>
   <g><path d="M780 150 L860 170 L860 630 L780 640Z" fill="#53705a" stroke="${INK}" stroke-width="3"/>
     ${Array.from({length:16},(_,i)=>`<path d="M784 ${180+i*28} L856 ${190+i*27}" stroke="#40594a" stroke-width="3"/>`).join('')}
     <path d="M820 380 l18 4 l-8 26Z" fill="#a9a79a"/></g>
  </g>
  <!-- daylight from the window onto the floor -->
  <path d="M190 640 L750 640 L980 1080 L330 1080Z" fill="#fff" opacity=".07"/>
  <!-- crucifix above the crib -->
  <g transform="translate(1060 225)">
   <rect x="-6" y="-58" width="12" height="96" rx="2" fill="#5a3e2a" stroke="${INK}" stroke-width="2.4"/>
   <rect x="-34" y="-34" width="68" height="12" rx="2" fill="#5a3e2a" stroke="${INK}" stroke-width="2.4"/>
   <circle cx="0" cy="-36" r="5" fill="#c9b892"/><path d="M0 -31 v30 M-24 -28 l24 6 l24 -6" stroke="#c9b892" stroke-width="4" stroke-linecap="round" fill="none"/>
   <path d="M0 -62 v-10" stroke="${P85.ink}" stroke-width="2"/>
  </g>
  <!-- the flag, pinned to the wall -->
  ${ptFlag(1420,150,330,210,t)}
  <!-- small shelf: Fátima picture + candle -->
  <g>
   <rect x="1440" y="470" width="260" height="14" rx="2" fill="#6b5442" stroke="${INK}" stroke-width="2.6"/>
   <path d="M1466 484 l12 24 M1674 484 l-12 24" stroke="${INK}" stroke-width="3.5"/>
   <g transform="rotate(-3 1520 410)">
    <rect x="1476" y="352" width="92" height="118" rx="3" fill="#8a7a5a" stroke="${INK}" stroke-width="2.6"/>
    <rect x="1486" y="362" width="72" height="98" fill="#b9c4cc"/>
    <circle cx="1522" cy="386" r="16" fill="none" stroke="#e0c46a" stroke-width="3"/>
    <circle cx="1522" cy="388" r="9" fill="#e7cfb0"/>
    <path d="M1522 374 C1508 378 1502 392 1500 456 H1544 C1542 392 1536 378 1522 374Z" fill="#f2efe6" stroke="#6b6a66" stroke-width="1.6"/>
    <path d="M1512 400 C1508 420 1506 440 1506 456 M1532 400 C1536 420 1538 440 1538 456" stroke="#9fb0c8" stroke-width="2" fill="none"/>
    <path d="M1514 418 l8 8 l8 -8" stroke="#c9a46a" stroke-width="2" fill="none"/>
   </g>
   <rect x="1600" y="430" width="18" height="40" rx="3" fill="#e9e3d2" stroke="${INK}" stroke-width="2"/>
   <path d="M1609 428 q-6 -10 0 -18 q6 8 0 18Z" fill="#f2c060"/>
   <rect x="1640" y="440" width="36" height="30" rx="3" fill="#9c958a" stroke="${INK}" stroke-width="2"/>
  </g>
  <!-- boxy TV on a crate -->
  <g>
   <rect x="1640" y="640" width="200" height="150" fill="#9a8a6c" stroke="${INK}" stroke-width="3"/>
   <path d="M1640 690 H1840 M1640 740 H1840" stroke="#7a6c52" stroke-width="3"/>
   <rect x="1650" y="490" width="180" height="150" rx="10" fill="#6e5641" stroke="${INK}" stroke-width="3"/>
   <rect x="1664" y="506" width="120" height="104" rx="16" fill="#5b625f" stroke="${INK}" stroke-width="2.6"/>
   <path d="M1676 520 q20 -6 40 0" stroke="#fff" stroke-opacity=".25" stroke-width="5" fill="none"/>
   <circle cx="1806" cy="530" r="8" fill="#3a3936" stroke="${INK}" stroke-width="2"/><circle cx="1806" cy="556" r="8" fill="#3a3936" stroke="${INK}" stroke-width="2"/>
   ${[0,1,2,3].map(i=>`<path d="M1796 ${580+i*7} h20" stroke="#3a3936" stroke-width="2.5"/>`).join('')}
   <path d="M1740 490 L1700 420 M1740 490 L1790 416" stroke="${P85.ink}" stroke-width="3"/>
   <circle cx="1740" cy="490" r="7" fill="#3a3936"/>
  </g>
  <!-- floor: bare cement, cracked, a worn rag rug -->
  <rect x="0" y="800" width="1920" height="280" fill="url(#c2floor)"/>
  <rect x="0" y="790" width="1920" height="14" fill="#6c6a63" stroke="${INK}" stroke-width="2"/>
  <path d="M220 880 l80 30 l40 -10 l90 40 M1500 960 l60 -20 l80 30" stroke="#64625c" stroke-width="2.5" fill="none"/>
  <ellipse cx="1060" cy="985" rx="430" ry="44" fill="#8f7f74"/>
  <ellipse cx="1060" cy="985" rx="430" ry="44" fill="none" stroke="${INK}" stroke-width="2.5"/>
  ${[0,1,2,3].map(i=>`<ellipse cx="1060" cy="985" rx="${400-i*80}" ry="${38-i*8}" fill="none" stroke="${['#a49488','#7d6e66','#a8998a','#7a6a5e'][i]}" stroke-width="10"/>`).join('')}
  <!-- butane gas bottle by the wall -->
  <g>
   <ellipse cx="1550" cy="868" rx="62" ry="12" fill="#000" opacity=".25"/>
   <path d="M1500 860 V730 C1500 696 1600 696 1600 730 V860Z" fill="#B8693C" stroke="${INK}" stroke-width="3"/>
   <path d="M1572 712 C1590 720 1592 760 1592 860 H1574 V730Z" fill="#94512d"/>
   <rect x="1494" y="840" width="112" height="22" rx="4" fill="#94512d" stroke="${INK}" stroke-width="2.6"/>
   <rect x="1534" y="682" width="32" height="22" rx="4" fill="#6b6c69" stroke="${INK}" stroke-width="2.6"/>
   <path d="M1528 690 h44" stroke="${INK}" stroke-width="3"/>
   <path d="M1506 760 h88" stroke="#d58a5c" stroke-width="3" opacity=".5"/>
  </g>
  <!-- the ball: a worn football on the floor, the brightest white in the room -->
  <g transform="translate(470 905)">
   <ellipse cx="6" cy="54" rx="54" ry="10" fill="#000" opacity=".3"/>
   <circle r="50" fill="#fbfaf6" stroke="${INK}" stroke-width="3"/>
   <path d="M0 -16 l15 11 l-6 18 h-18 l-6 -18Z" fill="#1e1d1b"/>
   <path d="M0 -16 V-48 M15 -5 l32 -10 M9 13 l20 26 M-9 13 l-20 26 M-15 -5 l-32 -10" stroke="#1e1d1b" stroke-width="3"/>
   <path d="M-28 -42 l-14 4 l-4 14 M28 -42 l14 4 l4 14 M-44 18 l-2 14 l10 10 M44 18 l2 14 l-10 10" stroke="#1e1d1b" stroke-width="3" fill="none"/>
   <path d="M-30 -30 a40 40 0 0 1 22 -14" stroke="#fff" stroke-width="5" opacity=".8" fill="none" stroke-linecap="round"/>
   <path d="M20 30 a40 40 0 0 0 22 -22" stroke="#9a9890" stroke-width="7" opacity=".45" fill="none"/>
  </g>
  <rect width="1920" height="1080" fill="url(#c2light)"/>
  `;
  const shadow=`<ellipse cx="1068" cy="${cribBot+38}" rx="330" ry="20" fill="#2b2a28" opacity=".35"/>`;
  const pills=o.noUi?'':
    pill('YOU · AGE 0',1060,330,{p:o.pYou??1,ang:-5,tx:1068,ty:424,fs:34,bend:8})+
    pill('1985',600,740,{p:o.p1985??1,ang:6,fs:42});
  return `<svg width="1920" height="1080" viewBox="0 0 1920 1080">
   <g transform="translate(960 540) scale(${z}) translate(${-960+px} -540)">
    ${room}${shadow}${cribBack}${body}${arms}<g>${head}</g>${cribFront}${hands}${pills}
   </g>
   ${o.noUi?'':placeTag('FUNCHAL · MADEIRA',o.pTag??1)}
  </svg>`;
}
