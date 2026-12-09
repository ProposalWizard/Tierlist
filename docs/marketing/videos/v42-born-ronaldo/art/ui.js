// =====================================================================
// UI — overlays rendered on transparent frames; the compositor animates them (pop, slam, slide).
// =====================================================================
window.UI={};
const OV=inner=>`<svg width="1920" height="1080" viewBox="0 0 1920 1080">${inner}</svg>`;
UI.pill=o=>OV(pill(o.text,o.x,o.y,{fs:o.fs||36,ang:o.ang??-5,tx:o.tx,ty:o.ty,bend:o.bend??20}));
UI.stamp=o=>OV(stamp(o.text,o.x,o.y,o.ang??-8,1,o.fs||52).replace('-2.2 1.45','-0.9 1.5').replace(/stroke-width="7"/,'stroke-width="9"'));
UI.tag=o=>{ const fs=34, tw=o.text.length*fs*0.74+56;
  return OV(`<g transform="translate(${1868-tw} 48)"><rect x="5" y="6" width="${tw}" height="66" rx="5" fill="#000" opacity=".3"/><rect width="${tw}" height="66" rx="5" fill="#141110"/>
   <text x="${tw/2}" y="45" text-anchor="middle" font-family="Inter" font-weight="800" font-size="${fs}" letter-spacing="3.5" fill="#f4efe6">${o.text}</text></g>`); };
UI.age=o=>{ const t=o.text, fs=o.fs||40, w=t.length*fs*0.72+60;
  return OV(`<g transform="translate(${o.x||60} ${o.y||56}) rotate(${o.ang??-3})"><rect x="4" y="6" width="${w}" height="${fs*1.6}" rx="8" fill="#000" opacity=".3"/>
   <rect width="${w}" height="${fs*1.6}" rx="8" fill="#141110"/><rect x="8" y="8" width="${w-16}" height="${fs*1.6-16}" rx="5" fill="none" stroke="#f4efe6" stroke-width="2" opacity=".5"/>
   <text x="${w/2}" y="${fs*1.13}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${fs}" letter-spacing="4" fill="#f4efe6">${t}</text></g>`); };
UI.caption=o=>{ // the 'REMEMBER THIS ...' line: big, white, shadowed, in the lower third
  const fs=o.fs||74; return OV(`<g transform="translate(${o.x||960} ${o.y||930})"><text text-anchor="middle" font-family="Zilla" font-weight="700" font-size="${fs}" letter-spacing="6" fill="#000" opacity=".55" transform="translate(5 6)">${o.text}</text>
   <text text-anchor="middle" font-family="Zilla" font-weight="700" font-size="${fs}" letter-spacing="6" fill="${o.col||'#fbf6ea'}" stroke="#1a1410" stroke-width="3" paint-order="stroke">${o.text}</text></g>`); };
UI.quote=o=>{ const lines=o.text.split('|'); const fs=o.fs||70;
  return OV(lines.map((l,i)=>`<text x="960" y="${540-(lines.length-1)*fs*0.62+i*fs*1.25}" text-anchor="middle" font-family="${o.font||'Zilla'}" font-weight="700" font-style="${o.italic?'italic':'normal'}" font-size="${fs}" fill="${o.col||'#efe6d4'}">${l}</text>`).join('')); };
UI.small=o=>OV(`<text x="${o.x||960}" y="${o.y||1000}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="${o.fs||30}" letter-spacing="5" fill="${o.col||'#d8d0c0'}">${o.text}</text>`);
UI.score=o=>{ // scoreboard: [home, score, away]
  const fs=o.fs||44, a=o.home, b=o.away, sc=o.score; const wa=a.length*fs*0.66+50, wb=b.length*fs*0.66+50, ws=sc.length*fs*0.7+50; const W=wa+ws+wb;
  const x=o.x??(960-W/2), y=o.y??70;
  return OV(`<g transform="translate(${x} ${y})"><rect x="6" y="8" width="${W}" height="${fs*1.7}" rx="10" fill="#000" opacity=".35"/>
   <rect width="${wa}" height="${fs*1.7}" rx="10" fill="#f4f1ea"/><rect x="${wa}" width="${ws}" height="${fs*1.7}" fill="${o.mid||'#c8231e'}"/><rect x="${wa+ws}" width="${wb}" height="${fs*1.7}" rx="10" fill="#f4f1ea"/>
   <rect x="${wa-12}" width="24" height="${fs*1.7}" fill="${o.mid||'#c8231e'}"/><rect x="${wa+ws-12}" width="24" height="${fs*1.7}" fill="${o.mid||'#c8231e'}"/>
   <text x="${wa/2}" y="${fs*1.18}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${fs}" fill="#141110">${a}</text>
   <text x="${wa+ws/2}" y="${fs*1.2}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${fs*1.1}" fill="#fff">${sc}</text>
   <text x="${wa+ws+wb/2}" y="${fs*1.18}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${fs}" fill="#141110">${b}</text></g>`); };
