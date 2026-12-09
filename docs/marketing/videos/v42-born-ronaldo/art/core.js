// Helpers and scenes from the approved style still (c_baby_v2). Do not restyle.

// ---------- palette & helpers ----------
const INK='#2a1c16';
let UID=0; const uid=p=>p+(UID++);
const W=1920;

function ease(x){return x<0?0:x>1?1:x}
function smooth(x){x=ease(x);return x*x*(3-2*x)}
function outBack(x){x=ease(x);const c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)}

// ---------- FACE (shared by every chibi) ----------
// expr: 'neutral' | 'happy' | 'wonder' | 'closed'
function face(cx,cy,r,o={}){
  const skin=o.skin||'#f2c39a', skinS=o.skinS||'#dc9f78';
  const id=uid('hc');
  const rx=r*1.06, ry=r;
  let s='';
  // ears
  if(!o.noEars){
    for(const sg of [-1,1]){
      const ex=cx+sg*rx*0.97, ey=cy+r*0.08;
      s+=`<ellipse cx="${ex}" cy="${ey}" rx="${r*0.16}" ry="${r*0.21}" fill="${skin}" stroke="${INK}" stroke-width="3"/>`;
      s+=`<path d="M${ex-sg*r*0.02} ${ey-r*0.09} q${sg*r*0.08} ${r*0.09} 0 ${r*0.18}" fill="none" stroke="${skinS}" stroke-width="3" stroke-linecap="round"/>`;
    }
  }
  s+=`<clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>`;
  s+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}"/>`;
  // two-tone shade: lower-right crescent + soft top highlight
  s+=`<g clip-path="url(#${id})"><ellipse cx="${cx-r*0.22}" cy="${cy-r*0.2}" rx="${rx*1.02}" ry="${ry*1.0}" fill="none" stroke="${skinS}" stroke-width="${r*0.34}" stroke-opacity="0.0"/>
      <path d="M${cx-rx-5} ${cy-ry-5} H${cx+rx+5} V${cy+ry+5} H${cx-rx-5}Z M${cx-r*0.2} ${cy-r*0.15} m${-rx*0.98} 0 a${rx*0.98} ${ry*0.97} 0 1 0 ${rx*1.96} 0 a${rx*0.98} ${ry*0.97} 0 1 0 ${-rx*1.96} 0" fill="${skinS}" fill-rule="evenodd" opacity="0.6"/>
      <ellipse cx="${cx-r*0.35}" cy="${cy-r*0.5}" rx="${r*0.28}" ry="${r*0.14}" fill="#fff" opacity="0.18" transform="rotate(-25 ${cx-r*0.35} ${cy-r*0.5})"/></g>`;
  s+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="${o.sw||3.2}"/>`;
  // hair is drawn by caller via o.hair(cx,cy,r)
  if(o.hair) s+=o.hair(cx,cy,r);
  const ey=cy+r*(o.eyeY??0.1), ed=r*(o.eyeD??0.36);
  const erx=r*(o.eyeRx??0.105), ery=r*(o.eyeRy??0.15);
  const ex=o.ex||0, eyy=o.eyy||0; // gaze offset
  // cheeks
  s+=`<ellipse cx="${cx-ed-r*0.1}" cy="${ey+r*0.28}" rx="${r*0.16}" ry="${r*0.09}" fill="#e8766a" opacity="${o.blush??0.38}"/>`;
  s+=`<ellipse cx="${cx+ed+r*0.1}" cy="${ey+r*0.28}" rx="${r*0.16}" ry="${r*0.09}" fill="#e8766a" opacity="${o.blush??0.38}"/>`;
  // eyes
  const expr=o.expr||'neutral';
  for(const sg of [-1,1]){
    const x=cx+sg*ed;
    if(expr==='closed'){
      s+=`<path d="M${x-erx*1.2} ${ey} q${erx*1.2} ${ery*0.9} ${erx*2.4} 0" fill="none" stroke="${INK}" stroke-width="${r*0.045}" stroke-linecap="round"/>`;
    } else {
      s+=`<ellipse cx="${x+ex}" cy="${ey+eyy}" rx="${erx}" ry="${ery}" fill="#1c120d"/>`;
      s+=`<circle cx="${x+ex-erx*0.35}" cy="${ey+eyy-ery*0.42}" r="${erx*0.42}" fill="#fff"/>`;
      s+=`<circle cx="${x+ex+erx*0.35}" cy="${ey+eyy+ery*0.38}" r="${erx*0.18}" fill="#fff" opacity="0.9"/>`;
    }
    // brows
    const by=ey-ery-r*(o.browGap??0.13), bl=r*0.15;
    const tilt=(o.browTilt||0)*sg; // + = worried (inner up)
    s+=`<path d="M${x-bl} ${by+tilt*(sg>0?-1:1)*0} q${bl} ${-r*0.05} ${bl*2} 0" transform="rotate(${-tilt*14} ${x} ${by})" fill="none" stroke="${o.browC||'#3a2418'}" stroke-width="${r*0.045}" stroke-linecap="round"/>`;
  }
  // nose
  s+=`<path d="M${cx-r*0.035} ${ey+r*0.2} q${r*0.04} ${r*0.04} ${r*0.08} 0" fill="none" stroke="${skinS}" stroke-width="${r*0.035}" stroke-linecap="round"/>`;
  // mouth
  const my=ey+r*(o.mouthY??0.36);
  if(expr==='happy'||expr==='closed'){
    s+=`<path d="M${cx-r*0.13} ${my} q${r*0.13} ${r*0.16} ${r*0.26} 0 q${-r*0.13} ${r*0.05} ${-r*0.26} 0Z" fill="#8a2f2a" stroke="${INK}" stroke-width="${r*0.03}" stroke-linejoin="round"/>`;
  } else if(expr==='wonder'){
    s+=`<ellipse cx="${cx}" cy="${my+r*0.02}" rx="${r*0.06}" ry="${r*0.075}" fill="#7a2a26" stroke="${INK}" stroke-width="${r*0.028}"/>`;
  } else {
    s+=`<path d="M${cx-r*0.09} ${my} q${r*0.09} ${r*0.07} ${r*0.18} 0" fill="none" stroke="${INK}" stroke-width="${r*0.035}" stroke-linecap="round"/>`;
  }
  if(o.extra) s+=o.extra(cx,cy,r);
  return s;
}

// mitten hand (rounded) with two finger lines; angle in deg
function hand(x,y,s,ang,skin='#f2c39a',skinS='#dc9f78'){
  return `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${s})">
   <path d="M-17 -6 C-19 -22 -6 -26 2 -24 C14 -24 20 -14 19 -2 C18 12 10 20 -2 20 C-14 20 -20 10 -17 -6Z" fill="${skin}" stroke="${INK}" stroke-width="${3/s}"/>
   <path d="M5 18 C12 15 17 8 18 -1" fill="none" stroke="${skinS}" stroke-width="${5/s}" stroke-linecap="round" opacity=".8"/>
   <path d="M-6 6 l7 1 M-7 -2 l8 1" stroke="${skinS}" stroke-width="${2.6/s}" stroke-linecap="round"/>
  </g>`;
}

// rounded-shape with flat 2-tone shading on right side
function shaded(d,fill,shade,clipId){
  const id=clipId||uid('sc');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>
  <g clip-path="url(#${id})"><path d="${d}" transform="translate(-14 -4)" fill="none" stroke="${shade}" stroke-width="0"/></g>`;
}

// tilted pill tag with thin arrow. (x,y)=pill centre. tx,ty = arrow target.
function pill(text,x,y,o={}){
  const fs=o.fs||34, ang=o.ang??-5, p=o.p??1;
  const tw=text.length*fs*0.66+fs*1.1, th=fs*1.55;
  const sc=0.55+0.45*outBack(p), op=smooth(p*2.2), dy=(1-outBack(p))*40;
  let arrow='';
  if(o.tx!=null){
    const ax=o.tx-x, ay=o.ty-y;
    let sx,sy; if(Math.abs(ay)>Math.abs(ax)*0.4){sx=0;sy=(ay>0?1:-1)*(th*0.5+6);}else{sx=(ax>0?1:-1)*(tw*0.5+6);sy=0;}
    const mx=(sx+ax)/2+(o.bend??30), my=(sy+ay)/2;
    const ap=smooth((p-0.35)/0.65);
    // arrow drawn with dash reveal
    const len=Math.hypot(ax-sx,ay-sy)*1.2+20;
    const ang2=Math.atan2(ay-my,ax-mx);
    const hx=ax, hy=ay;
    arrow=`<path d="M${sx} ${sy} Q${mx} ${my} ${ax} ${ay}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len*(1-ap)}" opacity=".9"/>
      <path d="M${sx} ${sy} Q${mx} ${my} ${ax} ${ay}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len*(1-ap)}"/>
      <path d="M${hx} ${hy} l${-16*Math.cos(ang2-0.45)} ${-16*Math.sin(ang2-0.45)} M${hx} ${hy} l${-16*Math.cos(ang2+0.45)} ${-16*Math.sin(ang2+0.45)}" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" opacity="${ap>0.95?1:0}"/>`;
  }
  return `<g transform="translate(${x} ${y+dy})" opacity="${op}">${arrow}
   <g transform="rotate(${ang}) scale(${sc})">
    <rect x="${-tw/2+3}" y="${-th/2+5}" width="${tw}" height="${th}" rx="${th/2}" fill="#000" opacity=".28"/>
    <rect x="${-tw/2}" y="${-th/2}" width="${tw}" height="${th}" rx="${th/2}" fill="#fbf8f1" stroke="${INK}" stroke-width="3"/>
    <text x="0" y="${fs*0.36}" text-anchor="middle" font-size="${fs}" class="pill" fill="#1b1411">${text}</text>
   </g></g>`;
}

