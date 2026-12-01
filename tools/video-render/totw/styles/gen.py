HEAD='''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Mont;src:url(../../../video-factory/assets/montserrat-latin-800-normal.woff2) format("woff2");font-weight:800}
@font-face{font-family:Mont;src:url(../../../video-factory/assets/montserrat-latin-ext-800-normal.woff2) format("woff2");font-weight:800;unicode-range:U+0100-02AF,U+1E00-1EFF}
@font-face{font-family:Mont;src:url(../../../video-factory/assets/montserrat-latin-900-normal.woff2) format("woff2");font-weight:900}
@font-face{font-family:Mont;src:url(../../../video-factory/assets/montserrat-latin-ext-900-normal.woff2) format("woff2");font-weight:900;unicode-range:U+0100-02AF,U+1E00-1EFF}
body{margin:0;background:#000}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const W=1080,H=1920,c=document.getElementById("c"),g=c.getContext("2d"),cl=x=>Math.max(0,Math.min(1,x)),ez=x=>1-Math.pow(1-cl(x),3);
const pop=x=>{x=cl(x);return 1+2.7*Math.pow(x-1,3)+1.7*Math.pow(x-1,2)};const lerp=(a,b,u)=>a+(b-a)*u;
let D,IM={},T0=2.0,END=4.5,STEP=2.5;
window.DUR=()=>T0+D.players.length*STEP+END;
window.setup=async d=>{D=d;STEP=d.step;await document.fonts.load("900 40px Mont");await document.fonts.load("800 40px Mont");
 for(const p of D.players)if(p.cut)await new Promise(r=>{const i=new Image();i.onload=()=>{IM[p.name]=i;r()};i.onerror=r;i.src="file://"+p.cut})};
function t(s,x,y,size,col,o={}){g.save();g.font=`${o.w||800} ${size}px Mont`;g.letterSpacing=(o.ls||0)+"px";g.fillStyle=col;g.textAlign=o.a||"left";g.textBaseline="middle";g.globalAlpha=o.al??1;if(o.maxW){const w=g.measureText(s).width;if(w>o.maxW)g.font=`${o.w||800} ${size*o.maxW/w}px Mont`}g.fillText(s,x,y);g.restore()}
function rr(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
const rc=r=>r>=9?"#ffe28a":r>=8.5?"#8dffb0":"#ffffff";
const resCol=m=>m.startsWith("WON")?"#1f8f4d":m.startsWith("DREW")?"#7a7f87":"#b3402f";
// a person: photo cut-out if there is one, else a silhouette. feet at baseY, total height h, centred on x
function person(p,x,baseY,h,al=1,col="rgba(255,255,255,.2)"){g.save();g.globalAlpha=al;const im=IM[p.name];
 if(im){const s=h*(p.zoom||1)/im.height,w=im.width*s;g.shadowColor="rgba(0,0,0,.45)";g.shadowBlur=24;g.drawImage(im,x-w/2+(p.dx||0),baseY-im.height*s,w,im.height*s)}
 else{g.fillStyle=col;g.beginPath();g.arc(x,baseY-h*.80,h*.105,0,7);g.fill();g.beginPath();g.roundRect(x-h*.20,baseY-h*.66,h*.40,h*.66,[h*.14,h*.14,0,0]);g.fill()}g.restore()}
// a round picture (head and shoulders)
function disc(p,x,y,R,al=1,ring="#fff",bgc="#1d2a24"){g.save();g.globalAlpha=al;g.beginPath();g.arc(x,y,R,0,7);g.fillStyle=bgc;g.fill();g.clip();
 const im=IM[p.name];if(im){const s=R*2.7/im.width*(p.zoom||1);g.drawImage(im,x-im.width*s/2+(p.dx||0)*.2,y-R*.95,im.width*s,im.height*s)}
 else{g.fillStyle="rgba(255,255,255,.3)";g.beginPath();g.arc(x,y-R*.22,R*.34,0,7);g.fill();g.beginPath();g.roundRect(x-R*.62,y+R*.2,R*1.24,R,[R*.5,R*.5,0,0]);g.fill()}
 g.restore();g.save();g.globalAlpha=al;g.strokeStyle=ring;g.lineWidth=5;g.beginPath();g.arc(x,y,R,0,7);g.stroke();g.restore()}
const phase=tt=>{const n=D.players.length;const k=tt<T0?-1:Math.min(n-1,Math.floor((tt-T0)/STEP));return{n,k,tl:tt-T0-k*STEP,done:tt>=T0+n*STEP,te:tt-T0-n*STEP}};
'''
S={}
S["a-fotmob"]='''
// STYLE A: the FotMob screenshot look. Light card, green board, round pictures with rating bubbles.
const BX0=40,BX1=1040,BY0=250,BY1=1250,bx=p=>BX0+p.slot[0]*(BX1-BX0),by=p=>BY0+80+p.slot[1]*(BY1-BY0-150);
function board(){g.fillStyle="#fff";rr(30,215,1020,1055,44);g.fill();
 const gr=g.createLinearGradient(0,BY0,0,BY1);gr.addColorStop(0,"#34a860");gr.addColorStop(1,"#2a8f50");g.fillStyle=gr;rr(BX0,BY0,BX1-BX0,BY1-BY0,34);g.fill();
 g.save();rr(BX0,BY0,BX1-BX0,BY1-BY0,34);g.clip();g.strokeStyle="rgba(255,255,255,.18)";g.lineWidth=4;g.beginPath();g.moveTo(BX0,(BY0+BY1)/2);g.lineTo(BX1,(BY0+BY1)/2);g.stroke();g.beginPath();g.arc((BX0+BX1)/2,(BY0+BY1)/2,95,0,7);g.stroke();g.strokeRect((BX0+BX1)/2-190,BY1-130,380,130);g.strokeRect((BX0+BX1)/2-190,BY0,380,130);g.restore()}
window.draw=tt=>{const ph=phase(tt);
 const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#dcebe2");gr.addColorStop(1,"#f3f7f4");g.fillStyle=gr;g.fillRect(0,0,W,H);
 const e=ez(tt/0.6);g.save();g.globalAlpha=e;g.fillStyle="#1f9d55";g.beginPath();g.arc(100,115,38,0,7);g.fill();t("⚽",100,117,40,"#fff",{a:"center"});g.restore();
 t("Premier League",165,92,32,"#5f6b64",{w:800,al:e});t("Team of the Week",165,142,54,"#0e1a14",{w:900,al:e});t(D.round.replace("ROUND","Round"),1030,142,40,"#7a867f",{a:"right",al:e});
 board();
 D.players.forEach((p,i)=>{const tl=tt<T0?-1:tt-T0-i*STEP,x=bx(p),y=by(p);
  if(tl<0){g.save();g.strokeStyle="rgba(255,255,255,.35)";g.setLineDash([10,10]);g.lineWidth=4;g.beginPath();g.arc(x,y,52,0,7);g.stroke();g.restore();return}
  const s=pop(tl/0.4),a=cl(tl/0.15);g.save();g.translate(x,y);g.scale(s,s);g.translate(-x,-y);disc(p,x,y,52,a,"#fff","#e8efe9");
  g.globalAlpha=a;g.fillStyle=p.potw?"#2f7bf0":"#6bd68f";rr(x+14,y-82,p.potw?96:78,40,20);g.fill();t((p.potw?"★ ":"")+p.rating.toFixed(1),x+14+(p.potw?48:39),y-61,26,"#fff",{a:"center",w:900,al:a});
  t(p.name,x,y+80,25,"#fff",{a:"center",w:800,maxW:170,al:a});g.restore()});
 // the strip under the board
 const Y0=1300;g.fillStyle="#fff";rr(30,Y0,1020,560,44);g.fill();
 if(ph.k>=0&&!ph.done){const p=D.players[ph.k],tl=ph.tl,al=ez(tl/0.3),s=pop(tl/0.45);
  g.save();g.translate(200,Y0+280);g.scale(s,s);g.translate(-200,-(Y0+280));disc(p,200,Y0+280,130,al,"#1f9d55","#e8efe9");g.restore();
  t(`${ph.k+1} of ${ph.n}  ·  ${p.pos}`,380,Y0+60,26,"#7a867f",{ls:3,al});t(p.name,380,Y0+125,72,"#0e1a14",{w:900,maxW:640,al});t(p.club,380,Y0+190,36,"#5f6b64",{al});
  g.save();g.globalAlpha=al;g.fillStyle=resCol(p.match);rr(380,Y0+235,540,58,16);g.fill();g.restore();t(p.match,650,Y0+264,28,"#fff",{a:"center",w:900,maxW:510,al});
  p.chips.forEach((cc,i)=>{const ca=ez((tl-0.35-i*0.15)/0.3);if(ca<=0)return;const w=Math.min(300,cc.length*17+50);g.save();g.globalAlpha=ca;g.fillStyle="#e8f6ee";g.strokeStyle="#1f9d55";g.lineWidth=3;rr(380+i*(w+14),Y0+320,w,52,14);g.fill();g.stroke();g.restore();t(cc,380+i*(w+14)+w/2,Y0+346,24,"#14703b",{a:"center",w:900,al:ca})});
  g.save();g.globalAlpha=al;g.fillStyle=p.rating>=9?"#ffd45a":"#6bd68f";rr(380,Y0+410,230,110,30);g.fill();g.restore();t((p.rating*ez(tl/0.9)).toFixed(1),495,Y0+466,78,"#0e1a14",{a:"center",w:900,al});t("FotMob rating",640,Y0+466,28,"#7a867f",{al});
  if(p.potw)t("★ Player of the Week",1010,Y0+60,28,"#2f7bf0",{a:"right",w:900,al:ez((tl-0.6)/0.4)})}
 if(ph.done){const ee=ez(ph.te/0.5);t("Who's missing?",W/2,Y0+250,92,"#0e1a14",{a:"center",w:900,al:ee});t("Your Premier League team of the week",W/2,Y0+350,38,"#5f6b64",{a:"center",al:ee});t(D.source,W/2,Y0+520,22,"#97a39c",{a:"center",al:ee})}}
'''
S["b-ballondor"]='''
// STYLE B: the Ballon d'Or look. A ranking list fills in on the left, the big player pops up on the right.
const GOLD="#e8c76a",GOLD2="#b8892f";
const PX0=40,PX1=1040,PY0=300,PY1=1560;
function gl(){const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,"#0a0a0a");gr.addColorStop(1,"#14100a");g.fillStyle=gr;g.fillRect(0,0,W,H);const rg=g.createRadialGradient(760,950,50,760,950,700);rg.addColorStop(0,"rgba(232,199,106,.18)");rg.addColorStop(1,"rgba(232,199,106,0)");g.fillStyle=rg;g.fillRect(0,0,W,H)}
window.draw=tt=>{const ph=phase(tt);gl();const e=ez(tt/0.6);
 t(D.title,W/2,95,30,GOLD,{a:"center",ls:10,al:e});t(D.sub,W/2,165,70,"#fff",{a:"center",w:900,al:e});t(D.round,W/2,235,34,GOLD,{a:"center",ls:8,al:e});
 if(!ph.done){
  // left list: 11 rows, filled one by one
  D.players.forEach((p,i)=>{const y=330+i*112,tl=tt<T0?-1:tt-T0-i*STEP,cur=i===ph.k;
   g.save();g.fillStyle=cur?"rgba(232,199,106,.22)":"rgba(255,255,255,.05)";rr(30,y,400,98,18);g.fill();if(cur){g.strokeStyle=GOLD;g.lineWidth=3;g.stroke()}g.restore();
   t(p.pos,66,y+49,26,tl>=0?GOLD:"rgba(255,255,255,.25)",{a:"left",w:900,ls:2});
   if(tl>=0){const a=ez(tl/0.3);t(p.name.toUpperCase(),138,y+34,28,"#fff",{w:900,maxW:210,al:a});t(p.club,138,y+68,22,"rgba(255,255,255,.55)",{maxW:210,al:a});t(p.rating.toFixed(1),412,y+49,38,rc(p.rating),{a:"right",w:900,al:a})}
   else t("—",138,y+49,34,"rgba(255,255,255,.18)",{})});
  if(ph.k>=0){const p=D.players[ph.k],tl=ph.tl,al=ez(tl/0.3),s=pop(tl/0.5);
   g.save();g.translate(745,1560);g.scale(s,s);g.translate(-745,-1560);person(p,745,1560,880,al,"rgba(232,199,106,.22)");g.restore();
   if(!IM[p.name])t("PHOTO NEEDED",745,1230,28,"rgba(255,255,255,.4)",{a:"center",ls:4,al});
   g.save();g.globalAlpha=al*.92;const gr=g.createLinearGradient(0,1380,0,1880);gr.addColorStop(0,"rgba(8,6,2,0)");gr.addColorStop(.3,"rgba(8,6,2,.92)");gr.addColorStop(1,"#080602");g.fillStyle=gr;g.fillRect(450,1380,630,540);g.restore();
   t(p.name.toUpperCase(),760,1500,64,GOLD,{a:"center",w:900,maxW:580,al});t(p.club.toUpperCase()+"  ·  "+p.pos,760,1556,28,"#fff",{a:"center",ls:3,al});
   g.save();g.globalAlpha=al;g.fillStyle=resCol(p.match);rr(480,1590,560,50,14);g.fill();g.restore();t(p.match,760,1615,24,"#fff",{a:"center",w:900,maxW:530,al});
   p.chips.forEach((cc,i)=>{const ca=ez((tl-0.35-i*0.15)/0.3);if(ca<=0)return;t("▸ "+cc,760,1675+i*40,26,GOLD,{a:"center",w:900,al:ca})});
   t((p.rating*ez(tl/0.9)).toFixed(1),1010,340+ (0),150,rc(p.rating),{a:"right",w:900,al:al});
   if(p.potw&&tl>0.6)t("★ PLAYER OF THE WEEK",745,1800,30,"#ffe28a",{a:"center",w:900,ls:3,al:ez((tl-0.6)/0.4)})}
 }else{ // the team sheet appears whole at the end
  const ee=ez(ph.te/0.6);g.save();g.globalAlpha=ee;g.strokeStyle="rgba(232,199,106,.5)";g.lineWidth=4;rr(PX0,PY0,PX1-PX0,PY1-PY0,30);g.stroke();g.beginPath();g.moveTo(PX0,(PY0+PY1)/2);g.lineTo(PX1,(PY0+PY1)/2);g.stroke();g.beginPath();g.arc(W/2,(PY0+PY1)/2,100,0,7);g.stroke();g.restore();
  D.players.forEach((p,i)=>{const a=ez((ph.te-i*0.08)/0.4),x=PX0+p.slot[0]*(PX1-PX0),y=PY0+80+p.slot[1]*(PY1-PY0-170);if(a<=0)return;disc(p,x,y,50,a,GOLD);g.save();g.globalAlpha=a;g.fillStyle="rgba(0,0,0,.85)";rr(x-52,y+40,104,42,12);g.fill();g.restore();t(p.rating.toFixed(1),x,y+62,30,rc(p.rating),{a:"center",w:900,al:a});t(p.name.toUpperCase(),x,y+106,21,"#fff",{a:"center",w:900,maxW:150,al:a})});
  t("WHO'S MISSING?",W/2,1700,82,"#fff",{a:"center",w:900,al:ez((ph.te-1.2)/0.5)});t(D.source,W/2,1850,22,"rgba(255,255,255,.4)",{a:"center",al:ee})}}
'''
S["c-tv"]='''
// STYLE C: TV broadcast. The pitch is seen in perspective, the players stand on it, a lower third gives their game.
const FAR=470,NEAR=1260;
const proj=(u,v)=>{const y=lerp(FAR,NEAR,v),half=lerp(330,500,v);return{x:W/2+(u-.5)*2*half,y,s:lerp(.62,1.0,v)}};
function tvpitch(){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#050912");gr.addColorStop(1,"#02040a");g.fillStyle=gr;g.fillRect(0,0,W,H);
 for(let i=0;i<10;i++){const v0=i/10,v1=(i+1)/10,a=proj(0,v0),b=proj(1,v0),c2=proj(1,v1),d=proj(0,v1);g.fillStyle=i%2?"#14683a":"#117a41";g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(c2.x,c2.y);g.lineTo(d.x,d.y);g.fill()}
 g.strokeStyle="rgba(255,255,255,.55)";g.lineWidth=4;const poly=(pts)=>{g.beginPath();pts.forEach(([u,v],i)=>{const q=proj(u,v);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.stroke()};
 poly([[0,0],[1,0],[1,1],[0,1],[0,0]]);poly([[0,.5],[1,.5]]);poly([[.28,0],[.28,.16],[.72,.16],[.72,0]]);poly([[.28,1],[.28,.84],[.72,.84],[.72,1]]);
 g.beginPath();for(let a=0;a<=64;a++){const q=proj(.5+.13*Math.cos(a/64*6.283),.5+.085*Math.sin(a/64*6.283));a?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)}g.stroke()}
window.draw=tt=>{const ph=phase(tt);tvpitch();const e=ez(tt/0.6);
 g.save();g.globalAlpha=e;g.fillStyle="#0b3d91";rr(30,40,1020,150,22);g.fill();g.fillStyle="#ffd24a";g.fillRect(30,40,16,150);g.restore();
 t(D.title,80,85,28,"#cfe0ff",{ls:6,al:e});t(D.sub,80,140,60,"#fff",{w:900,al:e});t(D.round,1010,140,36,"#ffd24a",{a:"right",w:900,al:e});
 // players, far ones first so near ones stand in front
 const idx=[...D.players.keys()].sort((a,b)=>D.players[a].slot[1]-D.players[b].slot[1]);
 idx.forEach(i=>{const p=D.players[i],tl=tt<T0?-1:tt-T0-i*STEP,q=proj(p.slot[0],lerp(.04,.93,p.slot[1]));
  if(tl<0){g.save();g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(q.x,q.y,50*q.s,16*q.s,0,0,7);g.fill();g.restore();return}
  const a=cl(tl/0.15),rise=pop(tl/0.5),h=215*q.s;g.save();g.globalAlpha=a;g.fillStyle="rgba(0,0,0,.35)";g.beginPath();g.ellipse(q.x,q.y,46*q.s,14*q.s,0,0,7);g.fill();g.restore();
  g.save();g.translate(q.x,q.y);g.scale(rise,rise);g.translate(-q.x,-q.y);person(p,q.x,q.y,h,a,"rgba(255,255,255,.55)");g.restore();
  g.save();g.globalAlpha=a;g.fillStyle="rgba(5,12,28,.88)";const pw=150*q.s+24;rr(q.x-pw/2,q.y+8,pw,58*q.s+12,10);g.fill();g.fillStyle=p.potw?"#ffd24a":"#2f7bf0";g.fillRect(q.x-pw/2,q.y+8,7,58*q.s+12);g.restore();
  t(p.name.toUpperCase(),q.x+4,q.y+8+(58*q.s+12)*.34,21*q.s+3,"#fff",{a:"center",w:900,maxW:pw-30,al:a});t(p.rating.toFixed(1),q.x+4,q.y+8+(58*q.s+12)*.72,26*q.s+4,rc(p.rating),{a:"center",w:900,al:a})});
 // lower third
 if(ph.k>=0&&!ph.done){const p=D.players[ph.k],tl=ph.tl,al=ez(tl/0.3),sl=ez(tl/0.4);const Y=1430-(1-sl)*-60;
  g.save();g.globalAlpha=al;g.fillStyle="#0b3d91";rr(30,Y,1020,420,26);g.fill();g.fillStyle="#fff";rr(30,Y,1020,86,26);g.fill();g.restore();
  t(p.name.toUpperCase(),60,Y+44,50,"#0b2a6b",{w:900,maxW:620,al});t(p.club.toUpperCase()+" · "+p.pos,1020,Y+44,28,"#0b2a6b",{a:"right",w:800,al});
  g.save();g.globalAlpha=al;g.fillStyle=resCol(p.match);rr(60,Y+112,620,56,12);g.fill();g.restore();t(p.match,370,Y+140,28,"#fff",{a:"center",w:900,maxW:590,al});
  p.chips.forEach((cc,i)=>{const ca=ez((tl-0.35-i*0.15)/0.3);if(ca<=0)return;t("● "+cc,60,Y+212+i*52,30,"#ffd24a",{w:900,al:ca})});
  g.save();g.globalAlpha=al;g.fillStyle="#fff";rr(730,Y+104,290,290,24);g.fill();g.restore();t("RATING",875,Y+150,26,"#4a5a7a",{a:"center",ls:5,al});t((p.rating*ez(tl/0.9)).toFixed(1),875,Y+270,120,p.rating>=9?"#c98f00":"#0b2a6b",{a:"center",w:900,al});
  if(p.potw)t("★ PLAYER OF THE WEEK",60,Y+380,26,"#ffd24a",{w:900,ls:2,al:ez((tl-0.6)/0.4)})}
 if(ph.done){const ee=ez(ph.te/0.5);g.save();g.globalAlpha=ee;g.fillStyle="#0b3d91";rr(30,1430,1020,420,26);g.fill();g.restore();t("WHO'S MISSING?",W/2,1600,86,"#fff",{a:"center",w:900,al:ee});t(D.source,W/2,1800,22,"#9fb6e8",{a:"center",al:ee})}}
'''
S["d-cards"]='''
// STYLE D: Ultimate-team style cards. Each player's gold card shows big in the middle, then flies to its place in the formation.
const PX0=40,PX1=1040,PY0=260,PY1=1560,cw=150,chh=202;
const sx=p=>PX0+p.slot[0]*(PX1-PX0),sy=p=>PY0+120+p.slot[1]*(PY1-PY0-260);
function pitchBg(){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#0a2b17");gr.addColorStop(1,"#041a0d");g.fillStyle=gr;g.fillRect(0,0,W,H);
 for(let i=0;i<14;i++){g.fillStyle=i%2?"rgba(255,255,255,.035)":"rgba(0,0,0,.06)";g.fillRect(0,i*138,W,138)}
 g.strokeStyle="rgba(255,255,255,.22)";g.lineWidth=4;g.strokeRect(PX0,PY0,PX1-PX0,PY1-PY0);g.beginPath();g.moveTo(PX0,(PY0+PY1)/2);g.lineTo(PX1,(PY0+PY1)/2);g.stroke();g.beginPath();g.arc(W/2,(PY0+PY1)/2,110,0,7);g.stroke();g.strokeRect(W/2-200,PY1-150,400,150);g.strokeRect(W/2-200,PY0,400,150)}
function card(p,cx,cy,w,hh,al=1,big=false){g.save();g.globalAlpha=al;g.translate(cx,cy);const k=w/186;g.scale(k,k);const X=-93,Y=-125;
 const gr=g.createLinearGradient(X,Y,X+186,Y+250);gr.addColorStop(0,p.potw?"#fff1b8":"#f5dc8c");gr.addColorStop(.5,"#d9ac4a");gr.addColorStop(1,"#a8761f");g.fillStyle=gr;g.shadowColor="rgba(0,0,0,.6)";g.shadowBlur=26;
 g.beginPath();g.moveTo(X+20,Y);g.lineTo(X+166,Y);g.quadraticCurveTo(X+186,Y+4,X+186,Y+30);g.lineTo(X+186,Y+205);g.quadraticCurveTo(X+186,Y+226,X+160,Y+236);g.lineTo(X+93,Y+250);g.lineTo(X+26,Y+236);g.quadraticCurveTo(X,Y+226,X,Y+205);g.lineTo(X,Y+30);g.quadraticCurveTo(X,Y+4,X+20,Y);g.fill();g.shadowBlur=0;
 g.strokeStyle="rgba(255,255,255,.45)";g.lineWidth=2.5;g.stroke();
 t(p.rating.toFixed(1),X+22,Y+46,46,"#3b2a08",{w:900});t(p.pos,X+22,Y+82,22,"#3b2a08",{w:900,ls:1});
 g.save();g.beginPath();g.rect(X+60,Y+10,120,150);g.clip();person(p,X+120,Y+170,150,1,"rgba(59,42,8,.55)");g.restore();
 g.fillStyle="rgba(59,42,8,.35)";g.fillRect(X+20,Y+166,146,2);
 t(p.name.toUpperCase(),0,Y+188,22,"#3b2a08",{a:"center",w:900,maxW:150});t(p.club.toUpperCase(),0,Y+214,13,"#5a4310",{a:"center",w:800,ls:1,maxW:140});g.restore()}
window.draw=tt=>{const ph=phase(tt);pitchBg();const e=ez(tt/0.6);
 t(D.title,W/2,100,30,"#e8c76a",{a:"center",ls:10,al:e});t(D.sub,W/2,170,70,"#fff",{a:"center",w:900,al:e});t(D.round,W/2,232,32,"#e8c76a",{a:"center",ls:8,al:e});
 D.players.forEach((p,i)=>{const tl=tt<T0?-1:tt-T0-i*STEP,x=sx(p),y=sy(p);
  if(tl<0){g.save();g.strokeStyle="rgba(255,255,255,.2)";g.setLineDash([10,10]);g.lineWidth=3;rr(x-cw/2+20,y-chh/2+30,cw-40,chh-60,18);g.stroke();g.restore();t(p.pos,x,y,26,"rgba(255,255,255,.28)",{a:"center",w:900});return}
  const BIG=1.55,fly=ez((tl-1.5)/0.6);
  if(tl<1.5+0.6){ // big card in the middle, then flies to its place
   const cx=lerp(W/2,x,fly),cy=lerp(940,y,fly),sc=lerp(3.4,1,fly),a=cl(tl/0.25),pp=tl<0.45?pop(tl/0.45)/1:1;
   if(tl<1.6)card(p,cx,cy,cw*sc*(tl<0.45?pop(tl/0.45):1),0,a,true);else card(p,cx,cy,cw*sc,0,1)}
  else card(p,x,y,cw,chh,1)});
 // the story under the big card, while it shows
 if(ph.k>=0&&!ph.done&&ph.tl<1.6){const p=D.players[ph.k],tl=ph.tl,al=ez((tl-0.3)/0.3)*(1-ez((tl-1.35)/0.25));
  g.save();g.globalAlpha=al;g.fillStyle=resCol(p.match);rr(180,1330,720,64,18);g.fill();g.restore();t(p.match,540,1362,30,"#fff",{a:"center",w:900,maxW:690,al});
  p.chips.forEach((cc,i)=>{t("● "+cc,540,1430+i*48,32,"#ffe28a",{a:"center",w:900,al:al*ez((tl-0.5-i*0.15)/0.3)})});
  if(p.potw)t("★ PLAYER OF THE WEEK",540,1260,36,"#ffe28a",{a:"center",w:900,ls:3,al})}
 if(ph.done||ph.k<0){}
 if(ph.done){const ee=ez(ph.te/0.5);t("WHO'S MISSING?",W/2,1700,86,"#fff",{a:"center",w:900,al:ee});t(D.source,W/2,1850,22,"rgba(255,255,255,.45)",{a:"center",al:ee})}}
'''

