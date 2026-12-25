// The real match, from the home screen: Play, Team sheets, Kick off, and the first chance the match deals. Then one long shot.
// MATCH = the match number (it decides what is dealt). TX = where on the goal line the shot is aimed, in metres (34 = the middle).
// TX=mate: straight through the team-mate's spot. Nobody is placed; the game's own code dealt the chance. window.__m is a read-only hook.
export default async(A)=>{const {p,E}=A;const g=(f,...a)=>p.evaluate(f,...a);
 await A.click(/^.*Play$/i,2500);await A.click(/Team sheets|Play Match/i,3000);await A.click(/KICK OFF/i,1500);
 for(let i=0;i<120;i++){if(await g(()=>window.__m?.phase==="aim"))break;await p.waitForTimeout(500);}
 await p.waitForTimeout(1200);await A.start();await A.skip(20);
 const sc=await g(()=>{const s=window.__m.sc.current,v=window.__m.vp.current,r=window.__m.canvas.current.getBoundingClientRect();return{kind:s.kind,ball:s.ball,vp:v,r:[r.left,r.top,r.width,r.height],min:window.__m.min.current,seed:window.__m.seed.current,keeper:{x:s.keeper.x,y:s.keeper.y},mates:[s.runner?.pos,...s.secondaryRunners.map(q=>q.pos),s.follower].filter(Boolean).map(q=>({x:q.x,y:q.y})),defs:s.defenders.map(d=>({x:d.x,y:d.y})),player:s.player}});
 const at=(x,y)=>[sc.r[0]+(x-sc.vp.x1)/(sc.vp.x2-sc.vp.x1)*sc.r[2],sc.r[1]+(y-sc.vp.y1)/(sc.vp.y2-sc.vp.y1)*sc.r[3]];
 const B=sc.ball;const near=sc.mates.filter(m=>m.y<B.y-2).map(m=>({m,gx:B.x+(m.x-B.x)*B.y/(B.y-m.y),off:Math.abs((m.x-B.x)*-B.y-(m.y-B.y)*(34-B.x))/Math.hypot(34-B.x,B.y)})).sort((a,b)=>a.off-b.off)[0];
 const gx=E.TX==="mate"||!E.TX?near.gx:+E.TX;
 console.log(JSON.stringify({kind:sc.kind,seed:sc.seed,min:sc.min,ball:B,near,gx,keeper:sc.keeper}));
 console.log("css: ball",at(B.x,B.y).map(Math.round),"mate",at(near.m.x,near.m.y).map(Math.round),"goal spot",at(gx,0).map(Math.round));
 const l=Math.hypot(gx-B.x,B.y),d=[(B.x-gx)/l,B.y/l];let pull=1;const want=+(E.POW??.85);while(pull<18&&await g(([x,y,b])=>window.__m.power({x,y},b),[B.x+d[0]*pull,B.y+d[1]*pull,B])<want)pull+=.25;
 const pr=()=>{const m=window.__m,b=m.ball.current;return{ph:m.phase,b:b?[+b.pos.x.toFixed(2),+b.pos.y.toFixed(2),+(b.z??0).toFixed(2)]:null,who:m.sc.current.receivedBy?1:0,act:m.act,out:m.outcome,m:[m.sc.current.runner?.pos,...m.sc.current.secondaryRunners.map(r=>r.pos),m.sc.current.follower].filter(Boolean).map(q=>[+q.x.toFixed(1),+q.y.toFixed(1)])}};
 const film=k=>E.LOOK?A.skip(k):A.film(k,pr);
 await film(+(E.PRE??40));
 const b0=at(B.x,B.y);await p.mouse.move(...b0);await p.mouse.down();
 for(let i=1;i<=24;i++){const k=i/24,e=k*k*(3-2*k);await p.mouse.move(...at(B.x+d[0]*pull*e,B.y+d[1]*pull*e));await film(1);}
 await film(14);if(E.LOOK)await p.screenshot({path:A.out+"/aim.png"});await p.mouse.up();await film(2);
 for(let i=0;i<60;i++){if(await g(()=>window.__m.phase==="contact"))break;await film(1);}
 await film(+(E.HOLD??26));const bb=await p.locator("div.relative.cursor-pointer").last().boundingBox();
 if(E.LOOK)await p.screenshot({path:A.out+"/contact.png"});
 await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height*(.5+(+(E.CY??-.1))/2));console.log("kick at frame",A.n);
 if(E.LOOK){let last="";for(let i=0;i<150;i++){await A.skip(1);const q=await g(pr);const s=[q.ph,q.who,q.act,q.out].join();if(s!==last){console.log(i,JSON.stringify({...q,m:undefined}));last=s;await p.screenshot({path:A.out+`/z${i}.png`});}}return;}
 await A.film(+(E.N??150),pr);
};
