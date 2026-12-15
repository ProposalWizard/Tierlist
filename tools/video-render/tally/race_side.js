// Side-view race (horses or sprinters): lanes run left to right, the leader holds the right-hand side, the rest fall back by the points gap.
// Uses race.html's data engine (totAt, TOT, seasonIdx, END ...). window.SPRITE = 'horse' | 'run'. Our own vector drawing, nothing borrowed.
const LH=205,LY0=418,XMIN=330,XMAX=905,GAIT=[];
const COAT=["#7a4a2a","#a0522d","#2a2326","#b9b9c2","#d9b46a","#5b3a29"],SKIN=["#8d5a3b","#c68a62","#6b4129","#e0ac85","#a46a45","#7d4e33"];
const S_setup=window.setup;window.setup=async d=>{await S_setup(d);const dt=1/30,n=Math.ceil((T0+RUN+OUT)/dt)+2;
 D.clubs.forEach((k,ci)=>{const ph=new Float32Array(n),sp=new Float32Array(n);let p=ci*1.3;for(let i=0;i<n;i++){const tt=i*dt,v=(totAt(ci,tt+.05)-totAt(ci,Math.max(0,tt-.05)))/.1,s=cl(v/(D.gaitRef||110));sp[i]=s;p+=dt*(2.2+13*s);ph[i]=p}GAIT[ci]={ph,sp,dt}});return true};
const gait=(ci,tt)=>{const G=GAIT[ci],i=Math.min(G.ph.length-1,Math.max(0,Math.floor(tt/G.dt)));return{ph:G.ph[i],s:G.sp[i]}};
function limb(x,y,l1,a1,l2,a2,w1,w2,col){ // two-segment limb: angles from straight down, positive = forward (+x). returns knee,foot
 const kx=x+Math.sin(a1)*l1,ky=y+Math.cos(a1)*l1,fx=kx+Math.sin(a1+a2)*l2,fy=ky+Math.cos(a1+a2)*l2;g.lineCap="round";g.lineJoin="round";g.strokeStyle=col;g.lineWidth=w1;g.beginPath();g.moveTo(x,y);g.lineTo(kx,ky);g.stroke();g.lineWidth=w2;g.beginPath();g.moveTo(kx,ky);g.lineTo(fx,fy);g.stroke();return[kx,ky,fx,fy]}