S["b2-ballondor"]='''
// STYLE B2 (Mikey, 1 Dec 2026): the Ballon d'Or look, the list builds UP from the goalkeeper at the bottom to the striker at the top.
// A fake goalkeeper (D.fake) shows first, then glitches into the real one, like Madueke into Yamal.
const GOLD="#e8c76a";const BI={},FI={};
const _setup=window.setup;window.setup=async d=>{await _setup(d);const ld=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src="file://"+src});if(d.fake&&d.fake.cut)IM[d.fake.name]=await ld(d.fake.cut);for(const p of [...d.players,...(d.fake?[d.fake]:[])]){if(p.badge)BI[p.name]=await ld(p.badge);if(p.flag)FI[p.name]=await ld(p.flag)}};
const fit=(im,x,y,bw,bh)=>{if(!im)return;const s=Math.min(bw/im.width,bh/im.height),w=im.width*s,h=im.height*s;g.drawImage(im,x-w/2,y-h/2,w,h)};
const PX0=40,PX1=1040,PY0=300,PY1=1560,ROW=112,LY=330;
const FK=()=>D.fake?D.fakeTime:0,GL=()=>D.fake?D.glitchTime:0,G0=()=>T0+FK()+GL(); // when the real goalkeeper's own step starts
window.DUR=()=>G0()+D.players.length*STEP+END;
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const scr=(word,gp,frame)=>{const ch="ABCDEFGHIJKLMNOPQRSTUVWXYZ#%@&";return word.split("").map((c2,i)=>c2===" "?" ":(hash(i*3.3+frame*1.9)<gp?ch[Math.floor(hash(i+frame*7.7)*ch.length)]:c2)).join("")};
function gl(){const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,"#0a0a0a");gr.addColorStop(1,"#14100a");g.fillStyle=gr;g.fillRect(0,0,W,H);const rg=g.createRadialGradient(760,950,50,760,950,700);rg.addColorStop(0,"rgba(232,199,106,.18)");rg.addColorStop(1,"rgba(232,199,106,0)");g.fillStyle=rg;g.fillRect(0,0,W,H)}
// draw one person into a canvas of their own (so the glitch can slice it)
const mk=()=>{const k=document.createElement("canvas");k.width=W;k.height=H;return k};const CA=mk(),CB=mk();
function personTo(cv,p){const x=cv.getContext("2d");x.clearRect(0,0,W,H);const im=IM[p.name],h=880,bx=790,by=1560;
 if(im){const s=h*(p.zoom||1)/im.height,w=im.width*s;x.shadowColor="rgba(0,0,0,.45)";x.shadowBlur=24;x.drawImage(im,bx-w/2+(p.dx||0),by-im.height*s,w,im.height*s)}
 else{x.fillStyle="rgba(232,199,106,.22)";x.beginPath();x.arc(bx,by-h*.80,h*.105,0,7);x.fill();x.beginPath();x.roundRect(bx-h*.20,by-h*.66,h*.40,h*.66,[h*.14,h*.14,0,0]);x.fill()}}
function glitchPerson(a,b,gp,tt){personTo(CA,a);personTo(CB,b);const frame=Math.floor(tt*24),N=20,bh=H/N,amp=Math.sin(gp*Math.PI);
 for(let i=0;i<N;i++){const useB=hash(i*7.31+frame*1.71)<gp*1.25-.05,dx=(hash(i*3.7+frame*5.3)-.5)*150*amp;g.save();g.beginPath();g.rect(0,i*bh,W,bh+1);g.clip();g.drawImage(useB?CB:CA,dx,0);g.restore()}
 g.save();g.globalCompositeOperation="screen";g.globalAlpha=.6*amp;const src=gp>.5?CB:CA;g.filter="hue-rotate(170deg) saturate(2.4)";g.drawImage(src,16,0);g.filter="hue-rotate(-70deg) saturate(2.6)";g.drawImage(src,-16,0);g.restore();
 g.save();g.fillStyle="rgba(0,0,0,.16)";for(let y=0;y<H;y+=6)g.fillRect(490,y,W-490,2);g.restore();
 g.save();for(let i=0;i<7;i++){const r=hash(i*9.1+frame*2.3);if(r<.55*amp+.1){g.fillStyle=`rgba(255,255,255,${.12+.25*hash(i+frame)})`;g.fillRect(490+hash(i*4.4+frame)*300,hash(i*1.9+frame*3.1)*H,140+280*hash(i+3+frame),3+12*hash(i*5.5+frame))}}g.restore();
 if(gp<.1||(gp>.45&&gp<.55)){g.fillStyle="rgba(255,255,255,.22)";g.fillRect(490,0,W-490,H)}}
function listRow(i,p,rating,tlive,cur,al=1,nameOverride=null,pbadge=null,pflag=null){const y=LY+(D.players.length-1-i)*ROW; // goalkeeper is the bottom row
 g.save();g.fillStyle=cur?"rgba(232,199,106,.22)":"rgba(255,255,255,.05)";rr(24,y,450,98,18);g.fill();if(cur){g.strokeStyle=GOLD;g.lineWidth=3;g.stroke()}g.restore();
 t(p.pos,52,y+49,24,tlive?GOLD:"rgba(255,255,255,.25)",{a:"center",w:900,ls:1});
 if(tlive){g.save();g.globalAlpha=al;fit(pbadge??BI[p.name],118,y+49,52,56);const fl=pflag??FI[p.name];if(fl){const s=Math.min(46/fl.width,32/fl.height),w=fl.width*s,h=fl.height*s;g.save();rr(168-w/2,y+49-h/2,w,h,5);g.clip();g.drawImage(fl,168-w/2,y+49-h/2,w,h);g.restore();g.strokeStyle="rgba(255,255,255,.35)";g.lineWidth=1.5;rr(168-w/2,y+49-h/2,w,h,5);g.stroke()}g.restore();
  t((nameOverride??p.name).toUpperCase(),208,y+49,25,"#fff",{w:900,maxW:176,al});if(rating!=null)t(rating.toFixed(1),462,y+49,36,rc(rating),{a:"right",w:900,al})}
 else t("—",208,y+49,34,"rgba(255,255,255,.18)",{})}
function story(p,tl,al,ratingVal,showPotw){
 g.save();g.globalAlpha=al*.92;const gr=g.createLinearGradient(0,1380,0,1880);gr.addColorStop(0,"rgba(8,6,2,0)");gr.addColorStop(.3,"rgba(8,6,2,.92)");gr.addColorStop(1,"#080602");g.fillStyle=gr;g.fillRect(490,1380,590,540);g.restore();
 t(p.name.toUpperCase(),790,1500,60,GOLD,{a:"center",w:900,maxW:540,al});t(p.club.toUpperCase()+"  ·  "+p.pos,790,1556,28,"#fff",{a:"center",ls:3,al});
 g.save();g.globalAlpha=al;g.fillStyle=resCol(p.match);rr(510,1590,560,50,14);g.fill();g.restore();t(p.match,790,1615,24,"#fff",{a:"center",w:900,maxW:530,al});
 (p.chips||[]).forEach((cc,i)=>{const ca=ez((tl-.35-i*.15)/.3);if(ca<=0)return;t("▸ "+cc,790,1675+i*40,26,GOLD,{a:"center",w:900,al:ca})});
 t(ratingVal.toFixed(1),1010,340,150,rc(ratingVal),{a:"right",w:900,al});
 if(showPotw&&tl>.6)t("★ PLAYER OF THE WEEK",790,1800,30,"#ffe28a",{a:"center",w:900,ls:3,al:ez((tl-.6)/.4)})}
window.draw=tt=>{gl();const e=ez(tt/.6),n=D.players.length;
 t(D.title,W/2,95,30,GOLD,{a:"center",ls:10,al:e});t(D.sub,W/2,165,70,"#fff",{a:"center",w:900,al:e});t(D.round,W/2,235,34,GOLD,{a:"center",ls:8,al:e});
 const g0=G0(),done=tt>=g0+n*STEP,k=tt<g0?-1:Math.min(n-1,Math.floor((tt-g0)/STEP)),frame=Math.floor(tt*24);
 const inFake=D.fake&&tt>=T0&&tt<T0+FK(),inGl=D.fake&&tt>=T0+FK()&&tt<g0;
 if(!done){
  D.players.forEach((p,i)=>{const tl=tt<g0?(i===0&&(inFake||inGl)?0:-1):tt-g0-i*STEP,cur=i===k||(i===0&&(inFake||inGl));
   if(i===0&&inFake)listRow(0,D.fake,D.fake.rating,true,true,ez((tt-T0)/.3));
   else if(i===0&&inGl){const gp=(tt-T0-FK())/GL(),first=gp<.5,sc=first?gp*2:(1-gp)*2;listRow(0,p,first?D.fake.rating:p.rating,true,true,1,scr(first?D.fake.name:p.name,sc,frame),(first?D.fake:p)&&BI[(first?D.fake:p).name],FI[(first?D.fake:p).name])}
   else listRow(i,p,p.rating,tl>=0,cur,tl>=0?ez(tl/.3):1)});
  if(inFake){const f=D.fake,tl=tt-T0,al=ez(tl/.3),s=pop(tl/.5);g.save();g.translate(790,1560);g.scale(s,s);g.translate(-790,-1560);g.globalAlpha=al;personTo(CA,f);g.drawImage(CA,0,0);g.restore();story(f,tl,al,f.rating*ez(tl/.9),false)}
  else if(inGl){const gp=(tt-T0-FK())/GL();glitchPerson(D.fake,D.players[0],gp,tt);story(gp<.5?D.fake:D.players[0],9,1,gp<.5?D.fake.rating:D.players[0].rating,false)}
  else if(k>=0){const p=D.players[k],tl=tt-g0-k*STEP,al=ez(tl/.3),s=pop(tl/.5);g.save();g.translate(790,1560);g.scale(s,s);g.translate(-790,-1560);g.globalAlpha=al;personTo(CA,p);g.drawImage(CA,0,0);g.restore();
   if(!IM[p.name])t("PHOTO NEEDED",790,1230,28,"rgba(255,255,255,.4)",{a:"center",ls:4,al});story(p,tl,al,p.rating*ez(tl/.9),p.potw)}
 }else{const te=tt-(g0+n*STEP),ee=ez(te/.6);g.save();g.globalAlpha=ee;g.strokeStyle="rgba(232,199,106,.5)";g.lineWidth=4;rr(PX0,PY0,PX1-PX0,PY1-PY0,30);g.stroke();g.beginPath();g.moveTo(PX0,(PY0+PY1)/2);g.lineTo(PX1,(PY0+PY1)/2);g.stroke();g.beginPath();g.arc(W/2,(PY0+PY1)/2,100,0,7);g.stroke();g.restore();
  D.players.forEach((p,i)=>{const a=ez((te-i*.08)/.4),x=PX0+p.slot[0]*(PX1-PX0),y=PY0+80+p.slot[1]*(PY1-PY0-170);if(a<=0)return;disc(p,x,y,50,a,GOLD);g.save();g.globalAlpha=a;g.fillStyle="rgba(0,0,0,.85)";rr(x-52,y+40,104,42,12);g.fill();g.restore();t(p.rating.toFixed(1),x,y+62,30,rc(p.rating),{a:"center",w:900,al:a});t(p.name.toUpperCase(),x,y+106,21,"#fff",{a:"center",w:900,maxW:150,al:a})});
  t("WHO'S MISSING?",W/2,1700,82,"#fff",{a:"center",w:900,al:ez((te-1.2)/.5)});t(D.source,W/2,1850,22,"rgba(255,255,255,.4)",{a:"center",al:ee})}}
'''