UI.counter=o=>{ const fs=o.fs||170;
  return OV(`<g transform="translate(${o.x||960} ${o.y||560}) rotate(${o.ang??-3})"><text text-anchor="middle" font-family="Inter" font-weight="900" font-size="${fs}" fill="#000" opacity=".4" transform="translate(8 10)">${o.text}</text>
   <text text-anchor="middle" font-family="Inter" font-weight="900" font-size="${fs}" fill="${o.col||'#fbf6ea'}" stroke="#141110" stroke-width="8" paint-order="stroke">${o.text}</text></g>`); };
UI.calendar=o=>OV(`<g transform="translate(${o.x||960} ${o.y||540}) rotate(${o.ang??-4}) scale(${o.s||1})">
   <rect x="-170" y="-210" width="340" height="440" rx="18" fill="#000" opacity=".3" transform="translate(12 14)"/>
   <rect x="-170" y="-210" width="340" height="440" rx="18" fill="#f7eedb" stroke="${INK}" stroke-width="5"/>
   <path d="M-170 -120 V-192 a18 18 0 0 1 18 -18 H152 a18 18 0 0 1 18 18 V-120Z" fill="#c8302a" stroke="${INK}" stroke-width="5"/>
   <text x="0" y="-150" text-anchor="middle" font-family="Inter" font-weight="900" font-size="38" letter-spacing="6" fill="#fff">${o.top||'YEAR'}</text>
   ${[-100,-34,34,100].map(x=>`<rect x="${x-10}" y="-234" width="20" height="48" rx="9" fill="#5a5a5a" stroke="${INK}" stroke-width="3"/>`).join('')}
   <text x="0" y="${o.big&&o.big.length>4?70:90}" text-anchor="middle" font-family="Zilla" font-weight="700" font-size="${o.big&&o.big.length>4?110:150}" fill="#2a1c16">${o.big}</text></g>`);
UI.cross=o=>OV(`<g transform="translate(${o.x} ${o.y})"><path d="M-${o.r||70} -${o.r||70} L${o.r||70} ${o.r||70} M${o.r||70} -${o.r||70} L-${o.r||70} ${o.r||70}" stroke="#d8261e" stroke-width="20" stroke-linecap="round"/></g>`);
UI.tick=o=>OV(`<g transform="translate(${o.x} ${o.y})"><circle r="90" fill="#1f9a55" stroke="#fff" stroke-width="10"/><path d="M-44 0 L-12 32 L46 -34" stroke="#fff" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`);
UI.rew=o=>OV(`<g transform="translate(1660 90)"><path d="M0 0 L-40 26 L0 52Z M44 0 L4 26 L44 52Z" fill="#fff"/><text x="60" y="44" font-family="Inter" font-weight="900" font-size="44" fill="#fff" letter-spacing="4">REW</text></g>`);
UI.clock=o=>OV(`<g transform="translate(${o.x||1600} ${o.y||110})"><rect x="-150" y="-50" width="300" height="100" rx="12" fill="#141110" stroke="#f4efe6" stroke-width="3"/><text y="30" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="70" fill="#f4efe6">${o.text}</text></g>`);
UI.wcs=o=>OV(`<g transform="translate(960 ${o.y||880})">${[2006,2010,2014,2018,2022,2026].map((y,i)=>`<g transform="translate(${(i-2.5)*230} 0)" opacity="${i<(o.n??6)?1:.3}"><circle r="86" fill="#141110" stroke="#e0b43a" stroke-width="8"/><text y="16" text-anchor="middle" font-family="Inter" font-weight="900" font-size="46" fill="#f4efe6">${y}</text><path d="M-30 -48 h60" stroke="#e0b43a" stroke-width="6"/></g>`).join('')}</g>`);
UI.buttons=o=>OV(`${[['TAKE IT ALL',560,'#c8231e'],['STAY ON THE HILL',1360,'#3e4a44']].map(([t,x,c])=>`<g transform="translate(${x} ${o.y||900})"><rect x="-300" y="-62" width="600" height="124" rx="62" fill="#000" opacity=".35" transform="translate(8 10)"/><rect x="-300" y="-62" width="600" height="124" rx="62" fill="${c}" stroke="#fbf6ea" stroke-width="6"/><text y="22" text-anchor="middle" font-family="Inter" font-weight="900" font-size="54" letter-spacing="3" fill="#fbf6ea">${t}</text></g>`).join('')}`);
UI.chapter=o=>OV(`<defs><radialGradient id="fg" r=".7"><stop offset="0" stop-color="#1a1614"/><stop offset="1" stop-color="#050404"/></radialGradient></defs>
   <rect width="1920" height="1080" fill="url(#fg)"/>
   <text x="960" y="400" text-anchor="middle" font-family="Cinz" font-size="44" letter-spacing="22" fill="#cfc6b6">${o.sub?o.sub:'CHAPTER  '+o.num}</text>
   <path d="M760 440 H900 M1020 440 H1160" stroke="#8a7f70" stroke-width="2"/><path d="M960 428 l12 12 l-12 12 l-12 -12Z" fill="none" stroke="#b9ab92" stroke-width="2.4"/>
   ${o.title.split('|').map((l,i,a)=>`<text x="960" y="${600+i*150-(a.length-1)*60}" text-anchor="middle" font-family="Frak" font-size="${o.fs||150}" fill="#efe6d4">${l}</text>`).join('')}
   <path d="M820 ${700+(o.title.split('|').length-1)*90} H1100" stroke="#8a7f70" stroke-width="2"/>`);
