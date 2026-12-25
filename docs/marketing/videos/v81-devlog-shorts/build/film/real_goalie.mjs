// Casino, Goalie Mode, three shots, all three saved. SEED picks the shots: the shot picker is the same code in both versions, so the same
// number gives the same shots on 21 Sep and today. The game copy only gets two hooks: window.__gm (the shot) and window.__gmpt (metres to screen).
export default async(A)=>{const {p,E}=A;
 if(E.PAGE)await p.waitForTimeout(1500);else{await A.click(/Casino/,1500);await A.click(/GOALIE/i,2500);}
 await A.start();await A.film(+(E.PRE??16));
 await p.evaluate(s=>{const d=Date.now;window.__realNow=d;Date.now=()=>s},+(E.SEED??555));
 await p.getByText("START SAVE STREAK").click();
 const g=(f,...a)=>p.evaluate(f,...a);
 for(let s=0;s<3;s++){const quiet=(E.QUIET??"1").split(",").includes(String(s));
  const F=async k=>{for(let i=0;i<k;i++){if(quiet)await A.skip(1);else await A.film(1,()=>{const a=window.__gm?.current;return a?[+(performance.now()/1000-a.seqStart).toFixed(3),!!a.result]:null})}};
  for(let i=0;i<60;i++){await F(1);if(await g(()=>!!window.__gm?.current&&!window.__gm.current.result))break;}
  if(s===0)await g(()=>{Date.now=window.__realNow});
  const sh=await g(()=>window.__gm.current.shot);console.log("shot",s,"from frame",A.n,sh.kind,sh.targetX.toFixed(2),sh.targetZ.toFixed(2),"strike",sh.strikeAtT.toFixed(2),"arrive",sh.arriveAtT.toFixed(2));
  const now=()=>g(()=>performance.now()/1000-window.__gm.current.seqStart),pt=await g(([x,z])=>window.__gmpt(x,z),[sh.targetX,Math.max(.22,sh.targetZ)]),c0=await g(()=>window.__gmpt(0,1.0));
  const T=sh.strikeAtT+(+(E.C??.06));let down=false,t;
  while((t=await now())<T-1e-4){const k=Math.min(1,Math.max(0,(t-T+.42)/.38)),e=k*k*(3-2*k);
   if(t>T-1.0&&!down){await p.mouse.move(...c0);await p.mouse.down();down=true;}
   if(down)await p.mouse.move(c0[0]+(pt[0]-c0[0])*e,c0[1]+(pt[1]-c0[1])*e);await F(1);}
  await p.mouse.move(...pt);await p.mouse.up();
  let done=0;for(let i=0;i<240&&done<50;i++){await F(1);if(await g(()=>!!window.__gm.current.result))done++;}
  console.log("  end frame",A.n,JSON.stringify(await g(()=>window.__gm.current.result)));
  const kg=p.getByText(/KEEP GOING/);let v=false;for(let i=0;i<70;i++){if(await kg.count()){v=true;break;}await F(1);}
  await F(+(E.POST??18));if(!v){console.log("no KEEP GOING");break;}
  if(s<2)await kg.click();
 }
};