S["d2-cards"]='''
// STYLE D2 (Mikey, 1 Dec 2026): gold player cards. Each card shows big in the middle (with the player's game under it), then flies
// to its place in the formation. A fake goalkeeper card (D.fake) shows first and glitches into the real one.
g=c.getContext("2d");
const BI={},FI={};
const _setup=window.setup;window.setup=async d=>{await _setup(d);const ld=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src="file://"+src});if(d.fake&&d.fake.cut)IM[d.fake.name]=await ld(d.fake.cut);for(const p of [...d.players,...(d.fake?[d.fake]:[])]){if(p.badge)BI[p.name]=await ld(p.badge);if(p.flag)FI[p.name]=await ld(p.flag)}};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const FK=()=>D.fake?D.fakeTime:0,GL=()=>D.fake?D.glitchTime:0,G0=()=>T0+FK()+GL();
window.DUR=()=>G0()+D.players.length*STEP+END;
const PX0=40,PX1=1040,PY0=260,PY1=1560,cw=150;
const sx=p=>PX0+p.slot[0]*(PX1-PX0),sy=p=>PY0+120+p.slot[1]*(PY1-PY0-260);
const mk=()=>{const k=document.createElement("canvas");k.width=W;k.height=H;return k};const CA=mk(),CB=mk();
function pitchBg(){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#0a2b17");gr.addColorStop(1,"#041a0d");g.fillStyle=gr;g.fillRect(0,0,W,H);
 for(let i=0;i<14;i++){g.fillStyle=i%2?"rgba(255,255,255,.035)":"rgba(0,0,0,.06)";g.fillRect(0,i*138,W,138)}
 g.strokeStyle="rgba(255,255,255,.22)";g.lineWidth=4;g.strokeRect(PX0,PY0,PX1-PX0,PY1-PY0);g.beginPath();g.moveTo(PX0,(PY0+PY1)/2);g.lineTo(PX1,(PY0+PY1)/2);g.stroke();g.beginPath();g.arc(W/2,(PY0+PY1)/2,110,0,7);g.stroke();g.strokeRect(W/2-200,PY1-150,400,150);g.strokeRect(W/2-200,PY0,400,150)}
// one card, drawn on any canvas context (ctx), centred on (cx,cy), width w
function drawCard(ctx,p,cx,cy,w,al=1){const keep=g;g=ctx;g.save();g.globalAlpha=al;g.translate(cx,cy);const k=w/186;g.scale(k,k);const X=-93,Y=-125;
 const gr=g.createLinearGradient(X,Y,X+186,Y+250);gr.addColorStop(0,p.potw?"#fff1b8":"#f5dc8c");gr.addColorStop(.5,"#d9ac4a");gr.addColorStop(1,"#a8761f");g.fillStyle=gr;g.shadowColor="rgba(0,0,0,.6)";g.shadowBlur=26;
 g.beginPath();g.moveTo(X+20,Y);g.lineTo(X+166,Y);g.quadraticCurveTo(X+186,Y+4,X+186,Y+30);g.lineTo(X+186,Y+205);g.quadraticCurveTo(X+186,Y+226,X+160,Y+236);g.lineTo(X+93,Y+250);g.lineTo(X+26,Y+236);g.quadraticCurveTo(X,Y+226,X,Y+205);g.lineTo(X,Y+30);g.quadraticCurveTo(X,Y+4,X+20,Y);g.fill();g.shadowBlur=0;
 g.strokeStyle="rgba(255,255,255,.5)";g.lineWidth=2.5;g.stroke();
 t(p.rating.toFixed(1),X+22,Y+44,34,"#3b2a08",{w:900});t(p.pos,X+22,Y+76,20,"#3b2a08",{w:900,ls:1});
 const b=BI[p.name];if(b){const s=Math.min(36/b.width,36/b.height);g.drawImage(b,X+24-0,Y+92,b.width*s,b.height*s)}
 const f=FI[p.name];if(f){const s=Math.min(36/f.width,24/f.height),w2=f.width*s,h2=f.height*s;g.drawImage(f,X+24,Y+134,w2,h2);g.strokeStyle="rgba(59,42,8,.5)";g.lineWidth=1;g.strokeRect(X+24,Y+134,w2,h2)}
 // the photo: the top of the figure fills the right side of the card
 g.save();g.beginPath();g.rect(X+82,Y+8,98,156);g.clip();const im=IM[p.name];
 if(im){const s=Math.min(104/im.width,156/(im.height*.5))*(p.zoom||1),w2=im.width*s;g.drawImage(im,X+131-w2/2+(p.dx||0)*.15,Y+14,w2,im.height*s)}
 else{g.fillStyle="rgba(59,42,8,.4)";g.beginPath();g.arc(X+131,Y+60,20,0,7);g.fill();g.beginPath();g.roundRect(X+100,Y+86,62,80,[28,28,0,0]);g.fill()}
 g.restore();
 g.fillStyle="rgba(59,42,8,.35)";g.fillRect(X+20,Y+170,146,2);
 t(p.name.toUpperCase(),0,Y+196,22,"#3b2a08",{a:"center",w:900,maxW:150});t(p.club.toUpperCase(),0,Y+222,13,"#5a4310",{a:"center",w:800,ls:1,maxW:140});
 g.restore();g=keep}
function glitchCards(a,b,gp,tt,cx,cy,w){drawCardClear(CA,a,cx,cy,w);drawCardClear(CB,b,cx,cy,w);const frame=Math.floor(tt*24),N=20,bh=H/N,amp=Math.sin(gp*Math.PI);
 for(let i=0;i<N;i++){const useB=hash(i*7.31+frame*1.71)<gp*1.25-.05,dx=(hash(i*3.7+frame*5.3)-.5)*150*amp;g.save();g.beginPath();g.rect(0,i*bh,W,bh+1);g.clip();g.drawImage(useB?CB:CA,dx,0);g.restore()}
 g.save();g.globalCompositeOperation="screen";g.globalAlpha=.6*amp;const src=gp>.5?CB:CA;g.filter="hue-rotate(170deg) saturate(2.4)";g.drawImage(src,16,0);g.filter="hue-rotate(-70deg) saturate(2.6)";g.drawImage(src,-16,0);g.restore();
 g.save();g.fillStyle="rgba(0,0,0,.16)";for(let y=0;y<H;y+=6)g.fillRect(0,y,W,2);g.restore();
 g.save();for(let i=0;i<7;i++){const r=hash(i*9.1+frame*2.3);if(r<.55*amp+.1){g.fillStyle=`rgba(255,255,255,${.12+.25*hash(i+frame)})`;g.fillRect(hash(i*4.4+frame)*500,hash(i*1.9+frame*3.1)*H,140+280*hash(i+3+frame),3+12*hash(i*5.5+frame))}}g.restore();
 if(gp<.1||(gp>.45&&gp<.55)){g.fillStyle="rgba(255,255,255,.22)";g.fillRect(0,0,W,H)}}
function drawCardClear(cv,p,cx,cy,w){const x=cv.getContext("2d");x.clearRect(0,0,W,H);drawCard(x,p,cx,cy,w)}
const scr=(word,gp,frame)=>{const ch="ABCDEFGHIJKLMNOPQRSTUVWXYZ#%@&";return word.split("").map((c2,i)=>c2===" "?" ":(hash(i*3.3+frame*1.9)<gp?ch[Math.floor(hash(i+frame*7.7)*ch.length)]:c2)).join("")};
function story(p,tl,al){g.save();g.globalAlpha=al*.88;g.fillStyle="#04180c";rr(140,1312,800,60+64+((p.chips||[]).length*48)+14,26);g.fill();g.restore();g.save();g.globalAlpha=al;g.fillStyle=resCol(p.match);rr(180,1330,720,64,18);g.fill();g.restore();t(p.match,540,1362,30,"#fff",{a:"center",w:900,maxW:690,al});
 (p.chips||[]).forEach((cc,i)=>{t("● "+cc,540,1430+i*48,32,"#ffe28a",{a:"center",w:900,al:al*ez((tl-.5-i*.15)/.3)})});if(p.potw)t("★ PLAYER OF THE WEEK",540,1260,36,"#ffe28a",{a:"center",w:900,ls:3,al})}
const BIGX=W/2,BIGY=900,BIGW=cw*3.4;
window.draw=tt=>{pitchBg();const e=ez(tt/.6),n=D.players.length,g0=G0(),frame=Math.floor(tt*24);
 t(D.title,W/2,100,30,"#e8c76a",{a:"center",ls:10,al:e});t(D.sub,W/2,170,70,"#fff",{a:"center",w:900,al:e});t(D.round,W/2,232,32,"#e8c76a",{a:"center",ls:8,al:e});
 // the cards already placed, and empty places for the rest
 D.players.forEach((p,i)=>{const x=sx(p),y=sy(p),tl=tt<g0?-1:tt-g0-i*STEP;
  if(tl<1.5+.6){g.save();g.strokeStyle="rgba(255,255,255,.2)";g.setLineDash([10,10]);g.lineWidth=3;rr(x-cw/2+14,y-cw*.67+22,cw-28,cw*1.34-44,16);g.stroke();g.restore();t(p.pos,x,y,26,"rgba(255,255,255,.28)",{a:"center",w:900})}
  if(tl>=1.5+.6)drawCard(g,p,x,y,cw,1)});
 const inFake=D.fake&&tt>=T0&&tt<T0+FK(),inGl=D.fake&&tt>=T0+FK()&&tt<g0;
 if(inFake){const tl=tt-T0,s=pop(tl/.45);drawCard(g,D.fake,BIGX,BIGY,BIGW*s,cl(tl/.25));story(D.fake,tl,ez((tl-.3)/.3))}
 else if(inGl){const gp=(tt-T0-FK())/GL();glitchCards(D.fake,D.players[0],gp,tt,BIGX,BIGY,BIGW)}
 else if(tt>=g0){const k=Math.min(n-1,Math.floor((tt-g0)/STEP)),p=D.players[k],tl=tt-g0-k*STEP;
  if(tl<1.5+.6){const fly=ez((tl-1.5)/.6),x=lerp(BIGX,sx(p),fly),y=lerp(BIGY,sy(p),fly),w=lerp(BIGW,cw,fly),pp=tl<.45&&k>0?pop(tl/.45):1;
   drawCard(g,p,x,y,w*pp,cl(tl/.25));if(tl<1.6)story(p,tl,ez((tl-.3)/.3)*(1-ez((tl-1.35)/.25)))}}
 if(tt>=g0+n*STEP){const te=tt-g0-n*STEP,ee=ez(te/.5);t("WHO'S MISSING?",W/2,1700,86,"#fff",{a:"center",w:900,al:ee});t(D.source,W/2,1850,22,"rgba(255,255,255,.45)",{a:"center",al:ee})}}
'''