function badgeAt(im,x,y,r){g.fillStyle="#fff";g.beginPath();g.arc(x,y,r,0,7);g.fill();if(im){const sc=Math.min(r*1.45/im.width,r*1.45/im.height);g.drawImage(im,x-im.width*sc/2,y-im.height*sc/2,im.width*sc,im.height*sc)}}
function horse(x,gy,k,im,tt,ci,sc){ // (x,gy)=centre of the body on the ground; faces right
 const {ph,s}=gait(ci,tt),coat=COAT[ci%6],dk=shade(coat,.62),amp=.22+.78*s,bob=(Math.abs(Math.sin(ph))*9*s+Math.sin(tt*2+ci)*1.5)*1;
 g.save();g.translate(x,gy-bob*sc);g.scale(sc,sc);g.fillStyle="rgba(0,0,0,.28)";g.beginPath();g.ellipse(0,bob+2,120,10,0,0,7);g.fill();
 const hipY=-128,legs=(far)=>{const c=far?dk:coat;const defs=far?[[-82,0],[88,.55]]:[[-84,Math.PI*.6],[86,Math.PI*1.1]];defs.forEach(([hx,off],j)=>{const front=hx>0,p=ph+(far?(front?2.6:3.6):(front?0:1.1))+off*0;const a1=Math.sin(p)*.75*amp+(front?.08:-.05),a2=-(.35+.9*Math.max(0,Math.sin(p+1.3)))*(.3+.7*amp)*(front?1:-1)*(front?-1:1);
   const[kx,ky,fx,fy]=limb(hx,hipY,64,a1,64,front?-Math.abs(a2)*.9+a1*0:-Math.abs(a2)*.9*-1,front?20:22,16,c);g.fillStyle="#1b1416";g.beginPath();g.ellipse(fx,fy+3,10,7,0,0,7);g.fill()})};
 legs(true);
 // tail
 g.strokeStyle=dk;g.lineWidth=18;g.lineCap="round";g.beginPath();g.moveTo(-104,hipY-18);g.quadraticCurveTo(-150,hipY+10+Math.sin(ph)*14*amp,-160-s*16,hipY+58+Math.sin(ph+1)*18*amp);g.stroke();
 // neck + head
 g.fillStyle=coat;g.beginPath();g.moveTo(70,hipY-36);g.quadraticCurveTo(110,hipY-90,150,hipY-110);g.lineTo(168,hipY-88);g.quadraticCurveTo(120,hipY-40,96,hipY+22);g.closePath();g.fill();
 g.save();g.translate(158,hipY-100);g.rotate(.62+Math.sin(ph)*.05*amp);g.beginPath();g.ellipse(26,0,50,20,0,0,7);g.fill();g.fillStyle="#2a1e20";g.beginPath();g.ellipse(70,5,9,13,0,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(16,-6,5,0,7);g.fill();g.fillStyle="#111";g.beginPath();g.arc(17,-6,2.6,0,7);g.fill();g.fillStyle=dk;g.beginPath();g.moveTo(-8,-14);g.lineTo(2,-40);g.lineTo(12,-14);g.fill();g.restore();
 g.strokeStyle=dk;g.lineWidth=14;g.lineCap="round";g.beginPath();g.moveTo(104,hipY-96);g.quadraticCurveTo(76,hipY-60+Math.sin(ph)*5*amp,60,hipY-30);g.stroke();       // mane
 // body
 g.fillStyle=coat;g.beginPath();g.ellipse(0,hipY,112,50,0,0,7);g.fill();g.fillStyle="rgba(255,255,255,.10)";g.beginPath();g.ellipse(-8,hipY-18,92,20,0,0,7);g.fill();
 legs(false);
 // saddle cloth in club colour with badge, jockey
 g.fillStyle=k.color;rr(-48,hipY-48,92,62,14);g.fill();g.strokeStyle="#fff";g.lineWidth=5;g.stroke();badgeAt(im,-2,hipY-16,24);
 g.fillStyle="#1b1416";g.beginPath();g.moveTo(-38,hipY-46);g.lineTo(58,hipY-50);g.lineTo(52,hipY-42);g.lineTo(-38,hipY-38);g.fill();
 g.fillStyle=k.color;g.beginPath();g.moveTo(-26,hipY-48);g.quadraticCurveTo(10,hipY-104,64,hipY-96);g.lineTo(72,hipY-78);g.quadraticCurveTo(24,hipY-60,12,hipY-46);g.closePath();g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.stroke();      // jockey body
 g.strokeStyle="#fff";g.lineWidth=9;g.beginPath();g.moveTo(52,hipY-88);g.lineTo(98,hipY-84);g.stroke();                                                                   // arm to reins
 g.fillStyle="#e8c09a";g.beginPath();g.arc(70,hipY-104,15,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(70,hipY-108,16,Math.PI,0);g.fill();g.fillStyle=k.color;g.fillRect(55,hipY-110,30,5);g.beginPath();g.moveTo(54,hipY-108);g.lineTo(96,hipY-108);g.lineTo(90,hipY-104);g.fill();
 g.fillStyle="#1b1416";g.fillRect(-4,hipY-30,10,32);
 g.restore()}
function runner(x,gy,k,im,tt,ci,sc){ // (x,gy)=hip x on the ground; faces right, leaning forward
 const {ph,s}=gait(ci,tt),skin=SKIN[ci%6],amp=.55+.45*s,bob=Math.abs(Math.sin(ph))*7*(.4+.6*s),lean=.3+.14*s,hipY=-118;
 g.save();g.translate(x,gy);g.scale(sc,sc);g.fillStyle="rgba(0,0,0,.28)";g.beginPath();g.ellipse(0,2,70,8,0,0,7);g.fill();g.translate(0,-bob);
 const leg=(p,far)=>{const th=Math.sin(p)*1.05*amp+.1,kn=-(.3+1.5*Math.max(0,Math.sin(p-1.3)))*(.35+.65*amp);const[kx,ky,fx,fy]=limb(0,hipY,62,th,62,kn,22,17,far?shade(skin,.7):skin);g.fillStyle=far?"#ccc":"#fff";g.beginPath();g.ellipse(fx+8,fy+2,19,8,Math.sin(th+kn)*.4,0,7);g.fill();g.fillStyle=k.color;g.beginPath();g.ellipse(fx+8,fy+8,18,4,0,0,7);g.fill()};
 const arm=(p,sx,sy,far)=>{const a1=Math.sin(p+Math.PI)*1.0*amp-.1,a2=1.5+.5*Math.sin(p)*amp;limb(sx,sy,42,a1+.2,40,-a2*.7+ .6,15,13,far?shade(skin,.7):skin)};
 const sx=Math.sin(lean)*88,sy=hipY-Math.cos(lean)*88;
 leg(ph+Math.PI,true);arm(ph,sx,sy+6,true);
 // shorts + shirt (club colour) + bib with badge
 g.fillStyle="#16121f";g.beginPath();g.moveTo(-16,hipY-10);g.lineTo(26,hipY-8);g.lineTo(34,hipY+30);g.lineTo(-12,hipY+34);g.closePath();g.fill();
 g.fillStyle=k.color;g.beginPath();g.moveTo(-26,hipY-6);g.lineTo(sx-30,sy+2);g.lineTo(sx+34,sy+2);g.lineTo(34,hipY-6);g.closePath();g.fill();g.strokeStyle="#fff";g.lineWidth=4;g.stroke();
 badgeAt(im,(sx*.5)+4,(hipY+sy)/2+2,26);
 leg(ph,false);arm(ph+Math.PI,sx,sy+6,false);
 // head + hair/band
 g.fillStyle=skin;g.beginPath();g.arc(sx+16,sy-26,23,0,7);g.fill();g.fillStyle="#1b1416";g.beginPath();g.arc(sx+10,sy-34,23,Math.PI*.95,Math.PI*1.95);g.fill();g.fillStyle=k.color;g.fillRect(sx-8,sy-36,50,7);g.fillStyle="#111";g.beginPath();g.arc(sx+27,sy-26,2.8,0,7);g.fill();
 g.restore()}
window.draw=tt=>{NOW=tt;const horseMode=window.SPRITE==='horse',sc=horseMode?.74:.76,XM=horseMode?860:890;
 const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#251878");gr.addColorStop(1,"#5c4ba8");g.fillStyle=gr;g.fillRect(0,0,W,H);
 const fin=tt>=END,fe=fin?tt-END:-1,ts=Math.min(tt,END),n=D.steps.length,tc=Math.max(T0,ts),sp=seasonIdx(tc);
 t(D.title,W/2,D.titleY??158,D.titleSize??66,"#fff",{a:"center",w:800,shadow:22,maxW:960});
 if(!fin)t(D.steps[sp].name,W/2,262,132,"#fff",{a:"center",w:900,shadow:26,ls:3,maxW:900});
 const nC=D.clubs.length,tots=D.clubs.map((k,i)=>totAt(i,ts)),lead=Math.max(...tots),last=Math.min(...tots),span=Math.max(400,(lead-last)*1.08),maxT=lead;
 // track: mown turf stripes (horses) or a red running track (runners), scrolling left as the leader gains
 const X0=30,X1=W-30,Y0=380,Y1=Y0+nC*LH+30,scroll=(lead*(D.roadK||.9))%160;
 g.save();rr(X0,Y0,X1-X0,Y1-Y0,26);g.clip();
 if(horseMode){g.fillStyle="#3f8f3a";g.fillRect(X0,Y0,X1-X0,Y1-Y0);for(let x=X0-160-scroll;x<X1;x+=160){g.fillStyle="rgba(0,0,0,.09)";g.fillRect(x+80,Y0,80,Y1-Y0)}}
 else{g.fillStyle="#b4452c";g.fillRect(X0,Y0,X1-X0,Y1-Y0);for(let x=X0-160-scroll;x<X1;x+=160){g.fillStyle="rgba(255,255,255,.07)";g.fillRect(x,Y0,3,Y1-Y0)}}
 for(let i=1;i<nC;i++){const y=Y0+15+i*LH;g.fillStyle=horseMode?"rgba(255,255,255,.85)":"rgba(255,255,255,.9)";g.fillRect(X0,y-3,X1-X0,6);if(horseMode){for(let x=X0-60-(scroll%60);x<X1;x+=60){g.fillStyle="#fff";g.fillRect(x,y-14,8,28)}}}
 g.restore();g.save();rr(X0,Y0,X1-X0,Y1-Y0,26);g.strokeStyle="#fff";g.lineWidth=6;g.stroke();g.restore();
 const ordered=D.clubs.map((k,i)=>i).sort((a,b)=>tots[a]-tots[b]);
 const xOf=ci=>XM-(lead-tots[ci])/span*(XM-XMIN);
 ordered.forEach(ci=>{const k=D.clubs[ci],ent=ez((tt-.07*ci)/.6),gy=Y0+15+(ci+1)*LH-26,x=xOf(ci),w=fin&&tots[ci]===maxT;
  g.save();g.globalAlpha=ent;g.translate((1-ent)*-500,0);
  if(w){const e=ez(fe/.45),glow=e*(.78+.22*Math.sin(tt*4));g.save();g.shadowColor="rgba(255,214,90,1)";g.shadowBlur=60*glow;g.fillStyle="rgba(255,214,90,"+(.35*glow)+")";rr(X0+10,gy-LH+34,X1-X0-20,LH-12,22);g.fill();g.restore()}
  (horseMode?horse:runner)(x,gy,k,IM[k.code],tt,ci,sc);
  // points plate + the season's gain, trailing behind
  const num=String(Math.floor(tots[ci]));g.save();g.font="900 44px Mont";const pw=g.measureText(num).width+28;g.restore();
  const px=Math.max(X0+16+pw/2,x-(horseMode?190:110)*sc-pw/2);rr(px-pw/2,gy-62,pw,58,15);g.fillStyle="#fff";g.fill();t(num,px,gy-31,44,"#16110a",{a:"center",w:900});
  if(!fin&&sp>=SLOWFROM&&tt>=T0){const gain=Math.round(tots[ci]-TOT[sp][k.code]);t("+"+gain,px,gy-96,58,"#ffe14d",{a:"center",w:900,shadow:22})}
  g.restore();
  if(fin&&!w){g.save();g.globalAlpha=.45*ez(fe/.5);g.fillStyle="#1a1230";rr(X0+10,gy-LH+34,X1-X0-20,LH-12,22);g.fill();g.restore()}});
 if(fin){D.clubs.forEach((k,ci)=>{if(tots[ci]!==maxT)return;const gy=Y0+15+(ci+1)*LH-26,x=xOf(ci),f=cl((fe-.25)/.55),drop=-130*(1-ez(f))+(f>=1?-6*Math.abs(Math.sin((fe-.8)*4))*Math.exp(-(fe-.8)*1.2):0);crown(x+(horseMode?52:44),gy-(horseMode?190:205)+drop,64,ez(f*1.6));confetti(x,gy-100,fe,ci*977+11)});
  const e2=ez((fe-.5)/.4),pp=1+.12*Math.sin(cl((fe-.5)/.4)*Math.PI);
  if(e2>0){g.save();g.translate(W/2,262);g.scale(pp,pp);g.globalAlpha=e2;const word="WINNER";g.font="900 62px Mont";g.letterSpacing="4px";const bw2=g.measureText(word).width+90;rr(-bw2/2,-48,bw2,96,30);const bgx=g.createLinearGradient(0,-48,0,48);bgx.addColorStop(0,"#fff0a8");bgx.addColorStop(1,"#f0b32a");g.fillStyle=bgx;g.shadowColor="rgba(255,214,90,.9)";g.shadowBlur=36;g.fill();g.shadowBlur=0;g.strokeStyle="#16110a";g.lineWidth=5;g.stroke();t(word,0,4,62,"#16110a",{a:"center",w:900,ls:4});g.restore()}}
 if(LOGO){const lh=D.logoH||78,lw=LOGO.width*lh/LOGO.height;g.save();g.shadowColor="rgba(0,0,0,.45)";g.shadowBlur=14;g.drawImage(LOGO,W/2-lw/2,1800-lh/2,lw,lh);g.restore()}};
