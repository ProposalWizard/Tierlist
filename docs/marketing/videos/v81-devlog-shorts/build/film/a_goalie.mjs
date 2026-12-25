export default async(A)=>{const {p}=A;const E=process.env;
 await p.waitForSelector("canvas",{timeout:80000});await p.waitForTimeout(3500);
 await p.evaluate(s=>{let a=s;const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Math.random=f;},+(E.SEED??5));
 await A.start();await A.film(10);
 const shots=+(E.SHOTS??3);const bb=await p.locator("canvas").boundingBox();
 const toPx=(x,z)=>{const W=bb.width,H=bb.height;return null};
 await p.getByText("START SAVE STREAK").click();
 const real=A.film;
 for(let s=0;s<shots;s++){const F=s===1?async k=>{for(let i=0;i<k;i++)await A.skip(1)}:(k)=>real(k,()=>{const a=window.__gm.current;return a?{t:performance.now()/1000-a.seqStart,s:a.shot.strikeAtT,arr:a.shot.arriveAtT,done:!!a.result}:null},1);
  for(let i=0;i<40;i++){await A.skip(2);if(await p.evaluate(()=>!!window.__gm?.current&&!window.__gm.current.result))break;}
  const sh=await p.evaluate(()=>{const a=window.__gm.current;return a.shot});console.log(JSON.stringify([sh.kind,sh.targetX,sh.targetZ,sh.strikeAtT,sh.arriveAtT,sh.offTarget,A0()]).slice(0,200));
  // the game's own camera: find the screen point by search on the exposed inverse
  const pt=await p.evaluate(([x,z])=>window.__gmpt(x,z),[sh.targetX*(E.MISS===String(s)?-0.8:1),Math.max(0.25,sh.targetZ)]);
  const tDive=sh.strikeAtT+0.06;const now=()=>p.evaluate(()=>performance.now()/1000-window.__gm.current.seqStart);
  const cx=bb.x+bb.width/2,cy=bb.y+bb.height*0.52;await p.mouse.move(cx,cy);await p.mouse.down();
  while((await now())<tDive){const k=Math.min(1,Math.max(0,((await now())-tDive+0.45)/0.45));await p.mouse.move(cx+(pt[0]-cx)*k,cy+(pt[1]-cy)*k);await F(1);}
  await p.mouse.move(...pt);await p.mouse.up();
  let done=0;for(let i=0;i<200&&done<40;i++){await F(1);if(await p.evaluate(()=>!!window.__gm.current.result))done++;}
  console.log("BOX",JSON.stringify(bb));console.log("shot",s,"end frame",A.n,JSON.stringify(await p.evaluate(()=>window.__gm.current.result)));
  const kg=p.getByText(/KEEP GOING/);let v=false;for(let i=0;i<60;i++){await F(1);if(await kg.count()){v=true;break;}}
  await F(6);if(!v){break;}if(s<shots-1)await kg.click();
 }
 function A0(){return A.n}
};