EFX=r'''
// EFFECT DEMOS (Mikey, 1 Dec 2026): a blank squad, the title slapped on, then three cards stuck into the team sheet.
// d.effect = A thud, B stamp and pin, C sticker and shine press, D spark and magnet snap.
let EF="A";const _s2=window.setup;window.setup=async d=>{EF=d.effect||"A";await _s2(d)};
window.DUR=()=>8.6;const LAND=[3.5,5.2,6.9];
const ring=(x,y,u,max,col,w=10)=>{if(u<=0||u>1)return;g.save();g.globalAlpha=1-u;g.strokeStyle=col;g.lineWidth=w*(1-u)+1;g.beginPath();g.arc(x,y,max*ez(u),0,7);g.stroke();g.restore()};
const sparks=(x,y,u,n,len,col)=>{if(u<=0||u>1)return;g.save();g.strokeStyle=col;g.lineWidth=6;g.lineCap="round";g.globalAlpha=1-u;for(let i=0;i<n;i++){const a=i/n*6.283+hash(i)*.4,r0=len*.3*ez(u*1.4)+24,r1=r0+len*.55*(1-u*.4);g.beginPath();g.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);g.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);g.stroke()}g.restore()};
const dust=(x,y,u,n)=>{if(u<=0||u>1)return;g.save();for(let i=0;i<n;i++){const a=hash(i*3.1)*6.283,d=40+220*hash(i+7)*ez(u),r=10+18*hash(i+2)*(1-u);g.globalAlpha=(1-u)*.5;g.fillStyle="#d8e8d0";g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.6,r,0,7);g.fill()}g.restore()};
const shakeAmt=tt=>{let a=0;const u=tt-1.0;if(EF!=="D"&&u>0&&u<.5)a+=(EF==="A"?26:12)*Math.exp(-u*9);LAND.forEach(L=>{const v=tt-L;if(v>0&&v<.5)a+=(EF==="A"?14:EF==="B"?7:EF==="C"?5:3)*Math.exp(-v*10)});return a};
function titleFx(tt){const u=tt-1.0,cx=W/2,cy=170;if(u<0)return;const words=(a,b,c2)=>{t(D.title,W/2,100,30,a,{a:"center",ls:10});t(D.sub,W/2,170,70,b,{a:"center",w:900});t(D.round,W/2,232,32,c2,{a:"center",ls:8})};
 g.save();g.translate(cx,cy);
 if(EF==="A"){const k=u<.16?lerp(3.2,1,Math.pow(u/.16,2)):1+.08*Math.exp(-(u-.16)*14)*Math.cos((u-.16)*40);g.globalAlpha=cl(u/.05);g.scale(k,k)}
 else if(EF==="B"){const k=u<.14?lerp(2.6,1,Math.pow(u/.14,1.6)):1+.05*Math.exp(-(u-.14)*12)*Math.cos((u-.14)*34);g.globalAlpha=cl(u/.04);g.rotate(u<.14?lerp(-.2,-.03,u/.14):-.03);g.scale(k,k)}
 else if(EF==="C"){const e2=ez(u/.22);g.translate(lerp(900,0,e2),0);g.rotate(lerp(.35,-.025,e2));g.globalAlpha=cl(u/.05);const s=1+(u>.22?.04*Math.exp(-(u-.22)*12):0);g.scale(s,s);
  g.save();g.shadowColor="rgba(0,0,0,.45)";g.shadowBlur=30;g.shadowOffsetY=10;g.fillStyle="#fff";rr(-470,-96,940,230,26);g.fill();g.restore();g.save();g.fillStyle="#d9d9d9";g.beginPath();g.moveTo(410,134);g.lineTo(470,74);g.lineTo(470,134);g.fill();g.restore()}
 else{const k=u<.2?lerp(1.9,1,ez(u/.2)):1;g.globalAlpha=cl(u/.06);g.scale(k,k)}
 g.translate(-cx,-cy);if(EF==="C")words("#8a6a1a","#0b1a10","#8a6a1a");else words("#e8c76a","#fff","#e8c76a");g.restore();
 if(EF==="A"){ring(cx,cy+40,(u-.16)/.5,520,"#fff",14);dust(cx,cy+90,(u-.16)/.6,14);if(u>.15&&u<.22){g.fillStyle="rgba(255,255,255,.35)";g.fillRect(0,0,W,H)}}
 if(EF==="B"){ring(cx,cy+40,(u-.14)/.5,460,"#e8c76a",10);sparks(cx,cy+40,(u-.14)/.5,18,300,"#ffe28a")}
 if(EF==="C"){ring(cx,cy+40,(u-.22)/.45,420,"#ffffff",8)}
 if(EF==="D"){sparks(cx,cy+30,(u-.12)/.6,24,420,"#ffe28a");if(u>.1&&u<.3){const sw=ez((u-.1)/.2);g.save();g.globalAlpha=.5*(1-sw);g.fillStyle="#fff";g.fillRect(cx-540+sw*1080-80,100,160,170);g.restore()}}}
function slotDash(p,pulse=1,col="rgba(255,255,255,.2)"){const x=sx(p),y=sy(p);g.save();g.strokeStyle=col;g.setLineDash([10,10]);g.lineWidth=3;rr(x-(cw/2-14)*pulse,y-(cw*.67-22)*pulse,(cw-28)*pulse,(cw*1.34-44)*pulse,16);g.stroke();g.restore();t(p.pos,x,y,26,"rgba(255,255,255,.28)",{a:"center",w:900})}
function landed(p,u){const x=sx(p),y=sy(p),h=cw*250/186;g.save();
 if(EF==="A"){const k=u<.09?lerp(1.3,.86,u/.09):1-.14*Math.exp(-(u-.09)*14)*Math.cos((u-.09)*30);g.translate(x,y);g.scale(k,k);g.translate(-x,-y);drawCard(g,p,x,y,cw);g.restore();ring(x,y+h*.45,u/.5,200,"#fff",12);dust(x,y+h*.45,u/.6,10);return}
 if(EF==="B"){const rot=.07*Math.exp(-u*8)*Math.cos(u*30),k=1+.12*Math.exp(-u*12);g.translate(x,y);g.rotate(rot);g.scale(k,k);g.translate(-x,-y);drawCard(g,p,x,y,cw);g.restore();
  const pu=cl((u-.05)/.12),py=y-h*.5+8;if(pu>0){g.save();g.translate(x,py);g.scale(pop(pu),pop(pu));g.fillStyle="#ffe28a";g.shadowColor="#ffb400";g.shadowBlur=24;g.beginPath();g.arc(0,0,14,0,7);g.fill();g.fillStyle="#a8761f";g.beginPath();g.arc(0,0,6,0,7);g.fill();g.restore()}
  sparks(x,py,(u-.05)/.4,8,90,"#ffe28a");g.save();g.globalAlpha=.9*Math.exp(-u*6);g.strokeStyle="#7dffb0";g.lineWidth=5;rr(x-cw/2-4,y-h/2-4,cw+8,h+8,20);g.stroke();g.restore();return}
 if(EF==="C"){const k=1+.35*Math.exp(-u*14);g.translate(x,y);g.scale(k,k);g.translate(-x,-y);drawCard(g,p,x,y,cw);
  g.save();g.beginPath();g.rect(x-cw/2,y-h/2,cw,h);g.clip();g.globalAlpha=.7*Math.exp(-u*10);g.fillStyle="#fff";g.fillRect(x-cw/2,y-h/2,cw,h);
  if(u>.08&&u<.5){const sw=(u-.08)/.42;g.globalAlpha=.55*Math.sin(sw*Math.PI);g.fillStyle="#fff";g.translate(x-cw+sw*cw*2.4,y);g.rotate(.5);g.fillRect(-14,-h,28,h*2)}g.restore();g.restore();ring(x,y,u/.5,170,"#ffe28a",10);return}
 {const k=1+.08*Math.exp(-u*10)*Math.cos(u*28);g.translate(x,y);g.scale(k,k);g.translate(-x,-y);drawCard(g,p,x,y,cw);g.restore();
  const pu=cl(u/.3);slotDash(p,lerp(1.5,1,ez(pu)),`rgba(255,226,138,${(1-pu)*.9})`);sparks(x,y,u/.5,14,220,"#ffe28a");ring(x,y,u/.5,160,"#ffe28a",8)}}
window.draw=tt=>{g.save();const sh=shakeAmt(tt),fr=Math.floor(tt*40);g.translate((hash(fr)-.5)*sh,(hash(fr+9)-.5)*sh);pitchBg();titleFx(tt);
 D.players.forEach((p,i)=>{if(!(i<3&&tt>=LAND[i]-.5))slotDash(p)});
 for(let i=0;i<3;i++){const p=D.players[i],L=LAND[i],x0=L-1.5;if(tt<x0)continue;
  if(tt<L-.5){const u=(tt-x0)/1,s=pop(u*.6);drawCard(g,p,BIGX,BIGY,BIGW*s,cl(u*4))}
  else if(tt<L){const f=Math.pow((tt-(L-.5))/.5,2.2),x=lerp(BIGX,sx(p),f),y=lerp(BIGY,sy(p),f),w=lerp(BIGW,cw,f);drawCard(g,p,x,y,w,1)}
  else landed(p,tt-L)}
 g.restore();t(["A · SLAM + THUD","B · STAMP + PIN","C · STICKER + SHINE PRESS","D · SPARKS + MAGNET SNAP"]["ABCD".indexOf(EF)],W/2,1860,34,"rgba(255,255,255,.7)",{a:"center",ls:6})}
'''
S["e-effects"]=S["d2-cards"]+EFX