function placeTag(text,p=1){
  const fs=22, tw=text.length*fs*0.78+40;
  return `<g opacity="${smooth(p*2)}" transform="translate(${1860-tw} ${52-(1-smooth(p))*14})">
    <rect width="${tw}" height="44" rx="4" fill="#141110" opacity=".93"/>
    <text x="${tw/2}" y="30" text-anchor="middle" font-family="Inter" font-weight="800" font-size="${fs}" letter-spacing="3.2" fill="#f4efe6">${text}</text></g>`;
}

function stamp(text,x,y,ang,p=1,fs=46){
  const tw=text.length*fs*0.7+50, th=fs*1.7;
  const sc=1+ (1-outBack(Math.min(1,p*1.3)))*0.9;
  const id=uid('rough');
  return `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${sc})" opacity="${smooth(p*3)}">
   <filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.2 1.45"/><feComposite in="SourceGraphic" operator="in"/></filter>
   <g filter="url(#${id})">
    <rect x="${-tw/2}" y="${-th/2}" width="${tw}" height="${th}" rx="10" fill="none" stroke="#c8231e" stroke-width="7"/>
    <rect x="${-tw/2+12}" y="${-th/2+12}" width="${tw-24}" height="${th-24}" rx="5" fill="none" stroke="#c8231e" stroke-width="2.5"/>
    <text x="0" y="${fs*0.36}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${fs}" letter-spacing="4" fill="#c8231e">${text}</text>
   </g></g>`;
}

// =====================================================================
// SCENE A — cold open: moody adult under stadium lights
// =====================================================================
function figurePaths(){
  // realistic proportions, seen from the front-low, arms raised with a cup
  return `
  <path d="M640 1090 C650 900 690 790 760 742 C820 705 880 690 910 680 L1010 680 C1040 690 1100 705 1160 742 C1230 790 1270 900 1280 1090Z"/>
  <path d="M915 610 L905 690 Q960 715 1015 690 L1005 610Z"/>
  <path d="M893 520 C888 450 920 405 962 403 C1010 401 1036 445 1032 515 C1030 560 1015 600 990 622 C975 634 948 636 932 624 C908 606 896 570 893 520Z"/>
  <path d="M890 470 C886 418 920 382 965 382 C1012 382 1040 418 1036 470 C1030 440 1010 425 990 430 C960 420 930 425 905 445Z"/>
  <ellipse cx="892" cy="525" rx="12" ry="22"/><ellipse cx="1033" cy="525" rx="12" ry="22"/>
  <path d="M770 760 C720 700 690 600 700 470 C705 420 740 405 760 440 C770 520 790 600 835 690Z"/>
  <path d="M1150 760 C1200 700 1230 600 1220 470 C1215 420 1180 405 1160 440 C1150 520 1130 600 1085 690Z"/>
  <path d="M700 470 C700 380 760 300 860 245 L885 280 C800 330 762 400 760 450Z"/>
  <path d="M1220 470 C1220 380 1160 300 1060 245 L1035 280 C1120 330 1158 400 1160 450Z"/>
  <ellipse cx="872" cy="258" rx="30" ry="34"/><ellipse cx="1048" cy="258" rx="30" ry="34"/>
  <path d="M880 120 L1040 120 C1040 210 1010 255 975 268 L975 300 C975 310 1000 318 1005 330 L915 330 C920 318 945 310 945 300 L945 268 C910 255 880 210 880 120Z"/>
  <path d="M880 140 C840 140 830 200 880 215 L884 200 C856 192 860 160 884 160Z"/>
  <path d="M1040 140 C1080 140 1090 200 1040 215 L1036 200 C1064 192 1060 160 1036 160Z"/>
  <rect x="905" y="328" width="110" height="26" rx="4"/>`;
}
function sceneA(t, o={}){
  const z=1+0.06*smooth(t/3.2);
  const fig=figurePaths();
  let conf='';
  let rnd=7; const R=()=>{rnd=(rnd*9301+49297)%233280;return rnd/233280};
  for(let i=0;i<110;i++){
    const x=R()*1920, y0=R()*1080, sp=40+R()*70, ph=R()*6;
    const y=(y0+t*sp)%1100-20, rot=(ph*60+t*200*(R()-.5));
    const c=['#f4d27a','#fff3d6','#e7b04a','#d8d8e8'][i%4];
    const s=0.5+R()*1.1;
    conf+=`<rect x="${x}" y="${y}" width="${10*s}" height="${5*s}" fill="${c}" opacity="${0.35+R()*0.5}" transform="rotate(${rot} ${x} ${y})"/>`;
  }
  let crowd='';
  rnd=3;
  for(let row=0;row<9;row++){
    const y=650+row*26, n=60+row*6;
    for(let i=0;i<n;i++){
      const x=(i+R()*0.8)/n*2000-40;
      const a=R();
      crowd+=`<circle cx="${x}" cy="${y+R()*12+Math.abs(x-960)*0.05}" r="${1.4+row*0.25+R()*1.5}" fill="${a>0.9?'#ffe9b8':'#8aa0c8'}" opacity="${a>0.9?0.9:0.16+R()*0.2}"/>`;
    }
  }
  return `<svg width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
   <radialGradient id="sky" cx="50%" cy="20%" r="80%"><stop offset="0" stop-color="#2b3a5a"/><stop offset=".55" stop-color="#121a2c"/><stop offset="1" stop-color="#06080f"/></radialGradient>
   <radialGradient id="flare" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".12" stop-color="#eef3ff" stop-opacity=".9"/><stop offset=".4" stop-color="#9fb4ff" stop-opacity=".25"/><stop offset="1" stop-color="#9fb4ff" stop-opacity="0"/></radialGradient>
   <linearGradient id="beamL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".38"/><stop offset="1" stop-color="#dfe8ff" stop-opacity="0"/></linearGradient>
   <linearGradient id="beamR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2b4" stop-opacity=".34"/><stop offset="1" stop-color="#ffe2b4" stop-opacity="0"/></linearGradient>
   <linearGradient id="shirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1216"/><stop offset="1" stop-color="#14070a"/></linearGradient>
   <linearGradient id="rimC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".5" stop-color="#ffe9c9"/><stop offset="1" stop-color="#cfe0ff"/></linearGradient>
   <radialGradient id="haze" cx="50%" cy="85%" r="60%"><stop offset="0" stop-color="#5d6f9c" stop-opacity=".45"/><stop offset="1" stop-color="#5d6f9c" stop-opacity="0"/></radialGradient>
   <radialGradient id="cupG" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff5d0"/><stop offset=".35" stop-color="#e8b84e"/><stop offset="1" stop-color="#6a4410"/></radialGradient>
   <mask id="rimMaskR"><g fill="#fff">${fig}</g><g fill="#000" transform="translate(-9 7)">${fig}</g></mask>
   <mask id="rimMaskL"><g fill="#fff">${fig}</g><g fill="#000" transform="translate(9 7)">${fig}</g></mask>
   <filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter>
   <filter id="blur2"><feGaussianBlur stdDeviation="1.6"/></filter>
   <filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g transform="translate(960 540) scale(${z}) translate(-960 -540)">
  <rect width="1920" height="1080" fill="url(#sky)"/>
  <!-- stadium bowl -->
  <path d="M-40 640 Q960 520 1960 640 L1960 1100 L-40 1100Z" fill="#0d1220"/>
  <path d="M-40 600 Q960 470 1960 600 L1960 650 Q960 530 -40 650Z" fill="#18213a"/>
  <path d="M-40 560 Q960 440 1960 560 L1960 600 Q960 480 -40 600Z" fill="#101727"/>
  <g filter="url(#blur2)">${crowd}</g>
  <!-- roof edge -->
  <path d="M-40 470 Q960 380 1960 470 L1960 490 Q960 400 -40 490Z" fill="#070a12"/>
  <!-- floodlight towers -->
  ${[260,1660].map((x,i)=>`<g><rect x="${x-6}" y="140" width="12" height="360" fill="#06080e"/>
     <rect x="${x-70}" y="110" width="140" height="60" rx="4" fill="#0b0f18"/>
     ${[0,1,2,3].map(c=>[0,1].map(r=>`<circle cx="${x-52+c*35}" cy="${125+r*28}" r="11" fill="#fffdf4"/>`).join('')).join('')}
     <circle cx="${x}" cy="140" r="${330+ (i?20:0)}" fill="url(#flare)" opacity=".85"/>
   </g>`).join('')}
  <path d="M190 150 L330 140 L1060 1080 L520 1080Z" fill="url(#beamL)"/>
  <path d="M1730 150 L1590 140 L860 1080 L1400 1080Z" fill="url(#beamR)"/>
  <rect width="1920" height="1080" fill="url(#haze)"/>
  <g filter="url(#blur6)" opacity=".7">${conf}</g>
  <!-- the man -->
  <g fill="url(#shirt)">${fig}</g>
  <!-- faint cool fill on body planes -->
  <g fill="#1d2438" opacity=".55"><path d="M893 520 C888 450 920 405 962 403 C1010 401 1036 445 1032 515 C1030 560 1015 600 990 622 C975 634 948 636 932 624 C908 606 896 570 893 520Z"/></g>
  <path d="M905 470 C930 452 990 452 1018 470" stroke="#0a0a10" stroke-width="10" fill="none" opacity=".6"/>
  <rect width="1920" height="1080" fill="url(#rimC)" mask="url(#rimMaskR)" filter="url(#glow)"/>
  <rect width="1920" height="1080" fill="#ffc98a" mask="url(#rimMaskL)" opacity=".75"/>
  <!-- cup catches the light -->
  <path d="M880 120 L1040 120 C1040 210 1010 255 975 268 L975 300 C975 310 1000 318 1005 330 L915 330 C920 318 945 310 945 300 L945 268 C910 255 880 210 880 120Z" fill="url(#cupG)" stroke="#2a1a08" stroke-width="3"/>
  <path d="M905 135 C905 190 925 230 950 245" stroke="#fffbe8" stroke-width="7" fill="none" opacity=".8" stroke-linecap="round"/>
  <path d="M880 140 C840 140 830 200 880 215 L884 200 C856 192 860 160 884 160Z" fill="#b8842c" stroke="#2a1a08" stroke-width="2.5"/>
  <path d="M1040 140 C1080 140 1090 200 1040 215 L1036 200 C1064 192 1060 160 1036 160Z" fill="#8a5c1a" stroke="#2a1a08" stroke-width="2.5"/>
  <rect x="905" y="328" width="110" height="26" rx="4" fill="#3a2a18" stroke="#1a1008" stroke-width="2"/>
  <ellipse cx="960" cy="122" rx="80" ry="12" fill="#5a3a10" stroke="#2a1a08" stroke-width="3"/>
  <circle cx="1000" cy="150" r="90" fill="url(#flare)" opacity=".35"/>
  <!-- hands over the cup's handles (in shadow, warm edge) -->
  <ellipse cx="872" cy="258" rx="30" ry="34" fill="#1b1010"/><path d="M846 250 a30 34 0 0 1 22 -30" stroke="#ffc98a" stroke-width="4" fill="none"/>
  <ellipse cx="1048" cy="258" rx="30" ry="34" fill="#1b1010"/><path d="M1074 250 a30 34 0 0 0 -22 -30" stroke="#dbe6ff" stroke-width="4" fill="none"/>
  </g>
  </svg>`;
}

