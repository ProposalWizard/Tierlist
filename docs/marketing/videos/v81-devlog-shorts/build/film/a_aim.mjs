// the main chance again, but a slower, human aim: the arrow is pulled back, wanders across the goal, then settles where the real kick is aimed
export default async(A)=>{const {p}=A;const E=process.env;
 await p.waitForFunction(()=>window.__starMatch?.phase?.()==="aim",null,{timeout:80000});
 await p.waitForTimeout(1500);await A.start();await A.skip(30);
 const a=await p.evaluate(()=>{const f=window.__starMatch.frame();const by=r=>f.men.find(m=>m.role===r);const l=by("postL"),r=by("postR"),b=by("ball");return{l:[l.cx,l.cy],r:[r.cx,r.cy],b:[b.cx,b.cy]}});
 const dir=u=>{const tx=a.l[0]+(a.r[0]-a.l[0])*u,ty=a.l[1]+(a.r[1]-a.l[1])*u;const dx=a.b[0]-tx,dy=a.b[1]-ty,L=Math.hypot(dx,dy);return[dx/L,dy/L]};
 const N=+(E.N??126),ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},pull=+(E.PULL??50);
 const U=i=>{const k=i/N;if(k<.42)return .95-.2*ease(k/.42);if(k<.7)return .75-.8*ease((k-.42)/.28);return -.05+.11*ease((k-.7)/.18)};
 const P=i=>{const k=i/N;return k<.3?.72*ease(k/.3):k<.6?.72:.72+.28*ease((k-.6)/.2)};
 await A.film(8);await p.mouse.move(...a.b);await p.mouse.down();
 for(let i=1;i<=N;i++){const d=dir(U(i)),q=pull*P(i);await p.mouse.move(a.b[0]+d[0]*q,a.b[1]+d[1]*q);await A.film(1);}
 await A.film(6);
};