OVC=r'''
// FINAL (Mikey, 1 Dec 2026): the slam title (effect A) and the sticker-press landing (effect C) on the D2 card video.
const ring=(x,y,u,max,col,w=10)=>{if(u<=0||u>1)return;g.save();g.globalAlpha=1-u;g.strokeStyle=col;g.lineWidth=w*(1-u)+1;g.beginPath();g.arc(x,y,max*ez(u),0,7);g.stroke();g.restore()};
const dust=(x,y,u,n)=>{if(u<=0||u>1)return;g.save();for(let i=0;i<n;i++){const a=hash(i*3.1)*6.283,d=40+220*hash(i+7)*ez(u),r=10+18*hash(i+2)*(1-u);g.globalAlpha=(1-u)*.5;g.fillStyle="#d8e8d0";g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.6,r,0,7);g.fill()}g.restore()};
const TS=.7,LANDT=2.1;
const shakeAmt=tt=>{let a=0;const u=tt-TS;if(u>0&&u<.5)a+=26*Math.exp(-u*9);D.players.forEach((p,i)=>{const v=tt-(G0()+i*STEP+LANDT);if(v>0&&v<.5)a+=5*Math.exp(-v*10)});return a};
function titleSlam(tt){const u=tt-TS,cx=W/2,cy=170;if(u<0)return;g.save();g.translate(cx,cy);const k=u<.16?lerp(3.2,1,Math.pow(u/.16,2)):1+.08*Math.exp(-(u-.16)*14)*Math.cos((u-.16)*40);g.globalAlpha=cl(u/.05);g.scale(k,k);g.translate(-cx,-cy);
 t(D.title,W/2,100,30,"#e8c76a",{a:"center",ls:10});t(D.sub,W/2,170,70,"#fff",{a:"center",w:900});t(D.round,W/2,232,32,"#e8c76a",{a:"center",ls:8});g.restore();
 ring(cx,cy+40,(u-.16)/.5,520,"#fff",14);dust(cx,cy+90,(u-.16)/.6,14);if(u>.15&&u<.22){g.fillStyle="rgba(255,255,255,.35)";g.fillRect(0,0,W,H)}}
function landC(p,u){const x=sx(p),y=sy(p),h=cw*250/186;g.save();const k=1+.35*Math.exp(-u*14);g.translate(x,y);g.scale(k,k);g.translate(-x,-y);drawCard(g,p,x,y,cw);
 g.save();g.beginPath();g.rect(x-cw/2,y-h/2,cw,h);g.clip();g.globalAlpha=.7*Math.exp(-u*10);g.fillStyle="#fff";g.fillRect(x-cw/2,y-h/2,cw,h);
 if(u>.08&&u<.5){const sw=(u-.08)/.42;g.globalAlpha=.55*Math.sin(sw*Math.PI);g.fillStyle="#fff";g.translate(x-cw+sw*cw*2.4,y);g.rotate(.5);g.fillRect(-14,-h,28,h*2)}g.restore();g.restore();ring(x,y,u/.5,170,"#ffe28a",10)}
function emptySlot(p){const x=sx(p),y=sy(p);g.save();g.strokeStyle="rgba(255,255,255,.2)";g.setLineDash([10,10]);g.lineWidth=3;rr(x-cw/2+14,y-cw*.67+22,cw-28,cw*1.34-44,16);g.stroke();g.restore();t(p.pos,x,y,26,"rgba(255,255,255,.28)",{a:"center",w:900})}
window.draw=tt=>{g.save();const sh=shakeAmt(tt),fr=Math.floor(tt*40);g.translate((hash(fr)-.5)*sh,(hash(fr+9)-.5)*sh);pitchBg();titleSlam(tt);
 const n=D.players.length,g0=G0();
 D.players.forEach((p,i)=>{const tl=tt<g0?-1:tt-g0-i*STEP,x=sx(p),y=sy(p);
  if(tl<LANDT)emptySlot(p);else if(tl<LANDT+.7)landC(p,tl-LANDT);else drawCard(g,p,x,y,cw,1)});
 const inFake=D.fake&&tt>=T0&&tt<T0+FK(),inGl=D.fake&&tt>=T0+FK()&&tt<g0;
 if(inFake){const tl=tt-T0,s=pop(tl/.45);drawCard(g,D.fake,BIGX,BIGY,BIGW*s,cl(tl/.25));story(D.fake,tl,ez((tl-.3)/.3))}
 else if(inGl){glitchCards(D.fake,D.players[0],(tt-T0-FK())/GL(),tt,BIGX,BIGY,BIGW)}
 else if(tt>=g0){const k=Math.min(n-1,Math.floor((tt-g0)/STEP)),p=D.players[k],tl=tt-g0-k*STEP;
  if(tl<LANDT){const f=Math.pow(cl((tl-1.5)/.6),2.2),x=lerp(BIGX,sx(p),f),y=lerp(BIGY,sy(p),f),w=lerp(BIGW,cw,f),pp=tl<.45&&k>0?pop(tl/.45):1;
   drawCard(g,p,x,y,w*pp,cl(tl/.25));if(tl<1.6)story(p,tl,ez((tl-.3)/.3)*(1-ez((tl-1.35)/.25)))}}
 if(tt>=g0+n*STEP){const te=tt-g0-n*STEP,ee=ez(te/.5);t("WHO'S MISSING?",W/2,1700,86,"#fff",{a:"center",w:900,al:ee});t(D.source,W/2,1850,22,"rgba(255,255,255,.45)",{a:"center",al:ee})}
 g.restore()}
'''
CLUBCARD=r'''
// the club-colours card (design 3): the club's shirt colour, a big faint badge, the player breaking out of the top, a white name plate
const CC={"Newcastle":["#3a3a3a","#0a0a0a"],"Arsenal":["#e0202b","#5e0a10"],"Liverpool":["#c8102e","#52060f"],"Leeds":["#2352a8","#0a1a3c"],"Tottenham":["#1d2f7a","#0a1034"],"Aston Villa":["#8a2347","#33101c"],"Brentford":["#e30613","#620309"]};
function drawCard(ctx,p,cx,cy,w,al=1){const keep=g;g=ctx;g.save();g.globalAlpha=al;g.translate(cx,cy);const k=w/186;g.scale(k,k);const X=-93,Y=-125,PL=Y+202,[c1,c2]=CC[p.club]||["#1d2f7a","#0a1034"];
 g.save();g.shadowColor="rgba(0,0,0,.55)";g.shadowBlur=24;const gr=g.createLinearGradient(X,Y,X+186,Y+250);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;rr(X,Y,186,250,20);g.fill();g.restore();
 g.save();rr(X,Y,186,250,20);g.clip();const b=BI[p.name];if(b){const s=Math.min(150/b.width,150/b.height);g.globalAlpha=.16;g.drawImage(b,X+186-b.width*s+34,Y+250-b.height*s*1.05,b.width*s,b.height*s);g.globalAlpha=1}
 for(let i=0;i<8;i++){g.fillStyle=i%2?"rgba(255,255,255,.04)":"rgba(255,255,255,0)";g.fillRect(X+i*28,Y,14,250)}g.restore();
 // the white outline goes in BEHIND the player
 g.strokeStyle=p.potw?"#ffe28a":"rgba(255,255,255,.95)";g.lineWidth=p.potw?5:3;rr(X,Y,186,250,20);g.stroke();
 // the player: feet (or the cut edge of the photo) sit exactly on the name-plate line, the head may rise above the top of the card; nothing spills past the card's sides
 g.save();g.beginPath();g.rect(X+2,Y-40,182,PL-(Y-40));g.clip();const im=IM[p.name];
 if(im){const s=Math.min(214/im.height,128/im.width)*(p.zoom||1),w2=im.width*s,h2=im.height*s;g.shadowColor="rgba(0,0,0,.5)";g.shadowBlur=10;g.drawImage(im,X+124-w2/2+(p.dx||0)*.12,PL-h2,w2,h2)}
 else{g.fillStyle="rgba(255,255,255,.3)";g.beginPath();g.arc(X+121,Y+50,22,0,7);g.fill();g.beginPath();g.roundRect(X+88,Y+78,66,PL-Y-78,[28,28,0,0]);g.fill()}g.restore();
 g.fillStyle="#fff";g.beginPath();g.arc(X+36,Y+38,26,0,7);g.fill();t(p.rating.toFixed(1),X+36,Y+40,26,"#0b1230",{a:"center",w:900});
 t(p.pos,X+36,Y+80,20,"#fff",{a:"center",w:900,ls:1});
 if(b){const s=Math.min(34/b.width,34/b.height);g.drawImage(b,X+36-b.width*s/2,Y+96,b.width*s,b.height*s)}
 const f=FI[p.name];if(f){const s=Math.min(36/f.width,24/f.height),w2=f.width*s,h2=f.height*s;g.drawImage(f,X+36-w2/2,Y+140,w2,h2);g.strokeStyle="rgba(255,255,255,.6)";g.lineWidth=1;g.strokeRect(X+36-w2/2,Y+140,w2,h2)}
 g.fillStyle="#fff";g.beginPath();g.roundRect(X,PL,186,48,[0,0,20,20]);g.fill();
 t(p.name.toUpperCase(),0,Y+224,22,c2,{a:"center",w:900,maxW:164});t(p.club.toUpperCase(),0,Y+242,11,c1,{a:"center",w:800,ls:1,maxW:150});
 // the outline round the name plate (below the player's feet), drawn on top
 g.save();g.beginPath();g.rect(X-6,PL,198,60);g.clip();g.strokeStyle=p.potw?"#ffe28a":"rgba(255,255,255,.95)";g.lineWidth=p.potw?5:3;rr(X,Y,186,250,20);g.stroke();g.restore();
 g.restore();g=keep}
'''
S["f-gold"]=S["d2-cards"]+OVC
S["g-club"]=S["d2-cards"]+CLUBCARD+OVC
for k,v in S.items():
    h=HEAD.replace(',g=c.getContext("2d"),cl=',',cl=').replace("const W=1080","let g;const W=1080",1) if k in ("d2-cards","e-effects","f-gold","g-club") else HEAD
    open(k+".html","w",encoding="utf8").write(h+v+"</script></body></html>")
print(list(S))