// =====================================================================
// SCENE C — the baby in the crib, warm Madeira room
// =====================================================================
function madeiraView(x,y,w,h,id){
  // window view: golden-hour sky, sea, terraced hills with white houses
  let houses='';
  let r=11; const R=()=>{r=(r*9301+49297)%233280;return r/233280};
  for(let i=0;i<26;i++){
    const hx=x+R()*w, hy=y+h*0.52+R()*h*0.3, s=10+R()*14;
    houses+=`<rect x="${hx}" y="${hy}" width="${s*1.3}" height="${s}" fill="#f6efe2" stroke="#6a4a3a" stroke-width="1"/>
             <path d="M${hx-2} ${hy} L${hx+s*0.65} ${hy-s*0.5} L${hx+s*1.3+2} ${hy}Z" fill="#c8572e"/>`;
  }
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>
  <g clip-path="url(#${id})">
   <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#vsky)"/>
   <circle cx="${x+w*0.72}" cy="${y+h*0.34}" r="${h*0.07}" fill="#fff1c4"/>
   <circle cx="${x+w*0.72}" cy="${y+h*0.34}" r="${h*0.16}" fill="#fff1c4" opacity=".25"/>
   <rect x="${x}" y="${y+h*0.42}" width="${w}" height="${h*0.2}" fill="#4f8fb0"/>
   <path d="M${x} ${y+h*0.45} H${x+w}" stroke="#a9d3e0" stroke-width="2" opacity=".7"/>
   <path d="M${x+w*0.55} ${y+h*0.47} h${w*0.3}" stroke="#ffe7b0" stroke-width="3" opacity=".7"/>
   <path d="M${x-20} ${y+h*0.62} C${x+w*0.2} ${y+h*0.4} ${x+w*0.45} ${y+h*0.46} ${x+w*0.6} ${y+h*0.55} C${x+w*0.8} ${y+h*0.5} ${x+w} ${y+h*0.5} ${x+w+20} ${y+h*0.56} V${y+h+5} H${x-20}Z" fill="#6f9a4c"/>
   <path d="M${x-20} ${y+h*0.78} C${x+w*0.3} ${y+h*0.62} ${x+w*0.6} ${y+h*0.7} ${x+w+20} ${y+h*0.66} V${y+h+5} H${x-20}Z" fill="#557d3a"/>
   ${houses}
   <path d="M${x+w*0.08} ${y+h} C${x+w*0.1} ${y+h*0.8} ${x+w*0.06} ${y+h*0.7} ${x+w*0.1} ${y+h*0.62}" stroke="#4a3220" stroke-width="5" fill="none"/>
   ${[[-50,-14],[-20,-30],[15,-28],[45,-10],[-40,12]].map(([dx,dy])=>`<path d="M${x+w*0.1} ${y+h*0.62} q${dx*0.6} ${dy-14} ${dx} ${dy}" stroke="#3f6b2c" stroke-width="10" fill="none" stroke-linecap="round"/>`).join('')}
  </g>`;
}

function wallpaper(){
  // small diamond + dot motif
  return `<pattern id="wp" width="70" height="70" patternUnits="userSpaceOnUse">
    <rect width="70" height="70" fill="#e9b97c"/>
    <path d="M35 14 l9 13 l-9 13 l-9 -13Z" fill="#dfa866"/>
    <circle cx="0" cy="62" r="3.4" fill="#d79a5a"/><circle cx="70" cy="62" r="3.4" fill="#d79a5a"/>
    <path d="M35 33 l0 0" stroke="#c98f50"/>
  </pattern>
  <pattern id="panel" width="140" height="200" patternUnits="userSpaceOnUse">
    <rect width="140" height="200" fill="#b0643a"/>
    <rect x="14" y="22" width="112" height="150" rx="6" fill="#a95d34" stroke="#8a4524" stroke-width="3"/>
    <path d="M17 25 h106" stroke="#c97c4e" stroke-width="2"/>
  </pattern>
  <pattern id="boards" width="1920" height="60" patternUnits="userSpaceOnUse"><rect width="1920" height="60" fill="#9a5a34"/></pattern>`;
}

function babyHair(cx,cy,r){
  return `<path d="M${cx-r*0.32} ${cy-r*0.86} C${cx-r*0.2} ${cy-r*1.18} ${cx+r*0.05} ${cy-r*1.2} ${cx+r*0.02} ${cy-r*0.97}
     C${cx+r*0.12} ${cy-r*1.18} ${cx+r*0.38} ${cy-r*1.12} ${cx+r*0.3} ${cy-r*0.88}
     C${cx+r*0.12} ${cy-r*0.98} ${cx-r*0.12} ${cy-r*0.98} ${cx-r*0.32} ${cy-r*0.86}Z" fill="#3b261b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
   <path d="M${cx-r*0.55} ${cy-r*0.72} q${r*0.1} ${-r*0.14} ${r*0.22} ${-r*0.1}" stroke="#3b261b" stroke-width="${r*0.05}" fill="none" stroke-linecap="round"/>
   <path d="M${cx+r*0.48} ${cy-r*0.74} q${-r*0.08} ${-r*0.14} ${-r*0.2} ${-r*0.1}" stroke="#3b261b" stroke-width="${r*0.05}" fill="none" stroke-linecap="round"/>`;
}

function crib(cx,cy,babySvg,frontOnly=false){
  // cx = crib centre x, cy = top rail y. returns [back, front]
  const w=620, h=300;
  const x0=cx-w/2, x1=cx+w/2;
  const wood='#e1a866', woodS='#bf7f45', woodD='#94582b';
  let back=`<rect x="${x0+10}" y="${cy-20}" width="${w-20}" height="${h}" fill="#7e4b2a" opacity=".0"/>
   <rect x="${x0+12}" y="${cy-30}" width="${w-24}" height="22" rx="8" fill="${woodS}" stroke="${INK}" stroke-width="3"/>`;
  // mattress + blanket at back
  back+=`<rect x="${x0+20}" y="${cy+150}" width="${w-40}" height="60" rx="14" fill="#f3ead8" stroke="${INK}" stroke-width="3"/>`;
  let front='';
  // vertical bars
  for(let i=0;i<=12;i++){
    const bx=x0+30+i*(w-60)/12;
    front+=`<rect x="${bx-8}" y="${cy+10}" width="16" height="${h-60}" rx="7" fill="${wood}" stroke="${INK}" stroke-width="2.6"/>
            <rect x="${bx+1}" y="${cy+14}" width="5" height="${h-68}" rx="2" fill="${woodS}"/>`;
  }
  // blanket draped over the rail (left part)
  front+=`<path d="M${x0+40} ${cy-6} L${x0+250} ${cy-6} C${x0+262} ${cy+60} ${x0+250} ${cy+150} ${x0+262} ${cy+182} L${x0+214} ${cy+170} L${x0+182} ${cy+190} L${x0+150} ${cy+170} L${x0+118} ${cy+190} L${x0+86} ${cy+170} L${x0+54} ${cy+186} C${x0+46} ${cy+120} ${x0+52} ${cy+60} ${x0+40} ${cy-6}Z"
     fill="#7fb7c9" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
   <path d="M${x0+60} ${cy+40} H${x0+246} M${x0+62} ${cy+110} H${x0+250}" stroke="#f6f0e2" stroke-width="10" opacity=".9"/>
   <path d="M${x0+180} ${cy} C${x0+190} ${cy+70} ${x0+186} ${cy+130} ${x0+196} ${cy+180}" stroke="#5e95a8" stroke-width="16" opacity=".55" fill="none"/>`;
  // top rail
  front+=`<rect x="${x0}" y="${cy-14}" width="${w}" height="30" rx="12" fill="${wood}" stroke="${INK}" stroke-width="3.2"/>
    <rect x="${x0+8}" y="${cy+4}" width="${w-16}" height="8" rx="4" fill="${woodS}"/>
    <path d="M${x0+14} ${cy-6} H${x1-14}" stroke="#f6cf98" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <rect x="${x0}" y="${cy+h-56}" width="${w}" height="26" rx="10" fill="${woodS}" stroke="${INK}" stroke-width="3"/>`;
  // posts with knobs
  for(const px of [x0-14,x1+14]){
    front+=`<rect x="${px-17}" y="${cy-40}" width="34" height="${h+46}" rx="10" fill="${wood}" stroke="${INK}" stroke-width="3.2"/>
      <rect x="${px+3}" y="${cy-34}" width="9" height="${h+34}" rx="4" fill="${woodS}"/>
      <circle cx="${px}" cy="${cy-54}" r="22" fill="${wood}" stroke="${INK}" stroke-width="3.2"/>
      <path d="M${px-10} ${cy-62} a12 12 0 0 1 12 -8" stroke="#f6cf98" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="${px+8}" cy="${cy-48}" r="8" fill="${woodS}" opacity=".8"/>`;
  }
  return [back,front];
}

function sceneC(t, o={}){
  const T=o.T||4.2;
  const k=smooth(t/T);
  const z=1.0+0.055*k, px=-18*k;
  const blink = (o.blinkAt!=null && Math.abs(t-o.blinkAt)<0.09);
  // ---- baby ----
  const bx=1010, by=610, br=118;
  const head=face(bx,by,br,{expr: blink?'closed':(o.expr||'wonder'), hair:babyHair, eyeRy:0.17, eyeRx:0.115, ex:-3, eyy:-2, browTilt:-0.4, browGap:0.2});
  const onesie='#f7f1e4', onesieS='#d9cfba';
  const body=`
   <path d="M${bx-150} 900 C${bx-150} 790 ${bx-110} 720 ${bx} 715 C${bx+110} 720 ${bx+150} 790 ${bx+150} 900Z" fill="${onesie}" stroke="${INK}" stroke-width="3"/>
   <path d="M${bx+60} 730 C${bx+120} 760 ${bx+140} 820 ${bx+150} 900 L${bx+90} 900 C${bx+90} 820 ${bx+80} 770 ${bx+60} 730Z" fill="${onesieS}"/>
   ${[0,1,2].map(i=>`<path d="M${bx-140+i*6} ${790+i*40} H${bx+140-i*4}" stroke="#9cc6d3" stroke-width="9" opacity=".75"/>`).join('')}
   <path d="M${bx-38} 718 q38 26 76 0" fill="none" stroke="${INK}" stroke-width="3"/>
  `;
  // arms (sleeves) from shoulders to the rail, hands over the rail
  const railY=760;
  const arms=`
   <path d="M${bx-120} 760 C${bx-150} 750 ${bx-178} 752 ${bx-190} ${railY-10} L${bx-150} ${railY-28} C${bx-140} ${railY-36} ${bx-120} ${railY-32} ${bx-100} 748Z" fill="${onesie}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
   <path d="M${bx+120} 760 C${bx+150} 750 ${bx+178} 752 ${bx+190} ${railY-10} L${bx+150} ${railY-28} C${bx+140} ${railY-36} ${bx+120} ${railY-32} ${bx+100} 748Z" fill="${onesieS}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  const hands=`
   <g>${babyHandOnRail(bx-172,railY-6,-1)}</g><g>${babyHandOnRail(bx+172,railY-6,1)}</g>`;
  const [cribBack,cribFront]=crib(980,railY);

  // mobile above crib (stars + little moon), sways
  const sw=Math.sin(t*1.3)*4;
  const mobile=`<g transform="rotate(${sw} 980 120)">
    <path d="M980 60 V150" stroke="${INK}" stroke-width="3"/>
    <path d="M860 160 Q980 140 1100 160" stroke="#b07a48" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M860 160 Q980 140 1100 160" stroke="${INK}" stroke-width="2" fill="none" opacity=".5"/>
    ${[[870,250,'star','#f4cf5d'],[935,215,'moon','#f6e7b4'],[1030,230,'star','#e99a6a'],[1092,262,'star','#9fd0dc']].map(([x,y,k,c])=>`<path d="M${x} 158 V${y-26}" stroke="${INK}" stroke-width="2"/>`+(k==='star'?
       `<path d="M${x} ${y-26} l8 17 l19 2 l-14 12 l4 19 l-17 -10 l-17 10 l4 -19 l-14 -12 l19 -2Z" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`:
       `<path d="M${x+8} ${y-30} a24 24 0 1 0 14 40 a18 18 0 1 1 -14 -40Z" fill="${c}" stroke="${INK}" stroke-width="2.6"/>`)).join('')}
  </g>`;

  // ---- room ----
  const room=`
  <defs>
   ${wallpaper()}
   <linearGradient id="vsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8db3d6"/><stop offset=".55" stop-color="#f2c79a"/><stop offset="1" stop-color="#f7dbb2"/></linearGradient>
   <radialGradient id="lampGlow" r=".5"><stop offset="0" stop-color="#ffe6a8" stop-opacity=".75"/><stop offset=".5" stop-color="#ffcf7a" stop-opacity=".22"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
   <radialGradient id="winGlow" r=".5"><stop offset="0" stop-color="#fff0cf" stop-opacity=".45"/><stop offset="1" stop-color="#fff0cf" stop-opacity="0"/></radialGradient>
   <linearGradient id="cornerL" x1="0" x2="1"><stop offset="0" stop-color="#3a1a0a" stop-opacity=".45"/><stop offset="1" stop-color="#3a1a0a" stop-opacity="0"/></linearGradient>
   <linearGradient id="cornerR" x1="1" x2="0"><stop offset="0" stop-color="#3a1a0a" stop-opacity=".5"/><stop offset="1" stop-color="#3a1a0a" stop-opacity="0"/></linearGradient>
   <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e4f2b"/><stop offset="1" stop-color="#b06b3c"/></linearGradient>
   <linearGradient id="ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2e18" stop-opacity=".55"/><stop offset="1" stop-color="#5a2e18" stop-opacity="0"/></linearGradient>
   <radialGradient id="rugG" r=".5"><stop offset="0" stop-color="#c2483a"/><stop offset="1" stop-color="#a23a2f"/></radialGradient>
  </defs>
  <!-- back wall -->
  <rect x="0" y="0" width="1920" height="790" fill="url(#wp)"/>
  <rect x="0" y="0" width="1920" height="200" fill="url(#ceil)"/>
  <!-- crown moulding -->
  <rect x="0" y="0" width="1920" height="34" fill="#f1dcb8"/><rect x="0" y="34" width="1920" height="8" fill="#c99863"/>
  <path d="M0 42 H1920" stroke="${INK}" stroke-width="2.5"/>
  <!-- dado + panelling -->
  <rect x="0" y="560" width="1920" height="230" fill="url(#panel)"/>
  <rect x="0" y="548" width="1920" height="18" fill="#d89c64" stroke="${INK}" stroke-width="2.5"/>
  <rect x="0" y="566" width="1920" height="6" fill="#7a3e1e" opacity=".5"/>
  <rect x="0" y="772" width="1920" height="24" fill="#6e3a1c" stroke="${INK}" stroke-width="2.5"/>
  <!-- floor -->
  <rect x="0" y="796" width="1920" height="290" fill="url(#floorG)"/>
  ${Array.from({length:22},(_,i)=>{const x=-900+i*170;return `<path d="M${960+(x-960)*0.45} 796 L${x} 1080" stroke="#6f3a1d" stroke-width="3" opacity=".7"/>`}).join('')}
  ${[850,920,1010].map(y=>`<path d="M0 ${y} H1920" stroke="#7a4122" stroke-width="2" opacity=".35"/>`).join('')}
  <!-- rug -->
  <ellipse cx="980" cy="985" rx="560" ry="92" fill="url(#rugG)" stroke="${INK}" stroke-width="3"/>
  <ellipse cx="980" cy="985" rx="510" ry="74" fill="none" stroke="#f0c46a" stroke-width="6" stroke-dasharray="22 12"/>
  <ellipse cx="980" cy="985" rx="440" ry="56" fill="none" stroke="#7a2a22" stroke-width="4"/>
  <!-- window -->
  <g>
   <rect x="180" y="130" width="420" height="380" rx="6" fill="#f3e4c8" stroke="${INK}" stroke-width="3.5"/>
   ${madeiraView(205,155,370,330,'vclip')}
   <rect x="383" y="155" width="14" height="330" fill="#f3e4c8" stroke="${INK}" stroke-width="2.5"/>
   <rect x="205" y="312" width="370" height="12" fill="#f3e4c8" stroke="${INK}" stroke-width="2.5"/>
   <path d="M215 170 l60 90 M230 170 l30 45" stroke="#fff" stroke-width="6" opacity=".35" stroke-linecap="round"/>
   <rect x="160" y="508" width="460" height="22" rx="4" fill="#efdcb8" stroke="${INK}" stroke-width="3"/>
   <!-- pot on the sill -->
   <path d="M520 508 l8 -40 h44 l8 40Z" fill="#c8572e" stroke="${INK}" stroke-width="3"/>
   ${[-1,0,1].map(i=>`<ellipse cx="${550+i*16}" cy="${452-Math.abs(i)*-6}" rx="14" ry="10" fill="#d23f6a" stroke="${INK}" stroke-width="2.4"/>`).join('')}
   <path d="M532 470 q-14 -10 -20 -26 M566 470 q16 -8 22 -24" stroke="#3f6b2c" stroke-width="6" fill="none" stroke-linecap="round"/>
   <!-- curtains -->
   <path d="M128 108 C160 250 150 420 120 560 L210 560 C196 420 206 250 214 108Z" fill="#b8402f" stroke="${INK}" stroke-width="3"/>
   <path d="M150 130 C170 280 164 420 150 550 M184 130 C196 260 192 420 186 550" stroke="#8e2c21" stroke-width="5" fill="none"/>
   <path d="M652 108 C620 250 630 420 660 560 L570 560 C584 420 574 250 566 108Z" fill="#b8402f" stroke="${INK}" stroke-width="3"/>
   <path d="M630 130 C610 280 616 420 630 550 M596 130 C584 260 588 420 594 550" stroke="#8e2c21" stroke-width="5" fill="none"/>
   <rect x="100" y="96" width="580" height="16" rx="8" fill="#7a4524" stroke="${INK}" stroke-width="3"/>
   <circle cx="100" cy="104" r="13" fill="#7a4524" stroke="${INK}" stroke-width="3"/><circle cx="680" cy="104" r="13" fill="#7a4524" stroke="${INK}" stroke-width="3"/>
  </g>
  <ellipse cx="390" cy="640" rx="330" ry="230" fill="url(#winGlow)"/>
  <!-- framed picture (a little painting of a boat on the bay) -->
  <g transform="rotate(-1.5 1470 270)">
   <path d="M1470 140 L1420 190 M1470 140 L1520 190" stroke="${INK}" stroke-width="2"/>
   <circle cx="1470" cy="140" r="5" fill="#8a6a40" stroke="${INK}" stroke-width="2"/>
   <rect x="1355" y="185" width="230" height="180" rx="4" fill="#6b3b1d" stroke="${INK}" stroke-width="3.2"/>
   <rect x="1372" y="202" width="196" height="146" fill="#f3e9d4" stroke="#3d2010" stroke-width="2"/>
   <rect x="1386" y="216" width="168" height="118" fill="#a8d0e0"/>
   <rect x="1386" y="282" width="168" height="52" fill="#3f7ea0"/>
   <path d="M1386 282 C1420 262 1450 268 1474 282Z" fill="#6f9a4c"/>
   <path d="M1470 296 h50 l-8 12 h-34Z" fill="#c8572e" stroke="${INK}" stroke-width="2"/>
   <path d="M1494 296 v-38 l20 30Z" fill="#fbf6ea" stroke="${INK}" stroke-width="2"/>
   <circle cx="1528" cy="238" r="11" fill="#f6d36a"/>
   <rect x="1355" y="185" width="230" height="180" rx="4" fill="none" stroke="#a46a3c" stroke-width="5" opacity=".6" transform="translate(4 4) scale(1)"/>
   <rect x="1360" y="370" width="230" height="14" fill="#000" opacity=".12"/>
  </g>
  <!-- small shelf with jars + a tiny photo -->
  <g>
   <rect x="1300" y="455" width="340" height="16" rx="3" fill="#8a4e28" stroke="${INK}" stroke-width="3"/>
   <path d="M1330 471 l14 26 M1610 471 l-14 26" stroke="${INK}" stroke-width="4"/>
   <rect x="1318" y="405" width="42" height="50" rx="8" fill="#9fd0dc" stroke="${INK}" stroke-width="2.6"/><rect x="1314" y="398" width="50" height="12" rx="3" fill="#c8572e" stroke="${INK}" stroke-width="2.4"/>
   <rect x="1372" y="418" width="34" height="37" rx="7" fill="#f2c94c" stroke="${INK}" stroke-width="2.6"/>
   <rect x="1426" y="382" width="64" height="73" rx="3" fill="#7a4524" stroke="${INK}" stroke-width="2.6" transform="rotate(4 1458 418)"/>
   <rect x="1436" y="392" width="44" height="53" fill="#e7d4ad" transform="rotate(4 1458 418)"/>
   <circle cx="1450" cy="414" r="7" fill="#8a5a3a" transform="rotate(4 1458 418)"/><circle cx="1466" cy="416" r="7" fill="#5a3a2a" transform="rotate(4 1458 418)"/>
   <path d="M1520 455 c0 -40 20 -50 30 -50 s30 10 30 50Z" fill="#fff" stroke="${INK}" stroke-width="2.6"/>
   <path d="M1540 420 l10 -4 l10 4 l-3 12 h-14Z" fill="#2a1c16" opacity=".85"/>
  </g>
  <!-- dresser + lamp at right -->
  <g>
   <rect x="1440" y="600" width="300" height="200" rx="6" fill="#a2602f" stroke="${INK}" stroke-width="3.2"/>
   <rect x="1440" y="600" width="300" height="20" rx="6" fill="#c07a44" stroke="${INK}" stroke-width="3"/>
   <rect x="1462" y="636" width="256" height="66" rx="5" fill="#b56d39" stroke="${INK}" stroke-width="2.6"/>
   <rect x="1462" y="714" width="256" height="66" rx="5" fill="#b56d39" stroke="${INK}" stroke-width="2.6"/>
   <circle cx="1590" cy="669" r="7" fill="#f0c46a" stroke="${INK}" stroke-width="2"/><circle cx="1590" cy="747" r="7" fill="#f0c46a" stroke="${INK}" stroke-width="2"/>
   <rect x="1680" y="620" width="60" height="180" fill="#6e3a1c" opacity=".35"/>
   <ellipse cx="1590" cy="420" rx="300" ry="260" fill="url(#lampGlow)"/>
   <rect x="1600" y="520" width="12" height="80" fill="#c9a46a" stroke="${INK}" stroke-width="2.4"/>
   <path d="M1586 600 h40 l6 -10 h-52Z" fill="#c9a46a" stroke="${INK}" stroke-width="2.4"/>
   <path d="M1556 520 L1572 450 H1640 L1656 520Z" fill="#f6e2b0" stroke="${INK}" stroke-width="3"/>
   <path d="M1556 520 H1656" stroke="#e6b860" stroke-width="5"/>
   <path d="M1610 452 L1620 518" stroke="#fff6d8" stroke-width="10" opacity=".6"/>
   <!-- a little white-and-black toy ball on the dresser -->
   <circle cx="1500" cy="576" r="24" fill="#fbf8f0" stroke="${INK}" stroke-width="3"/>
   <path d="M1500 566 l9 6 l-3 10 h-12 l-3 -10Z" fill="#2a1c16"/>
   <path d="M1478 570 l6 -2 M1522 570 l-6 -2 M1490 594 l4 -6 M1510 594 l-4 -6" stroke="#2a1c16" stroke-width="3"/>
  </g>
  <!-- corner darkening -->
  <rect x="0" y="0" width="260" height="1080" fill="url(#cornerL)"/>
  <rect x="1660" y="0" width="260" height="1080" fill="url(#cornerR)"/>
  `;
  const shadow=`<ellipse cx="985" cy="1040" rx="420" ry="34" fill="#3a140a" opacity=".38"/>`;
  // crib legs reach floor
  const legs=`<rect x="652" y="1000" width="30" height="50" rx="6" fill="#bf7f45" stroke="${INK}" stroke-width="3"/><rect x="1278" y="1000" width="30" height="50" rx="6" fill="#bf7f45" stroke="${INK}" stroke-width="3"/>`;
  const babyG=`${body}${arms}<g>${head}</g>`;

  const pills = o.noUi?'' :
     pill('YOU · AGE 0', 1000, 372, {p:o.pYou??1, ang:-5, tx:1010, ty:462, fs:34, bend:8}) +
     pill('1985', 450, 650, {p:o.p1985??1, ang:6, fs:42});

  return `<svg width="1920" height="1080" viewBox="0 0 1920 1080">
   <g transform="translate(960 560) scale(${z}) translate(${-960+px} -560)">
    ${room}
    ${mobile}
    ${shadow}${legs}
    ${cribBack}
    ${babyG}
    ${cribFront}
    ${hands}
    ${pills}
   </g>
   ${o.noUi?'':placeTag('FUNCHAL · MADEIRA', o.pTag??1)}
  </svg>`;
}
function babyHandOnRail(x,y,sg){
  // chubby little fist wrapped over the rail: back of hand + 3 finger bumps
  const skin='#f2c39a', s2='#dc9f78';
  return `<g transform="translate(${x} ${y}) scale(${sg} 1)">
    <path d="M-30 6 C-32 -18 -14 -30 4 -30 C24 -30 34 -16 34 2 L34 22 C24 30 -22 30 -30 22Z" fill="${skin}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-28 22 C-30 30 -20 36 -12 30 C-8 38 4 38 6 30 C10 38 22 38 24 29 C30 34 36 28 34 20" fill="${skin}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-12 22 v8 M6 22 v8" stroke="${s2}" stroke-width="3" stroke-linecap="round"/>
    <path d="M20 -22 C32 -12 34 4 30 18" stroke="${s2}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M-18 -18 c6 -6 14 -8 20 -8" stroke="#fff" stroke-width="4" opacity=".35" stroke-linecap="round" fill="none"/>
  </g>`;
}

// =====================================================================
// CHIBI PERSON (family line-up)
// =====================================================================
function person(o){
  // o: x (feet centre), y (feet), h (total height), headR, skin, shirt, shirtS, pants, shoes, hair(fn), expr, dress, armsHold(svg)
  const {x,y}=o; const h=o.h, r=o.headR;
  const skin=o.skin||'#e9b48a', skinS=o.skinS||'#c98d66';
  const headCy=y-h+r;
  const neckY=headCy+r*0.92;
  const bodyTop=neckY+4;
  const bodyH=(y-bodyTop)*0.55;
  const legTop=bodyTop+bodyH-4;
  const sw=o.sw||r*0.95; // half shoulder width
  const hip=sw*0.86;
  let s='';
  // legs
  const legW=sw*0.42, legGap=sw*0.08;
  if(!o.dress){
    for(const sg of [-1,1]){
      const lx=x+sg*(legGap+legW/2);
      s+=`<rect x="${lx-legW/2}" y="${legTop}" width="${legW}" height="${y-legTop-10}" rx="${legW*0.3}" fill="${o.pants}" stroke="${INK}" stroke-width="3"/>`;
      if(sg>0) s+=`<rect x="${lx}" y="${legTop+6}" width="${legW*0.45}" height="${y-legTop-22}" rx="4" fill="#000" opacity=".16"/>`;
    }
  } else {
    // dress + bare shins
    for(const sg of [-1,1]){
      const lx=x+sg*(legGap+legW/2);
      s+=`<rect x="${lx-legW*0.38}" y="${legTop+20}" width="${legW*0.76}" height="${y-legTop-30}" rx="${legW*0.3}" fill="${skin}" stroke="${INK}" stroke-width="3"/>`;
    }
  }
  // shoes
  for(const sg of [-1,1]){
    const lx=x+sg*(legGap+legW/2);
    s+=`<path d="M${lx-legW*0.62} ${y} C${lx-legW*0.62} ${y-22} ${lx+legW*0.62} ${y-22} ${lx+legW*0.62+sg*6} ${y-2} L${lx+legW*0.62+sg*6} ${y+2} H${lx-legW*0.62}Z" fill="${o.shoes||'#3a2a22'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  // torso / dress
  const tb=legTop+ (o.dress? bodyH*0.9 : 14);
  const tW=o.dress?hip*1.25:hip;
  const td=`M${x-sw} ${bodyTop+r*0.25} C${x-sw} ${bodyTop} ${x-sw*0.6} ${bodyTop-2} ${x} ${bodyTop-2} C${x+sw*0.6} ${bodyTop-2} ${x+sw} ${bodyTop} ${x+sw} ${bodyTop+r*0.25} L${x+tW} ${tb} Q${x} ${tb+8} ${x-tW} ${tb}Z`;
  const cid=uid('tc');
  s+=`<clipPath id="${cid}"><path d="${td}"/></clipPath><path d="${td}" fill="${o.shirt}"/>
      <g clip-path="url(#${cid})"><path d="M${x+sw*0.35} ${bodyTop-10} C${x+sw*0.55} ${bodyTop+bodyH*0.5} ${x+sw*0.5} ${tb} ${x+sw*0.45} ${tb+20} L${x+sw*2} ${tb+20} L${x+sw*2} ${bodyTop-10}Z" fill="${o.shirtS}"/>
      ${o.pattern?o.pattern(x,bodyTop,sw,tb):''}</g>
      <path d="${td}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  // collar / neckline
  s+=`<path d="M${x-r*0.32} ${bodyTop-1} Q${x} ${bodyTop+r*0.3} ${x+r*0.32} ${bodyTop-1}" fill="${skin}" stroke="${INK}" stroke-width="3"/>`;
  // arms
  const armLen=(tb-bodyTop)*0.95;
  if(!o.armsHold){
    for(const sg of [-1,1]){
      const ax=x+sg*(sw+2);
      const sleeve=o.sleeve??0.45;
      s+=`<path d="M${ax-sg*2} ${bodyTop+r*0.15} C${ax+sg*sw*0.32} ${bodyTop+r*0.2} ${ax+sg*sw*0.34} ${bodyTop+armLen*0.6} ${ax+sg*sw*0.26} ${bodyTop+armLen} L${ax+sg*sw*0.02} ${bodyTop+armLen} C${ax+sg*sw*0.06} ${bodyTop+armLen*0.6} ${ax} ${bodyTop+r*0.5} ${ax-sg*sw*0.1} ${bodyTop+r*0.4}Z" fill="${skin}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
      s+=`<path d="M${ax-sg*2} ${bodyTop+r*0.15} C${ax+sg*sw*0.32} ${bodyTop+r*0.2} ${ax+sg*sw*0.34} ${bodyTop+armLen*sleeve*0.8} ${ax+sg*sw*0.32} ${bodyTop+armLen*sleeve} L${ax+sg*sw*0.0} ${bodyTop+armLen*sleeve} C${ax} ${bodyTop+r*0.5} ${ax} ${bodyTop+r*0.5} ${ax-sg*sw*0.1} ${bodyTop+r*0.4}Z" fill="${sg>0?o.shirtS:o.shirt}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
      s+=hand(ax+sg*sw*0.15, bodyTop+armLen+r*0.08, r*0.0105*1.0, sg>0?-8:188, skin, skinS);
    }
  } else s+=o.armsHold(x,bodyTop,sw,r,skin,skinS);
  // neck
  s+=`<rect x="${x-r*0.2}" y="${headCy+r*0.7}" width="${r*0.4}" height="${r*0.4}" fill="${skinS}"/>`;
  if(o.backHair) s+=o.backHair(x,headCy,r);
  s+=face(x,headCy,r,{skin,skinS,expr:o.expr||'neutral',hair:o.hair,eyeRy:o.eyeRy??0.14,eyeRx:o.eyeRx??0.1,browTilt:o.browTilt||0,extra:o.faceExtra,blush:o.blush});
  return s;
}

// hair styles
const H={
  dad:(cx,cy,r)=>`<path d="M${cx-r*1.04} ${cy-r*0.05} C${cx-r*1.1} ${cy-r*0.9} ${cx-r*0.4} ${cy-r*1.18} ${cx+r*0.1} ${cy-r*1.12} C${cx+r*0.8} ${cy-r*1.1} ${cx+r*1.12} ${cy-r*0.7} ${cx+r*1.04} ${cy-r*0.05} C${cx+r*0.9} ${cy-r*0.45} ${cx+r*0.6} ${cy-r*0.55} ${cx+r*0.2} ${cy-r*0.5} C${cx-r*0.3} ${cy-r*0.6} ${cx-r*0.8} ${cy-r*0.5} ${cx-r*1.04} ${cy-r*0.05}Z" fill="#2b1c15" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M${cx-r*0.4} ${cy-r*0.95} q${r*0.3} ${-r*0.1} ${r*0.6} 0" stroke="#5a3d2c" stroke-width="${r*0.06}" fill="none" stroke-linecap="round"/>`,
  mum:(cx,cy,r)=>`<path d="M${cx-r*1.08} ${cy+r*0.1} C${cx-r*1.15} ${cy-r*0.95} ${cx-r*0.3} ${cy-r*1.22} ${cx+r*0.25} ${cy-r*1.12} C${cx+r*0.9} ${cy-r*1.0} ${cx+r*1.18} ${cy-r*0.5} ${cx+r*1.08} ${cy+r*0.1} C${cx+r*0.9} ${cy-r*0.5} ${cx+r*0.3} ${cy-r*0.72} ${cx-r*0.1} ${cy-r*0.62} C${cx-r*0.5} ${cy-r*0.55} ${cx-r*0.9} ${cy-r*0.3} ${cx-r*1.08} ${cy+r*0.1}Z" fill="#3a2117" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M${cx+r*0.2} ${cy-r*1.0} q${r*0.4} ${r*0.05} ${r*0.6} ${r*0.3}" stroke="#6b4231" stroke-width="${r*0.06}" fill="none" stroke-linecap="round"/>`,
  mumBack:(cx,cy,r)=>`<path d="M${cx-r*1.1} ${cy} C${cx-r*1.25} ${cy+r*0.9} ${cx-r*1.0} ${cy+r*1.45} ${cx-r*0.55} ${cy+r*1.5} L${cx+r*0.55} ${cy+r*1.5} C${cx+r*1.0} ${cy+r*1.45} ${cx+r*1.25} ${cy+r*0.9} ${cx+r*1.1} ${cy}Z" fill="#3a2117" stroke="${INK}" stroke-width="3"/>`,
  bro:(cx,cy,r)=>`<path d="M${cx-r*1.05} ${cy-r*0.05} C${cx-r*1.08} ${cy-r*0.7} ${cx-r*0.8} ${cy-r*1.0} ${cx-r*0.6} ${cy-r*1.05} L${cx-r*0.45} ${cy-r*1.28} L${cx-r*0.2} ${cy-r*1.08} L${cx+r*0.05} ${cy-r*1.32} L${cx+r*0.3} ${cy-r*1.08} L${cx+r*0.6} ${cy-r*1.22} L${cx+r*0.7} ${cy-r*0.98} C${cx+r*1.0} ${cy-r*0.8} ${cx+r*1.1} ${cy-r*0.4} ${cx+r*1.05} ${cy-r*0.05} C${cx+r*0.8} ${cy-r*0.5} ${cx+r*0.3} ${cy-r*0.58} ${cx} ${cy-r*0.55} C${cx-r*0.4} ${cy-r*0.58} ${cx-r*0.85} ${cy-r*0.45} ${cx-r*1.05} ${cy-r*0.05}Z" fill="#2e1d15" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  sisA:(cx,cy,r)=>`<path d="M${cx-r*1.12} ${cy+r*0.55} C${cx-r*1.25} ${cy-r*0.95} ${cx-r*0.2} ${cy-r*1.3} ${cx+r*0.2} ${cy-r*1.12} C${cx+r*1.0} ${cy-r*1.05} ${cx+r*1.25} ${cy-r*0.4} ${cx+r*1.12} ${cy+r*0.55} L${cx+r*0.88} ${cy+r*0.5} C${cx+r*0.92} ${cy-r*0.1} ${cx+r*0.7} ${cy-r*0.5} ${cx+r*0.1} ${cy-r*0.55} C${cx-r*0.2} ${cy-r*0.35} ${cx-r*0.6} ${cy-r*0.4} ${cx-r*0.88} ${cy-r*0.25} C${cx-r*0.95} ${cy+r*0.1} ${cx-r*0.9} ${cy+r*0.4} ${cx-r*0.88} ${cy+r*0.5}Z" fill="#4a2a1a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  sisB:(cx,cy,r)=>`<path d="M${cx-r*1.04} ${cy} C${cx-r*1.12} ${cy-r*0.95} ${cx-r*0.2} ${cy-r*1.22} ${cx+r*0.2} ${cy-r*1.12} C${cx+r*0.95} ${cy-r*1.02} ${cx+r*1.16} ${cy-r*0.45} ${cx+r*1.04} ${cy} C${cx+r*0.8} ${cy-r*0.45} ${cx+r*0.2} ${cy-r*0.65} ${cx-r*0.1} ${cy-r*0.55} C${cx-r*0.5} ${cy-r*0.48} ${cx-r*0.85} ${cy-r*0.35} ${cx-r*1.04} ${cy}Z" fill="#3e2418" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="${cx-r*1.05}" cy="${cy-r*0.65}" r="${r*0.32}" fill="#3e2418" stroke="${INK}" stroke-width="3"/><circle cx="${cx+r*1.05}" cy="${cy-r*0.65}" r="${r*0.32}" fill="#3e2418" stroke="${INK}" stroke-width="3"/>
    <circle cx="${cx-r*0.82}" cy="${cy-r*0.72}" r="${r*0.09}" fill="#e2574c" stroke="${INK}" stroke-width="2"/><circle cx="${cx+r*0.82}" cy="${cy-r*0.72}" r="${r*0.09}" fill="#e2574c" stroke="${INK}" stroke-width="2"/>`,
};

function sceneD(t,o={}){
  const T=o.T||4.6;
  const k=smooth(t/T);
  const z=1.02+0.04*k, px=30-60*k;
  const groundY=930;
  const ppl=[];
  // order: brother, sister, dad, mum(+baby), sister
  const P={
    bro:{x:470,y:groundY,h:440,headR:84,shirt:'#3f7fb0',shirtS:'#2f6390',pants:'#3b4a63',hair:H.bro,expr:'neutral',sw:72,sleeve:0.42},
    sis1:{x:700,y:groundY+6,h:370,headR:80,shirt:'#f0c14b',shirtS:'#d4a334',pants:'#6a4d8c',hair:H.sisA,expr:'happy',sw:60,dress:true,blush:.45},
    dad:{x:950,y:groundY,h:560,headR:86,shirt:'#f3efe4',shirtS:'#d5ceb8',pants:'#5a4636',hair:H.dad,expr:'neutral',sw:96,sleeve:0.4,
         faceExtra:(cx,cy,r)=>`<path d="M${cx-r*0.24} ${cy+r*0.4} q${r*0.24} ${-r*0.12} ${r*0.48} 0 q${-r*0.24} ${r*0.06} ${-r*0.48} 0Z" fill="#2b1c15"/>`},
    mum:{x:1210,y:groundY,h:530,headR:84,shirt:'#c8473d',shirtS:'#a5362e',pants:'#c8473d',hair:H.mum,backHair:H.mumBack,expr:'happy',sw:84,dress:true,
         pattern:(x,bt,sw,tb)=>{let s='';for(let i=0;i<40;i++){const px=x-sw*1.3+(i%8)*sw*0.36+((i/8|0)%2)*sw*0.18, py=bt+20+(i/8|0)*((tb-bt)/5);s+=`<circle cx="${px}" cy="${py}" r="4" fill="#f6e2b6" opacity=".85"/>`}return s},
         armsHold:(x,bt,sw,r,skin,skinS)=>{
           const cy=bt+r*1.1;
           return `<path d="M${x-sw-2} ${bt+r*0.15} C${x-sw-30} ${bt+r*0.5} ${x-sw-20} ${cy+10} ${x-sw*0.4} ${cy+r*0.45} L${x-sw*0.3} ${cy+r*0.15} C${x-sw*0.8} ${cy-6} ${x-sw*0.9} ${bt+r*0.6} ${x-sw*0.7} ${bt+r*0.3}Z" fill="${skin}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
             <path d="M${x-sw-2} ${bt+r*0.15} C${x-sw-22} ${bt+r*0.35} ${x-sw-22} ${bt+r*0.6} ${x-sw-18} ${bt+r*0.7} L${x-sw*0.72} ${bt+r*0.6} L${x-sw*0.7} ${bt+r*0.3}Z" fill="#c8473d" stroke="${INK}" stroke-width="3"/>
             ${babyBundle(x+6,cy,r)}
             <path d="M${x+sw+2} ${bt+r*0.15} C${x+sw+30} ${bt+r*0.6} ${x+sw+10} ${cy+r*0.5} ${x-sw*0.1} ${cy+r*0.62} L${x-sw*0.12} ${cy+r*0.3} C${x+sw*0.6} ${cy+r*0.2} ${x+sw*0.85} ${bt+r*0.7} ${x+sw*0.7} ${bt+r*0.3}Z" fill="${skin}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
             <path d="M${x+sw+2} ${bt+r*0.15} C${x+sw+22} ${bt+r*0.35} ${x+sw+22} ${bt+r*0.6} ${x+sw+18} ${bt+r*0.7} L${x+sw*0.72} ${bt+r*0.6} L${x+sw*0.7} ${bt+r*0.3}Z" fill="#a5362e" stroke="${INK}" stroke-width="3"/>
             ${hand(x-sw*0.2, cy+r*0.47, r*0.0115, 200, skin, skinS)}`;
         }},
    sis2:{x:1470,y:groundY+4,h:400,headR:82,shirt:'#6fae6a',shirtS:'#548f50',pants:'#2f5d7a',hair:H.sisB,expr:'neutral',sw:62,sleeve:0.4,blush:.45},
  };
  const order=['bro','sis1','dad','mum','sis2'];
  let people='';
  for(const n of order){ people+=`<ellipse cx="${P[n].x}" cy="${P[n].y+4}" rx="${P[n].sw*1.4}" ry="16" fill="#3a2a1a" opacity=".28"/>`; }
  for(const n of order) people+=person(P[n]);

  const pills=o.noUi?'':[
    ['BROTHER','bro',-6,0.0],['SISTER','sis1',5,0.35],['DAD','dad',-4,0.7],['MUM','mum',6,1.05],['SISTER','sis2',-5,1.4]
  ].map(([txt,n,a,d])=>{
    const q=P[n]; const ty=q.y-q.h-30;
    return pill(txt,q.x,ty-34,{p:ease(((o.pt??99)-d)/0.55),ang:a,fs:30});
  }).join('') +
    pill('YOU', 1330, 470, {p:ease(((o.pt??99)-1.9)/0.55), ang:-7, fs:30, tx:1232, ty:548, bend:-20});

  const st = o.noUi?'': stamp('YOUNGEST OF FOUR', 1560, 980, -7, ease(((o.pt??99)-2.6)/0.4), 40);

  // background: small whitewashed family home, Madeira hillside & sea
  let terraces='';
  for(let i=0;i<6;i++){
    const y=330+i*34;
    terraces+=`<path d="M-20 ${y+ (i%2)*8} C400 ${y-30} 800 ${y+20} 1200 ${y-10} S1800 ${y+10} 1960 ${y-20} V${y+40} H-20Z" fill="${['#7aa152','#6f9a4c','#668f45','#5d8640','#55803a','#4d7834'][i]}"/>`;
  }
  let houses='';
  let rr=5; const R=()=>{rr=(rr*9301+49297)%233280;return rr/233280};
  for(let i=0;i<34;i++){
    const hx=R()*1920, hy=300+R()*150, s=16+R()*18;
    houses+=`<rect x="${hx}" y="${hy}" width="${s*1.4}" height="${s}" fill="#f6efe2" stroke="#5a4636" stroke-width="1.5"/><path d="M${hx-3} ${hy} L${hx+s*0.7} ${hy-s*0.5} L${hx+s*1.4+3} ${hy}Z" fill="#c45a32"/>`;
  }
  const bg=`
   <defs>
    <linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2d9"/><stop offset=".7" stop-color="#cfe3ea"/><stop offset="1" stop-color="#f4e6c8"/></linearGradient>
    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfae94"/><stop offset="1" stop-color="#a8957a"/></linearGradient>
    <pattern id="cobble" width="60" height="34" patternUnits="userSpaceOnUse"><rect width="60" height="34" fill="#b5a387"/><path d="M0 17 H60 M30 0 V17 M0 17 V34 M60 17 V34" stroke="#94826a" stroke-width="3"/></pattern>
    <pattern id="tiles" width="40" height="22" patternUnits="userSpaceOnUse"><rect width="40" height="22" fill="#c45a32"/><path d="M0 22 Q10 8 20 22 Q30 8 40 22" fill="#a9472a"/><path d="M0 22 H40" stroke="#7a2e18" stroke-width="2"/></pattern>
   </defs>
   <rect width="1920" height="1080" fill="url(#dsky)"/>
   <path d="M-20 300 H1960 V340 H-20Z" fill="#5b95b8"/>
   <path d="M0 304 H1920" stroke="#e8f3f6" stroke-width="2" opacity=".7"/>
   <path d="M-20 330 C300 220 600 200 900 260 C1200 180 1600 190 1960 280 V420 H-20Z" fill="#86ad5e"/>
   ${terraces}${houses}
   <!-- the family home: small, plain, whitewashed -->
   <g>
    <rect x="600" y="440" width="760" height="420" fill="#f4ede0" stroke="${INK}" stroke-width="3.5"/>
    <rect x="1240" y="440" width="120" height="420" fill="#ddd2bd"/>
    <path d="M560 452 L700 330 L1260 330 L1400 452Z" fill="url(#tiles)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M560 452 H1400" stroke="${INK}" stroke-width="4"/>
    <rect x="1120" y="290" width="46" height="60" fill="#e8dcc6" stroke="${INK}" stroke-width="3"/>
    <path d="M620 470 C700 520 640 600 700 700" stroke="#c9bba0" stroke-width="5" fill="none" opacity=".7"/>
    <path d="M1300 600 c20 40 -10 90 10 140" stroke="#c9bba0" stroke-width="4" fill="none" opacity=".7"/>
    <!-- door -->
    <rect x="920" y="580" width="120" height="280" rx="4" fill="#3f7a55" stroke="${INK}" stroke-width="3.5"/>
    <rect x="936" y="600" width="88" height="110" rx="3" fill="#356848" stroke="${INK}" stroke-width="2.4"/>
    <rect x="936" y="726" width="88" height="110" rx="3" fill="#356848" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="1022" cy="726" r="6" fill="#e8c46a" stroke="${INK}" stroke-width="2"/>
    <rect x="904" y="860" width="152" height="14" fill="#cfc2a8" stroke="${INK}" stroke-width="3"/>
    <!-- windows with shutters -->
    ${[700,1150].map(wx=>`<rect x="${wx}" y="540" width="110" height="130" fill="#5a7f99" stroke="${INK}" stroke-width="3"/>
       <path d="M${wx+55} 540 V670 M${wx} 605 H${wx+110}" stroke="#f4ede0" stroke-width="7"/>
       <rect x="${wx-50}" y="534" width="48" height="142" fill="#3f7a55" stroke="${INK}" stroke-width="3"/>
       <rect x="${wx+112}" y="534" width="48" height="142" fill="#3f7a55" stroke="${INK}" stroke-width="3"/>
       ${[0,1,2,3,4,5].map(i=>`<path d="M${wx-44} ${548+i*21} h36 M${wx+118} ${548+i*21} h36" stroke="#2f5d40" stroke-width="3"/>`).join('')}
       <rect x="${wx-10}" y="672" width="130" height="14" fill="#e0d4bc" stroke="${INK}" stroke-width="3"/>
       <path d="M${wx} 686 h110 l-10 30 h-90Z" fill="#c8572e" stroke="${INK}" stroke-width="3"/>
       ${[0,1,2,3,4].map(i=>`<circle cx="${wx+12+i*22}" cy="${676-(i%2)*8}" r="11" fill="${i%2?'#d23f6a':'#f06a8a'}" stroke="${INK}" stroke-width="2"/>`).join('')}`).join('')}
    <!-- bougainvillea on the corner -->
    ${Array.from({length:40},(_,i)=>{const a=i*2.4, rr2=30+((i*37)%90);return `<circle cx="${600+Math.cos(a)*rr2*0.8}" cy="${470+Math.abs(Math.sin(a))*rr2*1.4}" r="${12+(i%4)*3}" fill="${['#c2307a','#d94b8e','#a82466'][i%3]}" stroke="${INK}" stroke-width="1.6"/>`}).join('')}
   </g>
   <!-- banana plant at right -->
   <g>
    <path d="M1690 880 C1695 760 1700 640 1690 560" stroke="#6a7a3a" stroke-width="26" fill="none" stroke-linecap="round"/>
    ${[[-160,-80],[-120,-170],[0,-200],[130,-150],[170,-50],[-150,30]].map(([dx,dy])=>`<path d="M1690 570 Q${1690+dx*0.5} ${570+dy*0.9} ${1690+dx} ${570+dy} Q${1690+dx*0.8} ${570+dy*0.4} 1690 575Z" fill="#5f9a3c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M1690 572 Q${1690+dx*0.5} ${570+dy*0.7} ${1690+dx} ${570+dy}" stroke="#3f7a2a" stroke-width="3" fill="none"/>`).join('')}
   </g>
   <!-- ground -->
   <rect x="0" y="860" width="1920" height="230" fill="url(#cobble)"/>
   <rect x="0" y="856" width="1920" height="10" fill="#8c7a60"/>
   <rect x="0" y="860" width="1920" height="230" fill="#3a2a1a" opacity=".08"/>
  `;
  return `<svg width="1920" height="1080" viewBox="0 0 1920 1080">
    <g transform="translate(960 540) scale(${z}) translate(${-960+px} -540)">
     ${bg}${people}${pills}
    </g>
    ${st}
    ${o.noUi?'':placeTag('FUNCHAL · MADEIRA',1)}
  </svg>`;
}
function babyBundle(x,y,r){
  const br=r*0.5;
  return `<g>
    <path d="M${x-r*0.95} ${y+r*0.2} C${x-r*1.0} ${y-r*0.45} ${x-r*0.4} ${y-r*0.75} ${x+r*0.2} ${y-r*0.62} C${x+r*0.8} ${y-r*0.5} ${x+r*0.95} ${y-r*0.1} ${x+r*0.85} ${y+r*0.35} C${x+r*0.4} ${y+r*0.75} ${x-r*0.6} ${y+r*0.7} ${x-r*0.95} ${y+r*0.2}Z" fill="#f6f0e3" stroke="${INK}" stroke-width="3"/>
    <path d="M${x-r*0.6} ${y+r*0.55} C${x-r*0.2} ${y+r*0.2} ${x+r*0.4} ${y+r*0.2} ${x+r*0.8} ${y+r*0.35}" stroke="#d8ccb4" stroke-width="5" fill="none"/>
    ${face(x-r*0.42,y-r*0.2,br,{expr:'closed',hair:babyHair,noEars:true,blush:.5,sw:2.6})}
  </g>`;
}

// =====================================================================
// SCENE E — years pass (tear-off calendar 1985 -> 1997)
// =====================================================================
function sceneE(t,o={}){
  let sky='';
  // Madeira skyline silhouette, muted
  let rr=9; const R=()=>{rr=(rr*9301+49297)%233280;return rr/233280};
  let hs='';
  for(let i=0;i<34;i++){ const w=50+R()*70, h=40+R()*110, x=i*60-30; hs+=`<rect x="${x}" y="${860-h}" width="${w}" height="${h+240}" fill="#4b3a3e"/><path d="M${x-4} ${860-h} L${x+w/2} ${860-h-22} L${x+w+4} ${860-h}Z" fill="#4b3a3e"/>`; }
  const page=(yr,x,y,a,s=1,op=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" opacity="${op}">
     <rect x="-95" y="-70" width="190" height="140" rx="6" fill="#efe3c9" stroke="${INK}" stroke-width="3"/>
     <text x="0" y="22" text-anchor="middle" font-family="Zilla" font-weight="700" font-size="64" fill="#2a1c16">${yr}</text></g>`;
  return `<svg width="1920" height="1080" viewBox="0 0 1920 1080">
   <defs><linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b8580"/><stop offset="1" stop-color="#7a6766"/></linearGradient></defs>
   <g transform="translate(960 540) scale(1.02) translate(-960 -540)">
   <rect width="1920" height="1080" fill="url(#eg)"/>
   <circle cx="1460" cy="200" r="54" fill="#ece2cf"/><circle cx="1460" cy="200" r="90" fill="#ece2cf" opacity=".18"/>
   <path d="M-20 700 C300 560 700 600 1000 660 C1300 560 1600 580 1960 660 V1100 H-20Z" fill="#6d5a5c"/>
   ${hs}
   <rect x="0" y="860" width="1920" height="240" fill="#3e3033"/>
   <!-- height chart on the left: pencil marks on a wooden strip -->
   <g>
    <rect x="250" y="250" width="110" height="620" fill="#d9b483" stroke="${INK}" stroke-width="3"/>
    ${Array.from({length:13},(_,i)=>`<path d="M250 ${850-i*46} h${i%2?20:34}" stroke="${INK}" stroke-width="3"/>`).join('')}
    ${[['1985',820],['1989',690],['1993',560],['1997',420]].map(([y,py])=>`<path d="M270 ${py} h120" stroke="#2a3b8a" stroke-width="5" stroke-linecap="round"/><text x="400" y="${py+10}" font-family="Fred" font-size="30" fill="#f4ecdc" font-weight="600">${y}</text>`).join('')}
   </g>
   <!-- calendar -->
   <g transform="translate(960 560)">
    <rect x="-150" y="-190" width="300" height="400" rx="16" fill="#000" opacity=".25" transform="translate(10 12)"/>
    <rect x="-150" y="-190" width="300" height="400" rx="16" fill="#f7eedb" stroke="${INK}" stroke-width="4"/>
    <path d="M-150 -110 V-174 a16 16 0 0 1 16 -16 H134 a16 16 0 0 1 16 16 V-110Z" fill="#c8302a" stroke="${INK}" stroke-width="4"/>
    <text x="0" y="-136" text-anchor="middle" font-family="Inter" font-weight="900" font-size="34" letter-spacing="6" fill="#fff">YEAR</text>
    ${[-90,-30,30,90].map(x=>`<rect x="${x-9}" y="-212" width="18" height="44" rx="8" fill="#5a5a5a" stroke="${INK}" stroke-width="3"/>`).join('')}
    <text x="0" y="78" text-anchor="middle" font-family="Zilla" font-weight="700" font-size="136" fill="#2a1c16">1997</text>
    <path d="M-120 150 H120" stroke="#e0d2b4" stroke-width="3"/><path d="M-120 176 H120" stroke="#e0d2b4" stroke-width="3"/>
   </g>
   ${page('1993',1290,470,18,0.95)}${page('1989',1520,330,-14,0.8,.85)}${page('1985',1700,200,24,0.65,.6)}
   ${pill('YEARS PASS',960,300,{fs:40,ang:-5})}
   ${pill('AGE 0 → 12',1010,850,{fs:30,ang:4})}
   </g>
  </svg>`;
}

