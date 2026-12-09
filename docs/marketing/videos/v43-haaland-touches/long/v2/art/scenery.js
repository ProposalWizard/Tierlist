// v43 long v2: Tifo-style backdrops (flat colour, paper grain added in Python). SCENERY[name](w, h) -> SVG.
function _rng(seed){let r=seed;return()=>{r=(r*9301+49297)%233280;return r/233280}}
function stadium(w,h,o){
  const P=o.cold?{sky0:'#0b1a2e',sky1:'#1d3c66',glow:'#7fb2ff',stand:'#13243b',stand2:'#1a3050',roof:'#0a1422',crowd:['#3c5a82','#6f8fb4','#28405f','#c9d6e6','#4b6a94'],board:'#0e1b2d',boardTxt:'#6f8fb4',grass:'#2f5a63',grass2:'#346670',line:'#bcd2e6'}
               :{sky0:'#1a0f0d',sky1:'#4a2216',glow:'#ffb35c',stand:'#2a1a17',stand2:'#3a231d',roof:'#160c0a',crowd:['#7a3b2c','#c0763f','#4a2a22','#e8c49a','#a54c35','#d9a05c','#5b3a6e','#2e4f8a'],board:'#211412',boardTxt:'#e2a35a',grass:'#3f7f45',grass2:'#46894c',line:'#e8efe6'};
  const R=_rng(o.seed||7); let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">`;
  s+=`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky0}"/><stop offset="1" stop-color="${P.sky1}"/></linearGradient>
      <radialGradient id="fl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${P.glow}" stop-opacity=".9"/><stop offset="1" stop-color="${P.glow}" stop-opacity="0"/></radialGradient></defs>`;
  s+=`<rect width="${w}" height="${h}" fill="url(#sk)"/>`;
  // floodlight glows + pylons
  for(const fx of [0.12,0.88]){ s+=`<circle cx="${w*fx}" cy="${h*0.1}" r="${h*0.28}" fill="url(#fl)" opacity=".55"/>`;
    s+=`<rect x="${w*fx-36}" y="${h*0.07}" width="72" height="30" rx="4" fill="#fff6dc"/><rect x="${w*fx-4}" y="${h*0.07+30}" width="8" height="${h*0.2}" fill="${P.roof}"/>`; }
  // the stand: two tiers, a roof
  const y0=h*0.3, y1=h*0.56, y2=h*0.62;
  s+=`<path d="M0 ${y0-40} L${w} ${y0-40} L${w} ${y0-10} L0 ${y0-10}Z" fill="${P.roof}"/>`;
  s+=`<rect x="0" y="${y0-10}" width="${w}" height="${y2-y0+10}" fill="${P.stand}"/>`;
  // crowd: rows of heads + shoulders, flat dots
  for(let row=0;row<15;row++){ const yy=y0+8+row*((y1-y0)/14), sc=0.7+row*0.03;
    for(let x=-10;x<w+10;x+=13*sc){ const c=P.crowd[Math.floor(R()*P.crowd.length)], jx=(R()-0.5)*5;
      s+=`<rect x="${x+jx-5*sc}" y="${yy+4*sc}" width="${10*sc}" height="${9*sc}" rx="${3*sc}" fill="${c}" opacity=".85"/><circle cx="${x+jx}" cy="${yy}" r="${4.2*sc}" fill="${R()<0.5?'#e0b394':'#8a5a3c'}" opacity=".8"/>`;
      if(R()<0.03) s+=`<rect x="${x+jx-8}" y="${yy-24}" width="16" height="12" fill="${P.crowd[Math.floor(R()*P.crowd.length)]}"/>`; } }
  s+=`<rect x="0" y="${(y0+y1)/2-3}" width="${w}" height="6" fill="${P.stand2}"/>`;
  // ad boards
  s+=`<rect x="0" y="${y1}" width="${w}" height="${y2-y1}" fill="${P.board}"/>`;
  for(let x=60;x<w;x+=420) s+=`<text x="${x}" y="${y1+(y2-y1)*0.72}" font-family="Poppins" font-weight="800" font-size="${(y2-y1)*0.62}" fill="${P.boardTxt}" opacity=".55">KNOWITBALL</text>`;
  // grass, mown stripes in perspective
  s+=`<rect x="0" y="${y2}" width="${w}" height="${h-y2}" fill="${P.grass}"/>`;
  for(let i=0;i<9;i++){ if(i%2) continue; const a=w*(i/9), b=w*((i+1)/9); const ka=(a-w/2)*2.4+w/2, kb=(b-w/2)*2.4+w/2;
    s+=`<path d="M${a} ${y2} L${b} ${y2} L${kb} ${h} L${ka} ${h}Z" fill="${P.grass2}"/>`; }
  s+=`<path d="M0 ${y2+h*0.06} L${w} ${y2+h*0.06}" stroke="${P.line}" stroke-width="5" opacity=".7"/>`;
  return s+'</svg>';
}
function paper(w,h,o){ // a plain Tifo card colour with a soft vignette
  const c=o.col||'#1b2230', c2=o.col2||'#2a3446';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="v" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c}"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#v)"/></svg>`;
}
const SCENERY={stadium_warm:(w,h,o)=>stadium(w,h,{}), stadium_cold:(w,h,o)=>stadium(w,h,{cold:true,seed:11}), paper:(w,h,o)=>paper(w,h,o||{})};