UI.facecam=o=>OV(`<rect width="1920" height="1080" fill="#1c1f26"/><rect x="40" y="40" width="1840" height="1000" rx="30" fill="none" stroke="#f2c230" stroke-width="10" stroke-dasharray="40 26"/>
   <circle cx="960" cy="380" r="120" fill="#2c313c" stroke="#f2c230" stroke-width="8"/><rect x="900" y="330" width="120" height="90" rx="14" fill="#f2c230"/><circle cx="960" cy="375" r="28" fill="#2c313c"/>
   <text x="960" y="610" text-anchor="middle" font-family="Inter" font-weight="900" font-size="72" letter-spacing="6" fill="#f2c230">HARRY ON CAMERA</text>
   ${o.lines.map((l,i)=>`<text x="960" y="${720+i*64}" text-anchor="middle" font-family="Inter" font-weight="700" font-size="48" fill="#f4efe6">${l}</text>`).join('')}
   <text x="960" y="980" text-anchor="middle" font-family="Inter" font-weight="700" font-size="30" letter-spacing="4" fill="#8a8f9a">PLACEHOLDER · SWAP IN HARRY'S CLIP</text>`);
UI.midroll=o=>OV(`<rect width="1920" height="1080" fill="#000" opacity=".55"/>
   <g transform="translate(960 420) rotate(-3)"><rect x="-560" y="-110" width="1120" height="220" rx="110" fill="#fbf8f1" stroke="${INK}" stroke-width="6"/>
    <text y="34" text-anchor="middle" font-family="Inter" font-weight="900" font-size="96" fill="#1b1411"><tspan fill="#0f6a3a">PLAY</tspan> or <tspan fill="#c8231e">FLY HOME?</tspan></text></g>
   <g transform="translate(960 700)"><rect x="-230" y="-60" width="460" height="120" rx="20" fill="#e3261e"/><text y="22" text-anchor="middle" font-family="Inter" font-weight="900" font-size="58" letter-spacing="3" fill="#fff">SUBSCRIBE</text></g>
   <text x="960" y="870" text-anchor="middle" font-family="Inter" font-weight="700" font-size="40" fill="#f4efe6">tell me in the comments</text>`);
UI.tally=o=>OV(`<text x="960" y="160" text-anchor="middle" font-family="Cinz" font-size="64" letter-spacing="18" fill="#efe6d4">THE COUNT</text><path d="M700 200 H1220" stroke="#8a7f70" stroke-width="3"/>`);
UI.textR=o=>OV(`<g transform="translate(${o.x} ${o.y})"><text text-anchor="${o.anchor||'middle'}" font-family="${o.font||'Inter'}" font-weight="${o.w||900}" font-size="${o.fs||60}" letter-spacing="${o.ls??2}" fill="${o.col||'#fbf6ea'}" stroke="#141110" stroke-width="${o.sw??6}" paint-order="stroke">${o.text}</text></g>`);
