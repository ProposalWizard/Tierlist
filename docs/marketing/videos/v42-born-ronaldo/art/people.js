// =====================================================================
// PEOPLE — chibi kids (age 0-17), realistic cel-shaded adults (18+), family
// Light comes from the top-left; shadows fall to the right; rim light on the left edge.
// =====================================================================
const SKIN={cr:'#d9a27a',crS:'#b57b56',kid:'#efbb92',kidS:'#d49670',mum:'#e3b089',mumS:'#c38c66',dad:'#c99470',dadS:'#a77452',
  pale:'#f0c9a8',paleS:'#d3a383',dark:'#8a5a3c',darkS:'#6b432b',olive:'#cf9a73',oliveS:'#ad7a55'};
const KIT={
  plain:{shirt:'#e9e3d6',shirtS:'#c9c1b0',shorts:'#3b4a63',socks:'#e9e3d6'},
  andorinha:{shirt:'#2f5fae',shirtS:'#244a8a',stripe:'#16181c',stripes:5,shorts:'#16181c',socks:'#2f5fae'},
  nacional:{shirt:'#f2f0ea',shirtS:'#d3d0c6',stripe:'#16181c',stripes:3,shorts:'#16181c',socks:'#16181c'},
  sporting:{shirt:'#f4f4ef',shirtS:'#d2d4cc',hoop:'#0b8a4f',hoops:4,shorts:'#16181c',socks:'#0b8a4f'},
  united:{shirt:'#d7261e',shirtS:'#a91c16',shorts:'#f4f2ec',socks:'#16181c',trim:'#f4f2ec'},
  portugal:{shirt:'#c0182b',shirtS:'#93101f',shorts:'#0f6a3a',socks:'#c0182b',trim:'#0f6a3a'},
  madrid:{shirt:'#f6f4ee',shirtS:'#d6d2c6',shorts:'#f6f4ee',socks:'#f6f4ee',trim:'#d4af37'},
  juve:{shirt:'#f4f2ec',shirtS:'#d2cfc6',stripe:'#141414',stripes:4,shorts:'#141414',socks:'#141414'},
  nassr:{shirt:'#ffd100',shirtS:'#d9ad00',shorts:'#004c97',socks:'#ffd100',trim:'#004c97'},
  chelsea:{shirt:'#1f4fb0',shirtS:'#183d8a',shorts:'#1f4fb0',socks:'#f2f2f2'},
  liverpool:{shirt:'#c8102e',shirtS:'#9a0c23',shorts:'#c8102e',socks:'#c8102e'},
  greece:{shirt:'#f2f2f2',shirtS:'#cfd3d8',shorts:'#1f4fb0',socks:'#f2f2f2'},
  france:{shirt:'#1d2d5c',shirtS:'#141f42',shorts:'#f2f2f2',socks:'#c8102e'},
  spain:{shirt:'#c60b1e',shirtS:'#990716',shorts:'#1d2d5c',socks:'#1d2d5c',trim:'#ffc400'},
  england:{shirt:'#f4f4f4',shirtS:'#d0d2d6',shorts:'#1d2d5c',socks:'#f4f4f4'},
  morocco:{shirt:'#c1272d',shirtS:'#951d22',shorts:'#0f6a3a',socks:'#c1272d'},
  ghana:{shirt:'#f4f4f4',shirtS:'#d0d2d6',shorts:'#f4f4f4',socks:'#f4f4f4'},
  swiss:{shirt:'#d52b1e',shirtS:'#a52017',shorts:'#f4f4f4',socks:'#d52b1e'},
  newcastle:{shirt:'#f4f4f4',shirtS:'#d0d0d0',stripe:'#141414',stripes:4,shorts:'#141414',socks:'#141414'},
  spurs:{shirt:'#f4f4f4',shirtS:'#d0d2d6',shorts:'#1d2d5c',socks:'#f4f4f4'},
  croatia:{shirt:'#f4f4f4',shirtS:'#d0d2d6',check:'#d0102b',shorts:'#f4f4f4',socks:'#1d2d5c'},
  uzbek:{shirt:'#f4f4f4',shirtS:'#d0d2d6',shorts:'#f4f4f4',socks:'#1f6fd0'},
  valencia:{shirt:'#f4f4f4',shirtS:'#d0d2d6',shorts:'#141414',socks:'#141414'},
  coat:{shirt:'#2a2d33',shirtS:'#1b1d22',shorts:'#2a2d33',socks:'#2a2d33',long:true},
  suit:{shirt:'#2c3240',shirtS:'#1d222c',shorts:'#2c3240',socks:'#2c3240',long:true,suit:true},
  tee:{shirt:'#f1efe9',shirtS:'#cfcbc0',shorts:'#2e3a52',socks:'#2e3a52',long:true},
  edna:{shirt:'#8a2c2c',shirtS:'#6a1f1f',shorts:'#2b2b2b',socks:'#2b2b2b',long:true},
};
function cap(pts,w,col,ink=INK,iw=3){ // a limb: thick round line with an ink outline
  const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
  return `<path d="${d}" stroke="${ink}" stroke-width="${w+iw*2}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="${d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}
function capS(pts,w,col,shade,side=1){ // limb with a shade line on one side
  const d='M'+pts.map(p=>(p[0]+side*w*0.22).toFixed(1)+' '+p[1].toFixed(1)).join(' L');
  return cap(pts,w,col)+`<path d="${d}" stroke="${shade}" stroke-width="${w*0.4}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".75"/>`;
}
function ball(x,y,r,o={}){
  const s=r/50; const rot=o.rot||0;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
   ${o.noShadow?'':`<ellipse cx="6" cy="${o.shadowY??70}" rx="44" ry="9" fill="#000" opacity="${o.shadowOp??0}"/>`}
   <circle r="50" fill="#fbfaf6" stroke="${INK}" stroke-width="${3/Math.max(s,0.4)}"/>
   <path d="M0 -16 l15 11 l-6 18 h-18 l-6 -18Z" fill="#1e1d1b"/>
   <path d="M0 -16 V-48 M15 -5 l32 -10 M9 13 l20 26 M-9 13 l-20 26 M-15 -5 l-32 -10" stroke="#1e1d1b" stroke-width="3"/>
   <path d="M-28 -42 l-14 4 l-4 14 M28 -42 l14 4 l4 14 M-44 18 l-2 14 l10 10 M44 18 l2 14 l-10 10" stroke="#1e1d1b" stroke-width="3" fill="none"/>
   <path d="M-30 -30 a40 40 0 0 1 22 -14" stroke="#fff" stroke-width="5" opacity=".8" fill="none" stroke-linecap="round"/>
   <path d="M20 30 a40 40 0 0 0 22 -22" stroke="#9a9890" stroke-width="7" opacity=".45" fill="none"/></g>`;
}
function tearDrops(cx,cy,r,n=2,big=1){
  let s='';
  for(const sg of [-1,1]){
    const x=cx+sg*r*0.38, y=cy+r*0.32;
    s+=`<path d="M${x} ${y} q${sg*r*0.04} ${r*0.25} ${sg*r*0.02} ${r*0.5}" stroke="#8fd0f2" stroke-width="${r*0.07*big}" fill="none" stroke-linecap="round" opacity=".9"/>`;
    for(let k=0;k<n;k++){ const ty=y+r*0.55+k*r*0.28;
      s+=`<path d="M${x+sg*r*0.03} ${ty-r*0.1} q${r*0.06} ${r*0.1} 0 ${r*0.16} q${-r*0.06} ${-r*0.06} 0 ${-r*0.16}Z" fill="#a8defa" stroke="#3b7ea8" stroke-width="2"/>`; }
  }
  return s;
}
// ---------- chibi face with more expressions ----------
// expr: neutral happy wonder closed sad cry wail determined scared laugh worried sleep
function kidFace(cx,cy,r,expr='neutral',hair,o={}){
  const m={neutral:['neutral',0],happy:['happy',-0.2],wonder:['wonder',-0.4],closed:['closed',0],sleep:['closed',0],
    sad:['neutral',0.9],cry:['closed',1.1],wail:['closed',1.2],determined:['neutral',-0.8],scared:['wonder',1],laugh:['closed',-0.3],worried:['wonder',0.8]}[expr]||['neutral',0];
  let s=face(cx,cy,r,{expr:m[0],hair,browTilt:m[1],eyeRy:o.eyeRy??0.16,eyeRx:o.eyeRx??0.11,skin:o.skin||SKIN.kid,skinS:o.skinS||SKIN.kidS,blush:o.blush,ex:o.ex,eyy:o.eyy,
    browGap:o.browGap});
  const ey=cy+r*0.1, my=ey+r*0.36;
  const mouthPatch=`<ellipse cx="${cx}" cy="${my+r*0.03}" rx="${r*0.2}" ry="${r*0.12}" fill="${o.skin||SKIN.kid}"/>`;
  if(expr==='sad'||expr==='worried'||expr==='scared'){
    s+=mouthPatch+(expr==='scared'?`<ellipse cx="${cx}" cy="${my+r*0.03}" rx="${r*0.07}" ry="${r*0.09}" fill="#7a2a26" stroke="${INK}" stroke-width="${r*0.028}"/>`
      :`<path d="M${cx-r*0.1} ${my+r*0.06} q${r*0.1} ${-r*0.08} ${r*0.2} 0" fill="none" stroke="${INK}" stroke-width="${r*0.035}" stroke-linecap="round"/>`);
  }
  if(expr==='cry'||expr==='wail'){
    s+=mouthPatch+(expr==='wail'?`<path d="M${cx-r*0.16} ${my+r*0.1} q${r*0.16} ${-r*0.26} ${r*0.32} 0 q${-r*0.16} ${r*0.1} ${-r*0.32} 0Z" fill="#7a2a26" stroke="${INK}" stroke-width="${r*0.03}"/>`
      :`<path d="M${cx-r*0.11} ${my+r*0.07} q${r*0.11} ${-r*0.12} ${r*0.22} 0" fill="none" stroke="${INK}" stroke-width="${r*0.04}" stroke-linecap="round"/>`);
    s+=tearDrops(cx,cy,r,expr==='wail'?2:1);
  }
  if(expr==='determined'){
    s+=mouthPatch+`<path d="M${cx-r*0.1} ${my+r*0.02} h${r*0.2}" stroke="${INK}" stroke-width="${r*0.035}" stroke-linecap="round"/>`;
  }
  if(o.tears) s+=tearDrops(cx,cy,r,1);
  return s;
}
// hair for the boy (him): short dark, a little spiky on top
const HK={
  him:(cx,cy,r)=>`<path d="M${cx-r*1.06} ${cy+r*0.05} C${cx-r*1.12} ${cy-r*0.75} ${cx-r*0.7} ${cy-r*1.1} ${cx-r*0.35} ${cy-r*1.12}
      L${cx-r*0.25} ${cy-r*1.32} L${cx-r*0.02} ${cy-r*1.12} L${cx+r*0.22} ${cy-r*1.34} L${cx+r*0.38} ${cy-r*1.1} L${cx+r*0.62} ${cy-r*1.22} L${cx+r*0.7} ${cy-r*0.98}
      C${cx+r*1.0} ${cy-r*0.82} ${cx+r*1.12} ${cy-r*0.45} ${cx+r*1.06} ${cy+r*0.05} C${cx+r*0.95} ${cy-r*0.38} ${cx+r*0.7} ${cy-r*0.52} ${cx+r*0.45} ${cy-r*0.5}
      C${cx+r*0.2} ${cy-r*0.62} ${cx-r*0.05} ${cy-r*0.5} ${cx-r*0.25} ${cy-r*0.58} C${cx-r*0.55} ${cy-r*0.5} ${cx-r*0.9} ${cy-r*0.38} ${cx-r*1.06} ${cy+r*0.05}Z" fill="#2a1a12" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
     <path d="M${cx-r*0.5} ${cy-r*0.92} q${r*0.25} ${-r*0.12} ${r*0.5} ${-r*0.04}" stroke="#5a3a28" stroke-width="${r*0.06}" fill="none" stroke-linecap="round"/>`,
  boy2:(cx,cy,r)=>`<path d="M${cx-r*1.06} ${cy} C${cx-r*1.1} ${cy-r*0.9} ${cx-r*0.4} ${cy-r*1.2} ${cx+r*0.1} ${cy-r*1.14} C${cx+r*0.8} ${cy-r*1.1} ${cx+r*1.1} ${cy-r*0.7} ${cx+r*1.06} ${cy} C${cx+r*0.9} ${cy-r*0.4} ${cx+r*0.5} ${cy-r*0.6} ${cx} ${cy-r*0.56} C${cx-r*0.5} ${cy-r*0.6} ${cx-r*0.9} ${cy-r*0.4} ${cx-r*1.06} ${cy}Z" fill="#6b4a2c" stroke="${INK}" stroke-width="3"/>`,
  boy3:(cx,cy,r)=>`<path d="M${cx-r*1.04} ${cy-r*0.1} C${cx-r*1.0} ${cy-r*0.95} ${cx+r*1.0} ${cy-r*0.95} ${cx+r*1.04} ${cy-r*0.1} C${cx+r*0.7} ${cy-r*0.55} ${cx-r*0.7} ${cy-r*0.55} ${cx-r*1.04} ${cy-r*0.1}Z" fill="#1c1410" stroke="${INK}" stroke-width="3"/>`,
};
// ---------- chibi body ----------
// o: x,y (feet), h, expr, pose, kit, hair, skin, back(bool), flip(bool), age
function kidPose(name,r,h){
  // returns joints relative to shoulder points (sl, sr) & hips; units in px, scaled by r
  const P={
    stand:{la:[[-0.25,0.55],[-0.35,1.05]],ra:[[0.25,0.55],[0.35,1.05]],ll:[[-0.05,0.6],[-0.08,1.1]],rl:[[0.05,0.6],[0.08,1.1]]},
    run:{la:[[0.35,0.45],[0.75,0.25]],ra:[[-0.35,0.45],[-0.55,0.85]],ll:[[0.45,0.35],[0.2,0.95]],rl:[[-0.25,0.55],[-0.75,0.85]],lean:8},
    juggle:{la:[[-0.55,0.35],[-1.0,0.35]],ra:[[0.55,0.35],[1.0,0.3]],ll:[[0.02,0.6],[0.0,1.1]],rl:[[0.55,0.25],[0.5,0.7]]},
    cry:{la:[[-0.55,0.55],[-0.18,-0.35]],ra:[[0.55,0.55],[0.18,-0.35]],ll:[[-0.05,0.6],[-0.08,1.1]],rl:[[0.05,0.6],[0.08,1.1]]},
    armsOut:{la:[[-0.6,0.3],[-1.05,0.05]],ra:[[0.6,0.3],[1.05,0.05]],ll:[[-0.1,0.6],[-0.15,1.1]],rl:[[0.1,0.6],[0.15,1.1]]},
    handUp:{la:[[-0.25,0.55],[-0.35,1.05]],ra:[[0.45,-0.25],[0.65,-0.75]],ll:[[-0.15,0.6],[-0.3,1.08]],rl:[[0.15,0.55],[0.32,1.05]]},
    cheer:{la:[[-0.5,-0.35],[-0.65,-0.95]],ra:[[0.5,-0.35],[0.65,-0.95]],ll:[[-0.1,0.6],[-0.15,1.1]],rl:[[0.1,0.6],[0.15,1.1]]},
    hold:{la:[[-0.3,0.55],[0.05,0.75]],ra:[[0.3,0.55],[-0.05,0.75]],ll:[[-0.05,0.6],[-0.08,1.1]],rl:[[0.05,0.6],[0.08,1.1]]},
    sit:{la:[[-0.25,0.55],[-0.05,0.95]],ra:[[0.25,0.55],[0.05,0.95]],ll:[[-0.15,0.05],[-0.2,0.55]],rl:[[0.15,0.05],[0.2,0.55]],sit:true},
    hug:{la:[[-0.35,0.55],[-0.1,0.95]],ra:[[0.35,0.55],[0.1,0.95]],ll:[[-0.15,0.05],[-0.2,0.55]],rl:[[0.15,0.05],[0.2,0.55]],sit:true},
    walk:{la:[[-0.25,0.55],[-0.15,1.05]],ra:[[0.25,0.55],[0.35,1.0]],ll:[[0.12,0.55],[0.28,1.08]],rl:[[-0.12,0.55],[-0.3,1.06]]},
    point:{la:[[-0.25,0.55],[-0.35,1.05]],ra:[[0.6,0.1],[1.15,-0.05]],ll:[[-0.05,0.6],[-0.08,1.1]],rl:[[0.05,0.6],[0.08,1.1]]},
  };
  return P[name]||P.stand;
}
function kid(o){
  const x=o.x, y=o.y, h=o.h||420, r=h*0.205;
  const pose=kidPose(o.pose||'stand',r,h);
  const kit=KIT[o.kit||'plain']; const skin=o.skin||SKIN.kid, skinS=o.skinS||SKIN.kidS;
  const sit=pose.sit;
  const legLen=h*0.3, torsoH=h*0.27;
  const hipY=sit? y-r*0.75 : y-legLen;
  const shY=hipY-torsoH, headCy=shY-r*0.92;
  const sw=r*0.78, hw=r*0.7;
  const U=r; // limb unit
  const lean=pose.lean||0;
  let s='';
  const back=!!o.back;
  // legs
  const legs=[['ll',-1],['rl',1]].map(([k,sg])=>{
    const hx=x+sg*hw*0.45, hy=hipY-4; const j=pose[k];
    const knee=[hx+j[0][0]*U, hy+j[0][1]*U], foot=[hx+j[1][0]*U, hy+j[1][1]*U];
    if(!sit){ foot[1]=Math.min(foot[1],y-r*0.12); }
    return {hx,hy,knee,foot,sg};
  });
  const legW=r*0.36;
  let legsSvg='';
  for(const L of legs){
    legsSvg+=cap([[L.hx,L.hy],L.knee,L.foot],legW,skin);
    // socks
    legsSvg+=cap([[L.knee[0]+(L.foot[0]-L.knee[0])*0.45,L.knee[1]+(L.foot[1]-L.knee[1])*0.45],L.foot],legW*1.02,kit.socks||'#e9e3d6');
    if(kit.long) legsSvg+=cap([[L.hx,L.hy],L.knee,L.foot],legW*1.15,kit.shorts);
    // shoe
    const fx=L.foot[0], fy=L.foot[1]+legW*0.35, dir=(o.flip?-1:1)*(pose===kidPose('run')?1:1);
    legsSvg+=`<path d="M${fx-legW*0.75} ${fy} C${fx-legW*0.8} ${fy-legW*0.9} ${fx+legW*0.6} ${fy-legW*0.95} ${fx+legW*1.05} ${fy-legW*0.1} L${fx+legW*1.05} ${fy+legW*0.18} H${fx-legW*0.75}Z" fill="${o.shoes||'#2b2522'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  // shorts
  const shorts=kit.long?'':`<path d="M${x-hw} ${hipY-r*0.25} H${x+hw} L${x+hw*1.05} ${hipY+r*0.42} Q${x+hw*0.5} ${hipY+r*0.5} ${x+r*0.05} ${hipY+r*0.3} Q${x-hw*0.5} ${hipY+r*0.5} ${x-hw*1.05} ${hipY+r*0.42}Z" fill="${kit.shorts}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  // torso
  const td=`M${x-sw} ${shY+r*0.15} C${x-sw} ${shY-r*0.08} ${x-sw*0.5} ${shY-r*0.12} ${x} ${shY-r*0.12} C${x+sw*0.5} ${shY-r*0.12} ${x+sw} ${shY-r*0.08} ${x+sw} ${shY+r*0.15} L${x+hw*1.02} ${hipY+r*0.05} Q${x} ${hipY+r*0.15} ${x-hw*1.02} ${hipY+r*0.05}Z`;
  const cid=uid('kt');
  let pat='';
  if(kit.stripe){ const n=kit.stripes; for(let i=0;i<n;i++){ const sx=x-sw+(i+0.5)*(2*sw/n)-sw/n*0.25; pat+=`<rect x="${sx}" y="${shY-r}" width="${sw/n*0.95}" height="${r*3}" fill="${kit.stripe}"/>`; } }
  if(kit.hoop){ const n=kit.hoops; for(let i=0;i<n;i++){ pat+=`<rect x="${x-sw*1.2}" y="${shY+r*0.12+i*(torsoH/n)}" width="${sw*2.4}" height="${torsoH/n*0.48}" fill="${kit.hoop}"/>`; } }
  const torso=`<clipPath id="${cid}"><path d="${td}"/></clipPath><path d="${td}" fill="${kit.shirt}"/>
     <g clip-path="url(#${cid})">${pat}<path d="M${x+sw*0.45} ${shY-r} C${x+sw*0.7} ${shY+torsoH*0.5} ${x+sw*0.6} ${hipY} ${x+sw*0.55} ${hipY+r} H${x+sw*2} V${shY-r}Z" fill="#000" opacity=".16"/>
     ${back&&o.num?`<text x="${x}" y="${shY+torsoH*0.68}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${torsoH*0.62}" fill="${kit.trim||'#fff'}" stroke="${INK}" stroke-width="2">${o.num}</text>`:''}</g>
     <path d="${td}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
     ${back?'':`<path d="M${x-r*0.3} ${shY-r*0.1} Q${x} ${shY+r*0.22} ${x+r*0.3} ${shY-r*0.1}" fill="${skin}" stroke="${INK}" stroke-width="3"/>`}`;
  // arms
  let arms='';
  const armW=r*0.3;
  for(const [k,sg] of [['la',-1],['ra',1]]){
    const sx=x+sg*sw*0.92, sy=shY+r*0.12; const j=pose[k];
    const el=[sx+j[0][0]*U, sy+j[0][1]*U], wr=[sx+j[1][0]*U, sy+j[1][1]*U];
    arms+=cap([[sx,sy],el,wr],armW,skin);
    const sl=[sx+(el[0]-sx)*0.55, sy+(el[1]-sy)*0.55];
    arms+=cap([[sx,sy],sl],armW*1.25,kit.long?kit.shirt:(sg>0?kit.shirtS:kit.shirt));
    if(kit.long) arms+=cap([[sx,sy],el,wr],armW*1.2,sg>0?kit.shirtS:kit.shirt);
    const ang=Math.atan2(wr[1]-el[1],wr[0]-el[0])*180/Math.PI-90;
    arms+=hand(wr[0],wr[1],r*0.0085,ang+(sg>0?0:180),skin,skinS);
  }
  const head=back?`<ellipse cx="${x}" cy="${headCy}" rx="${r*1.06}" ry="${r}" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <path d="M${x-r*1.07} ${headCy+r*0.25} C${x-r*1.2} ${headCy-r*1.1} ${x+r*1.2} ${headCy-r*1.1} ${x+r*1.07} ${headCy+r*0.25} C${x+r*0.7} ${headCy+r*0.55} ${x-r*0.7} ${headCy+r*0.55} ${x-r*1.07} ${headCy+r*0.25}Z" fill="#2a1a12" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="${x-r*1.0}" cy="${headCy+r*0.15}" rx="${r*0.14}" ry="${r*0.2}" fill="${skin}" stroke="${INK}" stroke-width="3"/><ellipse cx="${x+r*1.0}" cy="${headCy+r*0.15}" rx="${r*0.14}" ry="${r*0.2}" fill="${skin}" stroke="${INK}" stroke-width="3"/>`
    : kidFace(x,headCy,r,o.expr||'neutral',o.hair||HK.him,{skin,skinS,ex:o.ex,eyy:o.eyy,tears:o.tears});
  const neck=`<rect x="${x-r*0.18}" y="${headCy+r*0.75}" width="${r*0.36}" height="${r*0.4}" fill="${skinS}"/>`;
  const armsFront=(o.pose==='cry'||o.pose==='hold'||o.pose==='hug');
  const shadow=o.noShadow?'':`<ellipse cx="${x}" cy="${y+4}" rx="${r*1.25}" ry="${r*0.18}" fill="#000" opacity=".22"/>`;
  const body=shadow+legsSvg+shorts+(armsFront?'':arms)+torso+neck+head+(armsFront?arms:'')+(o.extra||'');
  const tr=`translate(${o.flip?2*x:0} 0) scale(${o.flip?-1:1} 1) rotate(${lean} ${x} ${y})`;
  return `<g transform="${tr}">${body}</g>`;
}
function baby(x,y,r,o={}){ // a swaddled baby (bundle), lying, face up-ish
  return babyBundle(x,y,r);
}
// ---------- the chibi family (built on the approved person()) ----------
function family(name,x,y,o={}){
  const base={
    mum:{h:470,headR:80,skin:SKIN.mum,skinS:SKIN.mumS,shirt:'#7a6a8c',shirtS:'#5f5270',pants:'#7a6a8c',hair:H.mum,backHair:H.mumBack,expr:'neutral',sw:78,dress:true},
    dad:{h:520,headR:82,skin:SKIN.dad,skinS:SKIN.dadS,shirt:'#e6e0d0',shirtS:'#c4bca8',pants:'#4f4134',hair:H.dad,expr:'neutral',sw:90,sleeve:0.4,
         faceExtra:(cx,cy,r)=>`<path d="M${cx-r*0.24} ${cy+r*0.4} q${r*0.24} ${-r*0.12} ${r*0.48} 0 q${-r*0.24} ${r*0.06} ${-r*0.48} 0Z" fill="#2b1c15"/>`},
    godfather:{h:500,headR:80,skin:SKIN.olive,skinS:SKIN.oliveS,shirt:'#6d7f5a',shirtS:'#566646',pants:'#3a3a3a',hair:(cx,cy,r)=>`<path d="M${cx-r*1.04} ${cy-r*0.1} C${cx-r*1.0} ${cy-r*0.95} ${cx+r*1.0} ${cy-r*0.95} ${cx+r*1.04} ${cy-r*0.1} C${cx+r*0.9} ${cy-r*0.4} ${cx+r*0.6} ${cy-r*0.58} ${cx+r*0.2} ${cy-r*0.6} L${cx-r*0.2} ${cy-r*0.56} C${cx-r*0.6} ${cy-r*0.56} ${cx-r*0.9} ${cy-r*0.4} ${cx-r*1.04} ${cy-r*0.1}Z" fill="#4a4440" stroke="${INK}" stroke-width="3"/>`,expr:'happy',sw:86,sleeve:0.45,
         faceExtra:(cx,cy,r)=>`<rect x="${cx-r*0.62}" y="${cy+r*0.0}" width="${r*0.5}" height="${r*0.3}" rx="${r*0.08}" fill="none" stroke="${INK}" stroke-width="3"/><rect x="${cx+r*0.12}" y="${cy+r*0.0}" width="${r*0.5}" height="${r*0.3}" rx="${r*0.08}" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${cx-r*0.12} ${cy+r*0.1} h${r*0.24}" stroke="${INK}" stroke-width="3"/>`},
    elma:{h:400,headR:78,skin:SKIN.mum,skinS:SKIN.mumS,shirt:'#f0c14b',shirtS:'#d4a334',pants:'#6a4d8c',hair:H.sisA,expr:'happy',sw:60,dress:true,blush:.45},
    hugo:{h:380,headR:78,skin:SKIN.kid,skinS:SKIN.kidS,shirt:'#3f7fb0',shirtS:'#2f6390',pants:'#3b4a63',hair:H.bro,expr:'neutral',sw:62,sleeve:0.42},
    katia:{h:345,headR:76,skin:SKIN.kid,skinS:SKIN.kidS,shirt:'#6fae6a',shirtS:'#548f50',pants:'#2f5d7a',hair:H.sisB,expr:'happy',sw:54,dress:true,blush:.45},
    priest:{h:500,headR:78,skin:SKIN.pale,skinS:SKIN.paleS,shirt:'#1d1d22',shirtS:'#111114',pants:'#1d1d22',hair:(cx,cy,r)=>`<path d="M${cx-r*1.05} ${cy+r*0.1} C${cx-r*1.0} ${cy-r*0.5} ${cx-r*0.8} ${cy-r*0.6} ${cx-r*0.65} ${cy-r*0.55} M${cx+r*1.05} ${cy+r*0.1} C${cx+r*1.0} ${cy-r*0.5} ${cx+r*0.8} ${cy-r*0.6} ${cx+r*0.65} ${cy-r*0.55}" stroke="#d8d4cc" stroke-width="${r*0.18}" fill="none" stroke-linecap="round"/>`,expr:'neutral',sw:80,dress:true,browTilt:-0.6,
         faceExtra:(cx,cy,r)=>`<rect x="${cx-r*0.16}" y="${cy+r*0.98}" width="${r*0.32}" height="${r*0.14}" fill="#fff" stroke="${INK}" stroke-width="2"/>`},
    edna:{h:470,headR:80,skin:SKIN.olive,skinS:SKIN.oliveS,shirt:'#8a2c2c',shirtS:'#6a1f1f',pants:'#2b2b2b',hair:H.mum,backHair:H.mumBack,expr:'happy',sw:76,sleeve:0.45,
         faceExtra:(cx,cy,r)=>`<path d="M${cx-r*1.02} ${cy-r*0.55} Q${cx} ${cy-r*1.05} ${cx+r*1.02} ${cy-r*0.55} L${cx+r*0.95} ${cy-r*0.35} Q${cx} ${cy-r*0.72} ${cx-r*0.95} ${cy-r*0.35}Z" fill="#8a2c2c" stroke="${INK}" stroke-width="3"/>`},
  }[name];
  const p=Object.assign({},base,o,{x,y});
  if(o.scale){ p.h=base.h*o.scale; p.headR=base.headR*o.scale; p.sw=base.sw*o.scale; }
  return person(p);
}

