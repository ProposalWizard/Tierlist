export default async(A)=>{const {p}=A;const E=process.env;
 await p.waitForFunction(()=>window.__starMatch?.phase?.()==="aim",null,{timeout:80000});
 await p.waitForTimeout(1500);await A.start();await A.skip(30);
 const a=await p.evaluate((U)=>{const f=window.__starMatch.frame();const by=r=>f.men.find(m=>m.role===r);const l=by("postL"),r=by("postR"),b=by("ball");return{l:[l.cx,l.cy],r:[r.cx,r.cy],b:[b.cx,b.cy],men:f.men.map(m=>[m.role,m.x,m.y])}},0);
 console.log(JSON.stringify(a));const u=+(E.U??0.3);const tx=a.l[0]+(a.r[0]-a.l[0])*u,ty=a.l[1]+(a.r[1]-a.l[1])*u;
 let dx=a.b[0]-tx,dy=a.b[1]-ty;const L=Math.hypot(dx,dy);dx/=L;dy/=L;let pull=40;const want=+(E.POW??0.8);
 for(let i=0;i<40;i++){const w=await p.evaluate(([x,y])=>window.__starMatch.power(x,y),[dx*pull,dy*pull]);if(w>=want)break;pull+=5;}
 const pr=()=>{const s=window.__starMatch;const b=s?.ball?.();let m=null;try{m=s.frame().men.map(x=>[x.role,+x.cx.toFixed(1),+x.cy.toFixed(1)])}catch{};return{ph:s?.phase?.()??null,b,m,out:(window.__v81out??[]).length}};
 if(E.PROBE){const F=A.film;A.film=async(k)=>A.skip(k*2);}
 await A.film(12,pr);
 await p.mouse.move(...a.b);await p.mouse.down();
 for(let i=1;i<=16;i++){await p.mouse.move(a.b[0]+dx*pull*i/16,a.b[1]+dy*pull*i/16);await A.film(1,pr);}
 await A.film(8,pr);await p.mouse.up();
 const sel='div.cursor-pointer[style*="aspect-ratio"]';let ok=false;
 for(let i=0;i<120;i++){if(await p.evaluate(s=>!!document.querySelector(s),sel)){ok=true;break;}await A.skip(2);}
 const mark=A.n;if(ok){await A.skip(12);const bb=await p.locator(sel).first().boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height*+(E.TY??0.5));}
 console.log("strike",ok,"at",mark,"pull",pull);
 if(E.PROBE){for(let i=0;i<30;i++){await A.skip(10);const o=await p.evaluate(()=>[window.__starMatch?.ballState?.()?.actionLog?.map(x=>x.kind+(x.save||"")),window.__v81out]);if(o[1]||i==14){console.log(JSON.stringify(o));break;}}await p.screenshot({path:A.out+"/end.png"});return;}
 for(let i=0;i<60;i++){if(await p.evaluate(()=>window.__starMatch?.phase?.())==="flight")break;await A.skip(1);}
 console.log("flight from frame",A.n,"(60 a second from here)");
 await A.film(+(E.N??90)*2,pr,1);console.log(JSON.stringify(await p.evaluate(()=>window.__v81out)));
};
