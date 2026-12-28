// August 2026, the real match of that day: one chance. The kick is a drag back from the ball, then a tap on the ball where the boot meets it.
// MATCH = which match. TX = where on the goal line it is aimed, in metres (34 = the middle), TY = how far out, or M=<team-mate number>. POW, CX, CY. LOOK=1 = no film.
export default async(A)=>{const {p,E}=A;const g=(f,...a)=>p.evaluate(f,...a);
 for(let i=0;i<120;i++){if(await g(()=>!!window.__m&&["aim","feed"].includes(window.__m.phase)))break;await p.waitForTimeout(250);}
 await A.start();const film=(k)=>E.LOOK?A.skip(k):A.film(k,pr);
 const pr=()=>{const m=window.__m,b=m.ball.current,s=m.sc.current;return{ph:m.phase,min:m.min.current,b:b?[+b.pos.x.toFixed(2),+b.pos.y.toFixed(2),+(b.z??0).toFixed(2)]:null,out:m.outcome,m:[s.runner?.pos,...s.secondaryRunners.map(q=>q.pos)].filter(Boolean).map(q=>[+q.x.toFixed(1),+q.y.toFixed(1)])}};
 for(let i=0;i<900;i++){if(await g(()=>window.__m.phase==="aim"))break;await film(1);}
 const sc=await g(()=>{const s=window.__m.sc.current,v=window.__m.vp.current,r=window.__m.canvas.current.getBoundingClientRect();return{kind:s.kind,ball:s.ball,vp:v,r:[r.left,r.top,r.width,r.height],min:window.__m.min.current,seed:window.__m.seed.current,keeper:{x:s.keeper.x,y:s.keeper.y},mates:[s.runner?.pos,...s.secondaryRunners.map(q=>q.pos),s.follower].filter(Boolean).map(q=>[+q.x.toFixed(1),+q.y.toFixed(1)]),defs:s.defenders.map(d=>[+d.x.toFixed(1),+d.y.toFixed(1)])}});
 console.log(JSON.stringify(sc));if(E.LOOK)await p.screenshot({path:A.out+"/aim0.png"});if(E.ONLY)return;
 const at=(x,y)=>[sc.r[0]+(x-sc.vp.x1)/(sc.vp.x2-sc.vp.x1)*sc.r[2],sc.r[1]+(y-sc.vp.y1)/(sc.vp.y2-sc.vp.y1)*sc.r[3]];
 const B=sc.ball,T=E.M?sc.mates[+E.M]:[+(E.TX??34),+(E.TY??0)];const l=Math.hypot(T[0]-B.x,T[1]-B.y),d=[(B.x-T[0])/l,(B.y-T[1])/l];let pull=1;const want=+(E.POW??.85);
 while(pull<18&&await g(([x,y,b])=>window.__m.power({x,y},b),[B.x+d[0]*pull,B.y+d[1]*pull,B])<want)pull+=.25;
 await film(+(E.PRE??40));const b0=at(B.x,B.y);await p.mouse.move(...b0);await p.mouse.down();
 for(let i=1;i<=24;i++){const k=i/24,e=k*k*(3-2*k);await p.mouse.move(...at(B.x+d[0]*pull*e,B.y+d[1]*pull*e));await film(1);}
 await film(14);await p.mouse.up();await film(2);for(let i=0;i<60;i++){if(await g(()=>window.__m.phase==="contact"))break;await film(1);}
 await film(+(E.HOLD??20));if(E.LOOK)await p.screenshot({path:A.out+"/contact.png"});
 const bb=await g(()=>{const c=[...document.querySelectorAll("div.cursor-pointer,canvas.cursor-pointer,svg.cursor-pointer,[class*=crosshair]")].pop();if(!c)return null;const r=c.getBoundingClientRect();return[r.left,r.top,r.width,r.height]});console.log("contact",bb);
 if(bb){await p.mouse.click(bb[0]+bb[2]*(.5+(+(E.CX??0))/2),bb[1]+bb[3]*(.5+(+(E.CY??-.1))/2));}console.log("kick at frame",A.n);
 let last="";for(let i=0;i<+(E.N??200);i++){await film(1);const q=await g(pr);const s=[q.ph,q.out].join();if(s!==last){console.log(i,JSON.stringify(q));last=s;if(E.LOOK)await p.screenshot({path:A.out+`/z${i}.png`});}}
};