// =====================================================================
// ADULT — stylised realistic, cel-shaded, outlined, rim light from the back-left
// u = half the head height. (hx,hy) = head centre.
// =====================================================================
function shadeClip(d,fill,shadeCol,dx,dy,rim,rimDx){
  // base fill, rim light on the left edge, cel shadow crescent on the right
  const id=uid('ac');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>
   <g clip-path="url(#${id})">
    ${rim?`<path d="M-5000 -5000 H5000 V5000 H-5000Z M0 0" fill="none"/><path d="${d}" transform="translate(${rimDx} ${Math.abs(rimDx)*0.4})" fill="none" stroke="${rim}" stroke-width="${Math.abs(rimDx)*2}" opacity=".75"/>`:''}
    <path d="M-5000 -5000 H5000 V5000 H-5000Z ${d.replace(/([\d.-]+) ([\d.-]+)/g,(m,a,b)=>(+a-dx).toFixed(1)+' '+(+b-dy).toFixed(1))}" fill="${shadeCol}" fill-rule="evenodd" opacity=".72"/>
   </g><path d="${d}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`;
}
function P(pts,cx,cy,u){ // build a path from unit points: [['M',x,y],['C',x1,y1,x2,y2,x,y],...]
  return pts.map(p=>p[0]+p.slice(1).map((v,i)=>(i%2?cy+v*u:cx+v*u).toFixed(1)).join(' ')).join(' ')+'Z';
}
const HAIR={
  cr7:{col:'#21160f',hi:'#4a3426',
    front:[['M',-0.76,-0.12],['C',-0.82,-0.62,-0.7,-0.98,-0.36,-1.1],['C',-0.2,-1.3,0.2,-1.36,0.46,-1.22],['C',0.72,-1.1,0.84,-0.8,0.77,-0.12],
       ['C',0.72,-0.38,0.66,-0.56,0.56,-0.62],['C',0.3,-0.72,0.1,-0.66,-0.05,-0.7],['C',-0.25,-0.74,-0.5,-0.66,-0.62,-0.52],['C',-0.7,-0.42,-0.72,-0.28,-0.76,-0.12]],
    lines:[[[-0.3,-0.95],[0.05,-1.18],[0.4,-1.12]],[[-0.5,-0.78],[-0.2,-1.0],[0.2,-1.02]]]},
  short:{col:'#2b1d15',hi:'#4b3426',front:[['M',-0.76,-0.1],['C',-0.82,-0.75,-0.45,-1.08,0,-1.08],['C',0.45,-1.08,0.82,-0.75,0.76,-0.1],['C',0.7,-0.42,0.5,-0.62,0.2,-0.64],['C',-0.1,-0.66,-0.55,-0.6,-0.76,-0.1]],lines:[]},
  grey:{col:'#9a958e',hi:'#c9c4bc',front:[['M',-0.76,-0.1],['C',-0.82,-0.75,-0.45,-1.08,0,-1.08],['C',0.45,-1.08,0.82,-0.75,0.76,-0.1],['C',0.7,-0.42,0.5,-0.6,0.15,-0.6],['C',-0.15,-0.62,-0.55,-0.6,-0.76,-0.1]],lines:[]},
  bald:{col:'#3a2a20',hi:'#3a2a20',front:[['M',-0.77,-0.05],['C',-0.78,-0.25,-0.76,-0.4,-0.7,-0.5],['L',-0.64,-0.38],['C',-0.68,-0.25,-0.7,-0.15,-0.7,-0.02]],lines:[],right:true},
  buzz:{col:'#1c140f',hi:'#1c140f',front:[['M',-0.76,-0.12],['C',-0.82,-0.78,-0.45,-1.04,0,-1.04],['C',0.45,-1.04,0.82,-0.78,0.76,-0.12],['C',0.68,-0.5,0.42,-0.68,0,-0.68],['C',-0.42,-0.68,-0.68,-0.5,-0.76,-0.12]],lines:[]},
  longF:{col:'#2a1810',hi:'#4d2f20',back:[['M',-0.86,-0.3],['C',-1.0,0.6,-0.95,1.5,-0.7,2.0],['L',0.7,2.0],['C',0.95,1.5,1.0,0.6,0.86,-0.3]],
    front:[['M',-0.8,0.2],['C',-0.9,-0.7,-0.5,-1.1,0.05,-1.1],['C',0.6,-1.1,0.9,-0.7,0.8,0.2],['C',0.72,-0.3,0.55,-0.6,0.25,-0.66],['C',0.0,-0.5,-0.35,-0.52,-0.6,-0.45],['C',-0.72,-0.25,-0.76,0,-0.8,0.2]],lines:[]},
  bunF:{col:'#3a2117',hi:'#5d3a28',bun:true,front:[['M',-0.78,0.0],['C',-0.86,-0.75,-0.45,-1.08,0.02,-1.08],['C',0.5,-1.08,0.86,-0.75,0.78,0.0],['C',0.7,-0.4,0.45,-0.62,0.1,-0.64],['C',-0.25,-0.62,-0.6,-0.5,-0.78,0.0]],lines:[]},
  greyF:{col:'#a39d96',hi:'#cfc9c1',bun:true,front:[['M',-0.78,0.0],['C',-0.86,-0.75,-0.45,-1.08,0.02,-1.08],['C',0.5,-1.08,0.86,-0.75,0.78,0.0],['C',0.7,-0.4,0.45,-0.62,0.1,-0.64],['C',-0.25,-0.62,-0.6,-0.5,-0.78,0.0]],lines:[]},
  curly:{col:'#1a120d',hi:'#1a120d',curly:true,front:[['M',-0.8,-0.1],['C',-0.95,-0.9,-0.5,-1.2,0,-1.2],['C',0.5,-1.2,0.95,-0.9,0.8,-0.1],['C',0.7,-0.5,0.4,-0.66,0,-0.66],['C',-0.4,-0.66,-0.7,-0.5,-0.8,-0.1]],lines:[]},
};
function adultHead(cx,cy,u,o={}){
  const skin=o.skin||SKIN.cr, sh=o.skinS||SKIN.crS, rim=o.rim===false?null:(o.rim||'#ffe7c4');
  const hair=HAIR[o.hair||'cr7'];
  const expr=o.expr||'neutral';
  let s='';
  if(hair.back) s+=`<path d="${P(hair.back,cx,cy,u)}" fill="${hair.col}" stroke="${INK}" stroke-width="3"/>`;
  if(hair.bun) s+=`<circle cx="${cx+u*0.1}" cy="${cy-u*1.12}" r="${u*0.34}" fill="${hair.col}" stroke="${INK}" stroke-width="3"/>`;
  // neck
  const nd=P([['M',-0.4,0.55],['L',-0.44,1.55],['L',0.44,1.55],['L',0.4,0.55]],cx,cy,u);
  s+=shadeClip(nd,skin,sh,u*0.3,0,null,0);
  s+=`<path d="${P([['M',-0.36,0.72],['C',-0.1,1.02,0.2,1.0,0.36,0.72],['L',0.36,0.9],['C',0.1,1.18,-0.2,1.12,-0.36,0.9]],cx,cy,u)}" fill="${sh}" opacity=".9"/>`;
  // ears
  for(const sg of [-1,1]) s+=`<ellipse cx="${cx+sg*u*0.74}" cy="${cy+u*0.06}" rx="${u*0.11}" ry="${u*0.2}" fill="${sg>0?sh:skin}" stroke="${INK}" stroke-width="3"/>
      <path d="M${cx+sg*u*0.72} ${cy-u*0.04} q${sg*u*0.06} ${u*0.1} 0 ${u*0.2}" stroke="${sh}" stroke-width="${u*0.03}" fill="none"/>`;
  const fd=P(o.jaw==='soft'?[['M',-0.72,-0.15],['C',-0.74,0.3,-0.6,0.68,-0.38,0.86],['C',-0.22,0.98,0.22,0.98,0.38,0.86],['C',0.6,0.68,0.74,0.3,0.72,-0.15],['C',0.72,-0.78,0.4,-1.02,0,-1.02],['C',-0.4,-1.02,-0.72,-0.78,-0.72,-0.15]]
     :[['M',-0.72,-0.15],['C',-0.74,0.25,-0.64,0.52,-0.5,0.7],['C',-0.34,0.9,-0.16,0.99,0,0.99],['C',0.16,0.99,0.34,0.9,0.5,0.7],['C',0.64,0.52,0.74,0.25,0.72,-0.15],['C',0.72,-0.78,0.4,-1.02,0,-1.02],['C',-0.4,-1.02,-0.72,-0.78,-0.72,-0.15]],cx,cy,u);
  s+=shadeClip(fd,skin,sh,u*0.2,u*0.03,rim,u*0.035);
  // features
  const ey=cy+u*0.02, ed=u*0.3, E=1.15, iris=o.iris||'#3a2416';
  const brow=(sg,lift,inner)=>{const x0=cx+sg*u*0.1, x1=cx+sg*u*0.48; const y0=cy-u*0.17-inner*u, y1=cy-u*0.2-lift*u;
     return `<path d="M${x0} ${y0} Q${(x0+x1)/2} ${Math.min(y0,y1)-u*0.07} ${x1} ${y1+u*0.03} L${x1} ${y1+u*0.07} Q${(x0+x1)/2} ${Math.min(y0,y1)+u*0.0} ${x0} ${y0+u*0.07}Z" fill="${o.browC||hair.col==='#9a958e'?'#6c665f':'#22160f'}" stroke="${INK}" stroke-width="1.5"/>`;};
  const eyeOpen=(sg,wide=1,look=0)=>{const x=cx+sg*ed;
     return `<path d="M${x-u*0.14} ${ey} Q${x} ${ey-u*0.1*wide} ${x+u*0.14} ${ey} Q${x} ${ey+u*0.07*wide} ${x-u*0.14} ${ey}Z" fill="#f6f1ea" stroke="${INK}" stroke-width="2"/>
       <circle cx="${x+look*u*0.04}" cy="${ey-u*0.005}" r="${u*0.058*Math.min(wide,1.1)}" fill="${iris}"/><circle cx="${x+look*u*0.04}" cy="${ey}" r="${u*0.028}" fill="#0d0907"/>
       <circle cx="${x+look*u*0.04-u*0.02}" cy="${ey-u*0.025}" r="${u*0.014}" fill="#fff"/>
       <path d="M${x-u*0.16} ${ey+u*0.005} Q${x} ${ey-u*0.12*wide} ${x+u*0.16} ${ey-u*0.01}" stroke="${INK}" stroke-width="${u*0.035}" fill="none" stroke-linecap="round"/>
       <path d="M${x-u*0.1} ${ey+u*0.075} Q${x} ${ey+u*0.1} ${x+u*0.1} ${ey+u*0.07}" stroke="${sh}" stroke-width="${u*0.02}" fill="none"/>`;};
  const eyeShut=(sg,up=0)=>{const x=cx+sg*ed; return `<path d="M${x-u*0.15} ${ey} Q${x} ${ey+(up?-1:1)*u*0.07} ${x+u*0.15} ${ey}" stroke="${INK}" stroke-width="${u*0.04}" fill="none" stroke-linecap="round"/>`;};
  let eyes='',brows='',mouth='';
  const my=cy+u*0.56;
  switch(expr){
    case 'smile': eyes=eyeOpen(-1,0.85)+eyeOpen(1,0.85); brows=brow(-1,0.02,0)+brow(1,0.02,0);
      mouth=`<path d="M${cx-u*0.22} ${my-u*0.03} Q${cx} ${my+u*0.12} ${cx+u*0.22} ${my-u*0.03} Q${cx} ${my+u*0.03} ${cx-u*0.22} ${my-u*0.03}Z" fill="#fff" stroke="${INK}" stroke-width="2.4"/>`; break;
    case 'grin': case 'shout': eyes=(expr==='shout'?eyeShut(-1,1)+eyeShut(1,1):eyeOpen(-1,0.9)+eyeOpen(1,0.9)); brows=brow(-1,0.08,-0.02)+brow(1,0.08,-0.02);
      mouth=`<path d="M${cx-u*0.24} ${my-u*0.08} Q${cx} ${my-u*0.04} ${cx+u*0.24} ${my-u*0.08} Q${cx+u*0.2} ${my+u*0.26} ${cx} ${my+u*0.28} Q${cx-u*0.2} ${my+u*0.26} ${cx-u*0.24} ${my-u*0.08}Z" fill="#6b1f1a" stroke="${INK}" stroke-width="2.6"/>
        <path d="M${cx-u*0.2} ${my-u*0.06} Q${cx} ${my-u*0.02} ${cx+u*0.2} ${my-u*0.06} L${cx+u*0.18} ${my+u*0.02} Q${cx} ${my+u*0.05} ${cx-u*0.18} ${my+u*0.02}Z" fill="#fff"/>`; break;
    case 'sad': case 'cry': eyes=(expr==='cry'?eyeShut(-1)+eyeShut(1):eyeOpen(-1,0.75,0)+eyeOpen(1,0.75,0)); brows=brow(-1,-0.02,0.1)+brow(1,-0.02,0.1);
      mouth=`<path d="M${cx-u*0.17} ${my+u*0.03} Q${cx} ${my-u*0.06} ${cx+u*0.17} ${my+u*0.03}" stroke="${INK}" stroke-width="${u*0.04}" fill="none" stroke-linecap="round"/>`;
      if(expr==='cry') mouth+=`<path d="M${cx-u*0.3} ${ey+u*0.05} q${-u*0.03} ${u*0.3} ${u*0.0} ${u*0.55}" stroke="#a8defa" stroke-width="${u*0.05}" fill="none" stroke-linecap="round"/><path d="M${cx+u*0.3} ${ey+u*0.05} q${u*0.03} ${u*0.3} ${u*0.0} ${u*0.55}" stroke="#a8defa" stroke-width="${u*0.05}" fill="none" stroke-linecap="round"/>
         <path d="M${cx+u*0.3} ${ey+u*0.6} q${u*0.05} ${u*0.08} 0 ${u*0.13} q${-u*0.05} ${-u*0.05} 0 ${-u*0.13}Z" fill="#bfe6fb" stroke="#3b7ea8" stroke-width="1.5"/>`; break;
    case 'wink': eyes=eyeOpen(-1,0.95,0.3)+eyeShut(1,1); brows=brow(-1,0.06,0)+brow(1,-0.04,-0.04);
      mouth=`<path d="M${cx-u*0.2} ${my} Q${cx+u*0.05} ${my+u*0.1} ${cx+u*0.24} ${my-u*0.08}" stroke="${INK}" stroke-width="${u*0.04}" fill="none" stroke-linecap="round"/>`; break;
    case 'closed': eyes=eyeShut(-1)+eyeShut(1); brows=brow(-1,0,0.02)+brow(1,0,0.02);
      mouth=`<path d="M${cx-u*0.16} ${my} h${u*0.32}" stroke="${INK}" stroke-width="${u*0.035}" stroke-linecap="round"/>`; break;
    case 'shock': eyes=eyeOpen(-1,1.25)+eyeOpen(1,1.25); brows=brow(-1,0.14,0.08)+brow(1,0.14,0.08);
      mouth=`<ellipse cx="${cx}" cy="${my+u*0.04}" rx="${u*0.1}" ry="${u*0.12}" fill="#5a1a16" stroke="${INK}" stroke-width="2.4"/>`; break;
    case 'determined': eyes=eyeOpen(-1,0.8)+eyeOpen(1,0.8); brows=brow(-1,-0.06,-0.06)+brow(1,-0.06,-0.06);
      mouth=`<path d="M${cx-u*0.18} ${my} Q${cx} ${my+u*0.02} ${cx+u*0.18} ${my}" stroke="${INK}" stroke-width="${u*0.04}" fill="none" stroke-linecap="round"/>`; break;
    case 'angry': eyes=eyeOpen(-1,0.75)+eyeOpen(1,0.75); brows=brow(-1,-0.1,-0.1)+brow(1,-0.1,-0.1);
      mouth=`<path d="M${cx-u*0.18} ${my+u*0.03} Q${cx} ${my-u*0.04} ${cx+u*0.18} ${my+u*0.03}" stroke="${INK}" stroke-width="${u*0.045}" fill="none" stroke-linecap="round"/>`; break;
    default: eyes=eyeOpen(-1)+eyeOpen(1); brows=brow(-1,0,0)+brow(1,0,0);
      mouth=`<path d="M${cx-u*0.18} ${my} Q${cx} ${my+u*0.05} ${cx+u*0.18} ${my}" stroke="${INK}" stroke-width="${u*0.038}" fill="none" stroke-linecap="round"/>`;
  }
  // nose and lip shading
  const nose=`<path d="M${cx+u*0.04} ${cy+u*0.06} Q${cx+u*0.1} ${cy+u*0.26} ${cx+u*0.08} ${cy+u*0.34}" stroke="${sh}" stroke-width="${u*0.04}" fill="none" stroke-linecap="round"/>
    <path d="M${cx-u*0.1} ${cy+u*0.36} Q${cx} ${cy+u*0.42} ${cx+u*0.1} ${cy+u*0.36}" stroke="${INK}" stroke-width="${u*0.03}" fill="none" stroke-linecap="round"/>
    <path d="M${cx+u*0.06} ${cy+u*0.4} q${u*0.07} ${-u*0.02} ${u*0.1} ${-u*0.06}" stroke="${sh}" stroke-width="${u*0.05}" fill="none" opacity=".8"/>
    ${o.female?'':`<path d="M${cx-u*0.1} ${my+u*0.12} Q${cx} ${my+u*0.17} ${cx+u*0.1} ${my+u*0.12}" stroke="${sh}" stroke-width="${u*0.035}" fill="none" opacity=".7"/>`}
    ${o.female?`<path d="M${cx-u*0.15} ${my+u*0.02} Q${cx} ${my+u*0.12} ${cx+u*0.15} ${my+u*0.02}" stroke="#b05a52" stroke-width="${u*0.06}" fill="none" opacity=".55"/>`:''}`;
  const cheek=o.female?`<ellipse cx="${cx-u*0.38}" cy="${cy+u*0.3}" rx="${u*0.12}" ry="${u*0.06}" fill="#e07a6a" opacity=".3"/><ellipse cx="${cx+u*0.38}" cy="${cy+u*0.3}" rx="${u*0.12}" ry="${u*0.06}" fill="#e07a6a" opacity=".3"/>`:'';
  const stub=o.beard?`<path d="${P([['M',-0.62,0.35],['C',-0.5,0.8,-0.2,0.98,0,0.98],['C',0.2,0.98,0.5,0.8,0.62,0.35],['C',0.4,0.62,0.2,0.72,0,0.72],['C',-0.2,0.72,-0.4,0.62,-0.62,0.35]],cx,cy,u)}" fill="${o.beard}" opacity=".85"/>`:'';
  s+=stub+cheek+nose+eyes+brows+mouth;
  // hair (front)
  if(hair.curly){
    let c=''; for(let i=0;i<22;i++){const a=Math.PI*(1.05+i/21*0.9); c+=`<circle cx="${cx+Math.cos(a)*u*0.8}" cy="${cy-u*0.2+Math.sin(a)*u*0.85}" r="${u*0.2}" fill="${hair.col}" stroke="${INK}" stroke-width="2"/>`;} s+=c;
  }
  s+=`<path d="${P(hair.front,cx,cy,u)}" fill="${hair.col}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  if(hair.right) s+=`<path d="${P(hair.front.map(p=>[p[0],...p.slice(1).map((v,i)=>i%2?v:-v)]),cx,cy,u)}" fill="${hair.col}" stroke="${INK}" stroke-width="3"/>`;
  for(const ln of hair.lines) s+=`<path d="M${cx+ln[0][0]*u} ${cy+ln[0][1]*u} Q${cx+ln[1][0]*u} ${cy+ln[1][1]*u} ${cx+ln[2][0]*u} ${cy+ln[2][1]*u}" stroke="${hair.hi}" stroke-width="${u*0.05}" fill="none" stroke-linecap="round"/>`;
  if(o.hair==='cr7'||!o.hair) s+=`<path d="M${cx-u*0.76} ${cy-u*0.1} L${cx-u*0.74} ${cy+u*0.2} L${cx-u*0.68} ${cy+u*0.18} L${cx-u*0.68} ${cy-u*0.2}Z M${cx+u*0.76} ${cy-u*0.1} L${cx+u*0.74} ${cy+u*0.2} L${cx+u*0.68} ${cy+u*0.18} L${cx+u*0.68} ${cy-u*0.2}Z" fill="${hair.col}"/>`;
  return s;
}
// arm presets in head units, relative to each shoulder: [elbow, wrist]
const ARMS={
  down:[[[-0.3,2.4],[-0.25,4.7]],[[0.3,2.4],[0.25,4.7]]],
  relaxed:[[[-0.45,2.3],[-0.3,4.6]],[[0.45,2.3],[0.3,4.6]]],
  siu:[[[-1.6,1.6],[-2.7,3.2]],[[1.6,1.6],[2.7,3.2]]],
  up:[[[-1.0,-1.6],[-1.4,-3.6]],[[1.0,-1.6],[1.4,-3.6]]],
  trophy:[[[-1.1,-1.3],[-0.45,-3.1]],[[1.1,-1.3],[0.45,-3.1]]],
  faceHands:[[[-0.4,1.2],[1.35,-1.55]],[[0.4,1.2],[-1.35,-1.55]]],
  clap:[[[-0.9,2.0],[1.0,1.0]],[[0.9,2.0],[-1.0,1.05]]],
  cradle:[[[-0.7,2.2],[1.4,2.6]],[[0.7,2.2],[-1.2,2.3]]],
  point:[[[-0.3,2.4],[-0.25,4.7]],[[1.7,0.3],[3.4,-0.3]]],
  pointL:[[[-1.7,0.3],[-3.4,-0.3]],[[0.3,2.4],[0.25,4.7]]],
  hips:[[[-1.4,1.6],[-0.6,3.0]],[[1.4,1.6],[0.6,3.0]]],
  wave:[[[-0.3,2.4],[-0.25,4.7]],[[1.3,0.1],[1.6,-2.0]]],
  applaud:[[[-0.8,1.4],[0.9,0.3]],[[0.8,1.4],[-0.8,0.25]]],
  phone:[[[-0.3,2.4],[-0.25,4.7]],[[0.9,2.0],[-0.25,0.15]]],
  holdOut:[[[-0.7,2.2],[0.3,2.9]],[[0.7,2.2],[1.6,2.6]]],
  shirtUp:[[[-1.0,1.0],[-0.4,-0.6]],[[1.0,1.0],[0.4,-0.6]]],
  armband:[[[-0.3,2.4],[-0.25,4.7]],[[0.6,2.2],[-0.6,2.4]]],
  kneelUp:[[[-1.3,-1.0],[-1.8,-2.9]],[[1.3,-1.0],[1.8,-2.9]]],
  shake:[[[-0.4,2.4],[-0.8,4.4]],[[0.4,2.4],[0.8,4.4]]],
};
// legs: [knee, ankle] relative to each hip, head units
const LEGS={
  stand:[[[-0.1,3.3],[-0.15,6.6]],[[0.1,3.3],[0.15,6.6]]],
  walk:[[[0.35,3.2],[0.7,6.4]],[[-0.15,3.3],[-0.75,6.3]]],
  run:[[[1.3,2.4],[0.9,5.6]],[[-0.4,3.2],[-1.7,5.6]]],
  kneel:[[[0.9,1.9],[1.0,3.6]],[[0.1,3.3],[-2.3,3.5]],'kneel'],
  sit:[[[-1.6,0.2],[-1.7,3.8]],[[-1.4,0.2],[-1.3,3.8]],'sit'],
  wide:[[[-0.6,3.2],[-1.0,6.5]],[[0.6,3.2],[1.0,6.5]]],
};
// o: hx,hy,u, kit, expr, arms, legs, back, num, hair, skin, rim, hold(svg drawn in hands), armband, crop (no legs)
function man(o){
  const cx=o.hx, cy=o.hy, u=o.u; const kit=KIT[o.kit||'united'];
  const skin=o.skin||SKIN.cr, sh=o.skinS||SKIN.crS, rim=o.rim===false?null:(o.rim||'#ffe7c4');
  const back=!!o.back;
  const shY=cy+u*1.62, shX=u*1.95, hipY=cy+u*5.3, hipX=u*0.95;
  let s='';
  const arms=(ARMS[o.arms||'down']).map(a=>a.map(p=>[p[0],p[1]]));
  const legs=LEGS[o.legs||'stand'];
  // legs
  const lg=[];
  if(!o.crop){
    for(const [i,sg] of [[0,-1],[1,1]]){
      const hx=cx+sg*hipX*0.6, hy=hipY+u*0.3; const L=legs[i];
      const knee=[hx+L[0][0]*u, hy+L[0][1]*u], ank=[hx+L[1][0]*u, hy+L[1][1]*u];
      lg.push({hx,hy,knee,ank,sg});
    }
    let legSvg='';
    for(const L of lg){
      const w=u*0.78;
      legSvg+=capS([[L.hx,L.hy],L.knee,L.ank],w,skin,sh,1);
      const k2=[L.knee[0]+(L.ank[0]-L.knee[0])*0.22,L.knee[1]+(L.ank[1]-L.knee[1])*0.22];
      legSvg+=capS([k2,L.ank],w*1.05,kit.socks||'#eee','#00000033',1);
      if(kit.long) legSvg+=capS([[L.hx,L.hy],L.knee,L.ank],w*1.12,kit.shorts,'#00000040',1);
      const bx=L.ank[0], by=L.ank[1]+u*0.32, dir=(legs[2]==='kneel'&&L.sg>0)?-1:1;
      legSvg+=`<path d="M${bx-u*0.38*dir} ${by-u*0.32} C${bx-u*0.4*dir} ${by+u*0.05} ${bx-u*0.4*dir} ${by+u*0.1} ${bx-u*0.3*dir} ${by+u*0.12} L${bx+u*0.62*dir} ${by+u*0.12} C${bx+u*0.75*dir} ${by+u*0.1} ${bx+u*0.72*dir} ${by-u*0.14} ${bx+u*0.5*dir} ${by-u*0.2} L${bx+u*0.3*dir} ${by-u*0.36}Z" fill="${kit.suit?'#1a1a1a':(o.boots||'#1b1b1d')}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        ${kit.suit?'':`<path d="M${bx-u*0.2*dir} ${by+u*0.06} h${u*0.7*dir}" stroke="${o.bootTrim||'#e9e4da'}" stroke-width="${u*0.05}"/>`}`;
    }
    s+=legSvg;
    if(!kit.long){
      const shd=`M${cx-u*1.25} ${hipY-u*0.4} L${cx+u*1.25} ${hipY-u*0.4} L${cx+u*1.45} ${hipY+u*2.0} L${cx+u*0.12} ${hipY+u*2.1} L${cx} ${hipY+u*1.1} L${cx-u*0.12} ${hipY+u*2.1} L${cx-u*1.45} ${hipY+u*2.0}Z`;
      s+=shadeClip(shd,kit.shorts,'#00000055',u*0.4,0,null,0);
    }
  }
  // torso
  const td=`M${cx-shX} ${shY+u*0.25} C${cx-shX-u*0.1} ${shY-u*0.15} ${cx-u*0.8} ${shY-u*0.35} ${cx} ${shY-u*0.38} C${cx+u*0.8} ${shY-u*0.35} ${cx+shX+u*0.1} ${shY-u*0.15} ${cx+shX} ${shY+u*0.25}
    C${cx+shX-u*0.05} ${shY+u*1.6} ${cx+u*1.3} ${hipY-u*1.2} ${cx+u*1.28} ${hipY} L${cx-u*1.28} ${hipY} C${cx-u*1.3} ${hipY-u*1.2} ${cx-shX+u*0.05} ${shY+u*1.6} ${cx-shX} ${shY+u*0.25}Z`;
  const tid=uid('tt');
  let pat='';
  if(kit.stripe){ const n=kit.stripes; for(let i=0;i<n;i++){ const sx=cx-shX+(i+0.5)*(2*shX/n)-shX/n*0.28; pat+=`<rect x="${sx}" y="${shY-u}" width="${shX/n*1.0}" height="${u*6}" fill="${kit.stripe}"/>`; } }
  if(kit.hoop){ for(let i=0;i<kit.hoops;i++) pat+=`<rect x="${cx-shX*1.2}" y="${shY+u*0.4+i*u*0.95}" width="${shX*2.4}" height="${u*0.48}" fill="${kit.hoop}"/>`; }
  if(kit.check){ for(let i=0;i<8;i++)for(let j=0;j<8;j++) if((i+j)%2) pat+=`<rect x="${cx-shX+i*u*0.45}" y="${shY-u*0.4+j*u*0.45}" width="${u*0.45}" height="${u*0.45}" fill="${kit.check}"/>`; }
  let torso=`<clipPath id="${tid}"><path d="${td}"/></clipPath><path d="${td}" fill="${kit.shirt}"/>
   <g clip-path="url(#${tid})">${pat}
     <path d="M${cx+u*0.65} ${shY-u} C${cx+u*1.0} ${shY+u*1.6} ${cx+u*0.85} ${hipY-u*0.5} ${cx+u*0.9} ${hipY+u} H${cx+u*4} V${shY-u}Z" fill="#000" opacity=".2"/>
     ${rim?`<path d="${td}" transform="translate(${u*0.06} ${u*0.03})" fill="none" stroke="${rim}" stroke-width="${u*0.1}" opacity=".6"/>`:''}
     <path d="M${cx-u*0.9} ${hipY-u*0.6} q${u*0.5} ${-u*0.3} ${u*0.8} ${-u*0.05} M${cx-u*0.2} ${shY+u*1.4} q${u*0.3} ${u*0.6} ${u*0.05} ${u*1.3}" stroke="#000" stroke-width="${u*0.05}" opacity=".12" fill="none"/>
     ${back&&o.num?`<text x="${cx}" y="${shY+u*2.55}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${u*2.1}" fill="${kit.trim||(kit.shirt==='#f4f2ec'||kit.shirt==='#f6f4ee'?'#1b1b1b':'#f4f2ec')}" stroke="${INK}" stroke-width="2.5">${o.num}</text>`:''}
     ${!back&&o.num&&o.frontNum?`<text x="${cx+u*0.6}" y="${shY+u*1.4}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${u*0.8}" fill="${kit.trim||'#fff'}">${o.num}</text>`:''}
     ${kit.suit&&!back?`<path d="M${cx-u*0.5} ${shY-u*0.35} L${cx} ${shY+u*2.2} L${cx+u*0.5} ${shY-u*0.35}Z" fill="#f2efe8"/><path d="M${cx-u*0.12} ${shY+u*0.1} L${cx} ${shY+u*2.0} L${cx+u*0.12} ${shY+u*0.1}Z" fill="${o.tie||'#7a1f24'}"/><path d="M${cx-u*0.55} ${shY-u*0.4} L${cx-u*0.15} ${shY+u*2.3} M${cx+u*0.55} ${shY-u*0.4} L${cx+u*0.15} ${shY+u*2.3}" stroke="${INK}" stroke-width="3"/>`:''}
   </g><path d="${td}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`;
  if(!back&&!kit.suit) torso+=`<path d="M${cx-u*0.42} ${shY-u*0.36} Q${cx} ${shY+u*0.35} ${cx+u*0.42} ${shY-u*0.36}" fill="${kit.trim||kit.shirtS}" stroke="${INK}" stroke-width="3"/>
       <path d="M${cx-u*0.3} ${shY-u*0.34} Q${cx} ${shY+u*0.18} ${cx+u*0.3} ${shY-u*0.34}" fill="${skin}" stroke="${INK}" stroke-width="2"/>
       ${o.crest!==false&&!kit.long?`<path d="M${cx-u*0.85} ${shY+u*0.65} h${u*0.36} v${u*0.3} q${-u*0.18} ${u*0.22} ${-u*0.36} 0Z" fill="${kit.trim||'#e8d9a0'}" stroke="${INK}" stroke-width="2" opacity=".9"/>`:''}`;
  if(o.armband) torso+='';
  // arms
  const armSvg=[];
  for(const [i,sg] of [[0,-1],[1,1]]){
    const sx=cx+sg*(shX-u*0.25), sy=shY+u*0.35;
    const a=arms[i]; const el=[sx+a[0][0]*u, sy+a[0][1]*u], wr=[sx+a[1][0]*u, sy+a[1][1]*u];
    let g=capS([[sx,sy],el,wr],u*0.6,skin,sh,sg>0?1:-1);
    const sl=[sx+(el[0]-sx)*(kit.long?1:0.62), sy+(el[1]-sy)*(kit.long?1:0.62)];
    g+=capS([[sx,sy],sl],u*0.78,kit.shirt,'#00000030',1);
    if(kit.long) g+=capS([[sx,sy],el,[el[0]+(wr[0]-el[0])*0.85,el[1]+(wr[1]-el[1])*0.85]],u*0.62,kit.shirt,'#00000030',1);
    if(o.armband&&sg<0) g+=`<path d="M${sx+(el[0]-sx)*0.45-u*0.34} ${sy+(el[1]-sy)*0.45} h${u*0.68}" stroke="#f2c230" stroke-width="${u*0.22}"/>`;
    const ang=Math.atan2(wr[1]-el[1],wr[0]-el[0])*180/Math.PI-90;
    g+=hand(wr[0],wr[1],u*0.0175,ang+(sg>0?0:180),skin,sh);
    armSvg.push(g);
  }
  const front=['faceHands','clap','cradle','applaud','phone','holdOut','armband','shirtUp'].includes(o.arms);
  const head=back?`${(()=>{const nd=P([['M',-0.34,0.55],['L',-0.36,1.55],['L',0.36,1.55],['L',0.34,0.55]],cx,cy,u);return shadeClip(nd,skin,sh,-u*0.3,0,null,0)})()}
      <ellipse cx="${cx}" cy="${cy}" rx="${u*0.74}" ry="${u*1.0}" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <path d="${P([['M',-0.76,0.25],['C',-0.86,-0.75,-0.45,-1.12,0,-1.12],['C',0.45,-1.12,0.86,-0.75,0.76,0.25],['C',0.5,0.5,-0.5,0.5,-0.76,0.25]],cx,cy,u)}" fill="${HAIR[o.hair||'cr7'].col}" stroke="${INK}" stroke-width="3"/>
      ${HAIR[o.hair||'cr7'].back?`<path d="${P(HAIR[o.hair].back,cx,cy,u)}" fill="${HAIR[o.hair].col}" stroke="${INK}" stroke-width="3"/>`:''}
      <ellipse cx="${cx-u*0.76}" cy="${cy+u*0.06}" rx="${u*0.1}" ry="${u*0.2}" fill="${skin}" stroke="${INK}" stroke-width="3"/><ellipse cx="${cx+u*0.76}" cy="${cy+u*0.06}" rx="${u*0.1}" ry="${u*0.2}" fill="${sh}" stroke="${INK}" stroke-width="3"/>`
    : adultHead(cx,cy,u,{expr:o.expr,hair:o.hair,skin,skinS:sh,rim,female:o.female,beard:o.beard,jaw:o.jaw,iris:o.iris});
  s+=(front?'':armSvg.join(''))+torso+head+(o.hold||'')+(front?armSvg.join(''):'');
  if(o.shirtOverFace) s+=`<path d="M${cx-u*1.3} ${cy+u*1.6} C${cx-u*1.4} ${cy-u*0.2} ${cx-u*0.9} ${cy-u*1.0} ${cx} ${cy-u*1.05} C${cx+u*0.9} ${cy-u*1.0} ${cx+u*1.4} ${cy-u*0.2} ${cx+u*1.3} ${cy+u*1.6}Z" fill="${kit.shirt}" stroke="${INK}" stroke-width="3"/>
    <path d="M${cx+u*0.4} ${cy-u*0.9} C${cx+u*1.0} ${cy-u*0.2} ${cx+u*1.1} ${cy+u*0.6} ${cx+u*1.2} ${cy+u*1.5} L${cx+u*1.3} ${cy+u*1.6} C${cx+u*1.4} ${cy-u*0.2} ${cx+u*0.9} ${cy-u*1.0} ${cx+u*0.4} ${cy-u*0.9}Z" fill="#000" opacity=".2"/>
    <path d="M${cx-u*1.0} ${cy+u*0.1} q${u*0.4} ${u*0.3} ${u*0.8} 0 M${cx+u*0.2} ${cy+u*0.5} q${u*0.4} ${u*0.3} ${u*0.7} 0" stroke="#000" stroke-width="3" opacity=".2" fill="none"/>`;
  const shadow=o.noShadow||o.crop?'':`<ellipse cx="${cx}" cy="${hipY+u*({kneel:3.9,sit:4.1}[o.legs]??7.2)}" rx="${u*2.4}" ry="${u*0.4}" fill="#000" opacity=".25"/>`;
  return `<g transform="${o.flip?`translate(${2*cx} 0) scale(-1 1)`:''}">${shadow}${s}</g>`;
}
// Ronaldo shortcut. age 18-41: hair and jaw stay; colours and rim set per scene.
function cr(o){ return man(Object.assign({hair:'cr7',skin:SKIN.cr,skinS:SKIN.crS},o)); }
// a far-off crowd/players silhouette helper
function silhouetteMan(x,y,h,col='#1a1a1e',arms='down'){
  const u=h/15; return `<g opacity="1">${man({hx:x,hy:y-h+u,u,kit:'coat',arms,rim:false,crest:false,noShadow:true}).replace(/fill="#[0-9a-fA-F]{3,6}"/g,`fill="${col}"`).replace(/stroke="#[0-9a-fA-F]{3,6}"/g,`stroke="${col}"`)}</g>`;
}
