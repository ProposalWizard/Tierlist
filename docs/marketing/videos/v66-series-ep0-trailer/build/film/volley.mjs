// Today's match: a volley, filmed from the build-up (the passes) to the net. The game's own chance maker deals it (KIND=volley, picture number CS), the game picks
// the move from the ball and the player's skills. DX DY = how far the thumb is dragged back (the aim and the power); it lets go as the ring closes. MATCH = which match. LOOK=1 = no film, just what happens. STEP = ticks a picture in the build-up.
import fs from "node:fs";
export default async(A)=>{const {p,E}=A;const g=(f,...a)=>p.evaluate(f,...a);
 for(let i=0;i<900;i++){if(await g(()=>!!window.__starMatch?.leadIn?.()||window.__starMatch?.phase?.()==="aim"))break;await p.waitForTimeout(60);}
 await g(()=>window.scrollTo(0,0));await A.start();
 const f=await g(()=>{const f=window.__starMatch.frame(),L=window.__starMatch.leadIn();return{kind:f.kind,L,ball:f.men.find(m=>m.role==="ball"),men:f.men.map(m=>[m.role,+m.x.toFixed(1),+m.y.toFixed(1)])}});console.log(JSON.stringify(f));
 const pr=()=>{const m=window.__starMatch,b=m.ballState(),L=m.leadIn();return{ph:L?"lead":m.phase(),b:b?[+b.pos.x.toFixed(2),+b.pos.y.toFixed(2),+(b.z??0).toFixed(2)]:null,score:document.body.innerText.replace(/\s+/g," ").slice(0,40),mv:m.aerial?.()?.move??null,m:m.frame().men.filter(q=>/mate|runner|follower|keeper|you|ball/.test(q.role)).map(q=>[q.role[0],+q.x.toFixed(1),+q.y.toFixed(1),Math.round(q.cx),Math.round(q.cy)])}};
 const film=(k,t=1)=>E.LOOK?A.skip(k*t):A.film(k,pr,t);
 const rolls=x=>{let h=(x^0x2f6b9d3)>>>0;h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;h=(h^(h>>>16))>>>0;return h/4294967296;};
 let i=0,told=0,dn=0,x0=195,y0=+(E.DY0??560);const dx=+(E.DX??-60),dy=+(E.DY??95);
 for(;i<900;i++){const L=await g(()=>window.__starMatch.airLab());if(L){
   if(!told){told=1;const o=[],m=L.meetPitch;for(let q=1;q<160;q++)if(rolls((q^Math.imul(Math.round(m.x*100),31)^Math.round(m.y*100))>>>0)<.25)o.push(q);console.log("the cross is on at",i,"meets",m,"z",L.z,"D",L.D,"bicycle matches",o.join(" "));}
   const left=Math.round((L.D-L.t)*60);if(!dn&&left<=34){await p.mouse.move(x0,y0);await p.mouse.down();dn=1;}else if(dn&&(L.D-L.t)*60>=1){const k=Math.min(1,++dn/22),e=k*k*(3-2*k);await p.mouse.move(x0+dx*e,y0+dy*e);}
   else if(dn){const q=await g(pr);console.log("let go at",i,"dt",(L.t-L.D).toFixed(3));console.log("let go at",i,"left",left,"move",q.mv);await p.mouse.up();break;}}
  await film(1);if(E.LOOK&&i%20===10&&told)await p.screenshot({path:A.out+`/a${i}.png`});}
 let last="";for(let j=0;j<+(E.N??200);j++){await film(1);if(E.LOOK){const q=await g(pr),s=q.ph+q.score;if(s!==last||j%25===0){console.log(j,q.ph,q.score,JSON.stringify(q.b));last=s;}if(j%20===10)await p.screenshot({path:A.out+`/z${String(j).padStart(3,0)}.png`});if(q.ph==="aim"&&j>60)break;}}
 const T=await g(()=>window.__track?JSON.stringify(window.__track):null);if(T&&E.TRACK){fs.writeFileSync(E.TRACK,T);console.log("the goal is recorded",E.TRACK);}
};