// =====================================================================
// SCENE F — chapter card
// =====================================================================
function sceneF(){
  return `<svg width="1920" height="1080" viewBox="0 0 1920 1080">
   <defs><radialGradient id="fg" r=".7"><stop offset="0" stop-color="#1a1614"/><stop offset="1" stop-color="#050404"/></radialGradient></defs>
   <rect width="1920" height="1080" fill="url(#fg)"/>
   <text x="960" y="430" text-anchor="middle" font-family="Cinz" font-size="44" letter-spacing="22" fill="#cfc6b6">CHAPTER  I</text>
   <path d="M760 470 H900 M1020 470 H1160" stroke="#8a7f70" stroke-width="2"/>
   <path d="M960 458 l12 12 l-12 12 l-12 -12Z" fill="none" stroke="#b9ab92" stroke-width="2.4"/>
   <text x="960" y="650" text-anchor="middle" font-family="Frak" font-size="190" fill="#efe6d4">Madeira</text>
   <path d="M820 712 H1100" stroke="#8a7f70" stroke-width="2"/>
  </svg>`;
}

// =====================================================================
window.renderOld=function(scene,t,o){
  UID=0;
  const f={A:sceneA,C:sceneC,C2:sceneC2,D:sceneD,E:sceneE,F:sceneF}[scene];
  document.getElementById('stage').innerHTML=f(t,o||{});
};
