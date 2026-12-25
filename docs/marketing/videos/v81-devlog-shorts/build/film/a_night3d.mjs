/* s2: the 3D awards room, one picture at a time. The night's own clock is set by hand (window.__v81t, see README), so a
   picture that takes 5 seconds to draw is still exactly 1/30 s after the last one. The walk, the lift, the camera and the
   words are the game's own; only the two skip buttons, the season label and the dots are hidden.
     CLIP=before   the walk up, the trophy, then a slow hold: 209 pictures, the last one is the frozen picture
     CLIP=now      the end of the same walk, into the very same moment of the night: 89 pictures
     STILLS="1,3"  only these: seconds after he stands up. NOWORDS=1 hides the words and cards at the bottom (the list shot) */
const HIDE="[data-awards-skip-all],[data-awards-skip]{display:none!important} div:has(> [data-awards-dots]) > div{visibility:hidden!important}";
// where in the night each picture is, in seconds after he stands up
const before=[];for(let i=0,o=.12;i<209;i++){before.push(o);const u=i/30;o+=(u<2.5?.85:.2+.65*Math.max(0,1-(u-2.5)/1.1)**2)/30;}
const HOLD=before[208],now=[],V=.85,T1=1.47,R=HOLD-1.5-V*T1,T2=2*R/V;
for(let i=0;i<=Math.ceil((T1+T2)*30);i++){const u=Math.min(i/30,T1+T2),w=Math.max(0,u-T1);now.push(1.5+V*Math.min(u,T1)+V*w-V*w*w/(2*T2));}
export default async(A)=>{const {p}=A;const E=process.env;
 await p.waitForFunction(()=>window.__awardsNight3dReady===true,null,{timeout:+(E.WAIT??900000)});
 const a=await p.evaluate(()=>{const a=window.__awardsNight.plan.awards[0];return {reveal:a.revealAt,walk:a.walkFrom,to:a.walkTo,end:a.end,who:a.winner.name,goals:a.winner.value}});
 console.log("plan",JSON.stringify(a),"hold",HOLD.toFixed(3),"now pictures",now.length,"last",now[now.length-1].toFixed(3));
 await p.evaluate(c=>{const s=document.createElement("style");s.textContent=c;document.head.append(s);},HIDE+(E.NOWORDS?" div:has(> [class*=kib-an-in]){visibility:hidden!important}":""));
 const set=(t,draw)=>p.evaluate(([t,d])=>{window.__v81t=t;window.__v81nodraw=!d;},[t,draw]);
 const go=async(from,to)=>{for(let t=from;t<to-1e-6;t+=1/15){await set(t,false);await A.step(1);}};   // run up to it without drawing
 await A.start();
 const list=E.STILLS?E.STILLS.split(",").map(Number):E.CLIP==="now"?now:before;
 await go(a.walk+list[0]-2.5,a.walk+list[0]);await set(a.walk+list[0],false);await A.step(60);   // his name has finished coming up
 const t0=Date.now();let last=a.walk+list[0];
 for(const o of list){const t=a.walk+o;if(t-last>.2)await go(last,t);last=t;await set(t,false);await A.step(1);await set(t,true);await A.step(1,true);await A.shot();A.log.push(+t.toFixed(4));if(A.n%10===0||E.STILLS)console.log(A.n+"/"+list.length,"at",o.toFixed(2),((Date.now()-t0)/A.n/1000).toFixed(1)+"s each");}
};
