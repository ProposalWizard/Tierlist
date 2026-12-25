// What today's chance maker deals: KIND=tight_angle A=1 B=900 node phone.mjs ... scan.mjs ; prints the pictures inside BX, BY (metres, 34 = middle of the goal)
export default async(A)=>{const {p,E}=A;
 for(let i=0;i<200;i++){if(await p.evaluate(()=>window.__starMatch?.phase?.()==="aim"))break;await p.waitForTimeout(400);}
 const r=await p.evaluate(([k,a,b])=>window.__starMatch.scan(k,a,b),[E.KIND,+(E.A??1),+(E.B??600)]);
 const [x1,x2]=(E.BX??"0,68").split(",").map(Number),[y1,y2]=(E.BY??"0,60").split(",").map(Number);let n=0;
 for(const q of r){const f=v=>v.x.toFixed(1)+","+v.y.toFixed(1);if(q.ball.x<x1||q.ball.x>x2||q.ball.y<y1||q.ball.y>y2)continue;if(E.FEW&&q.mates.length+q.defs.length>+E.FEW)continue;n++;
  console.log(q.cs,"ball",f(q.ball),"gk",f(q.keeper),"mates",q.mates.map(f).join(" "),"defs",q.defs.map(f).join(" "));}
 console.log(n,"of",r.length);
};
