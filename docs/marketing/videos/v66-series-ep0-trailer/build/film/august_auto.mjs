// August 2026, the real match playing by itself: a script takes every chance (a drag at goal, a tap on the ball), the way the test did. Filmed fast: STEP ticks per picture.
export default async(A)=>{const {p,E}=A;const g=(f,...a)=>p.evaluate(f,...a);const K=+(E.STEP??6),N=+(E.N??260);
 for(let i=0;i<120;i++){if(await g(()=>!!window.__m))break;await p.waitForTimeout(250);}
 await A.start();const pr=()=>{const m=window.__m;return{ph:m.phase,min:m.min.current,out:m.outcome,t:document.body.innerText.slice(0,60).replace(/\s+/g," ")}};
 let down=0,B,d,at,tx=0,wait=0,last="";
 while(A.n<N){const q=await g(pr);const k=q.ph+q.out;if(k!==last){console.log(A.n,JSON.stringify(q));last=k;wait=0;}wait++;
  if(q.ph==="aim"&&wait>3){
   if(!down){const sc=await g(()=>{const s=window.__m.sc.current,v=window.__m.vp.current,r=window.__m.canvas.current.getBoundingClientRect();return{ball:s.ball,vp:v,r:[r.left,r.top,r.width,r.height],m:s.runner?.pos??null,kind:s.kind,f:window.__m.face.current}});
    at=(x,y)=>{const u=(x-sc.vp.x1)/(sc.vp.x2-sc.vp.x1),v=(y-sc.vp.y1)/(sc.vp.y2-sc.vp.y1),[a,b]=sc.f==="right"?[1-v,u]:sc.f==="left"?[v,1-u]:[u,v];return[sc.r[0]+a*sc.r[2],sc.r[1]+b*sc.r[3]]};   // that version turns the pitch round for a corner
    B=sc.ball;tx++;
    const T=(B.y>24||sc.f!=="up")&&sc.m?[sc.m.x,sc.m.y]:[tx%2?31.6:36.4,0];let l=Math.hypot(T[0]-B.x,T[1]-B.y);d=[(B.x-T[0])/l,(B.y-T[1])/l];await p.mouse.move(...at(B.x,B.y));await p.mouse.down();down=1;}
   else if(down<9){const e=down/8;await p.mouse.move(...at(B.x+d[0]*(B.y>24?7:11)*e,B.y+d[1]*(B.y>24?7:11)*e));down++;}else{await p.mouse.up();down=0;}}
  else if(q.ph==="contact"&&wait>4){const bb=await g(()=>{const c=[...document.querySelectorAll("div.cursor-pointer")].pop();if(!c)return null;const r=c.getBoundingClientRect();return[r.left,r.top,r.width,r.height]});if(bb)await p.mouse.click(bb[0]+bb[2]*(.45+.1*(tx%2)),bb[1]+bb[3]*.44);wait=0;}
  else if(wait>12){const h=p.getByRole("button",{name:/Second half/i});if(await h.count())await h.first().click().catch(()=>{});wait=0;}
  await A.film(1,pr,K);}
};
