// Today's match (page v81 of the copy): the first chance is asked to be of one KIND and is dealt by today's own chance maker
// from picture number CS. Nobody is placed by hand. GX = where on the goal line the shot is aimed, in metres (34 = the middle), POW = how hard, CX CY = where the ball is struck.
export default async(A)=>{const {p,E}=A;const g=(f,...a)=>p.evaluate(f,...a);
 for(let i=0;i<200;i++){if(await g(()=>window.__starMatch?.phase?.()==="aim"&&(!window.__kind||window.__starMatch.kind()===window.__kind)))break;await p.waitForTimeout(400);}
 await p.waitForTimeout(1500);await g(()=>window.scrollTo(0,0));await p.waitForTimeout(300);await A.start();await A.skip(20);
 const f=await g(()=>{const f=window.__starMatch.frame();return{kind:f.kind,cam:f.cam,box:f.box,men:f.men.map(m=>({...m,x:+m.x.toFixed(2),y:+m.y.toFixed(2),cx:Math.round(m.cx),cy:Math.round(m.cy)}))}});
 console.log(JSON.stringify(f));const B=f.men.find(m=>m.role==="ball"),gx=+(E.GX??36.8);
 const at=(x,y)=>[f.box.x+(x-f.cam.x1)/(f.cam.x2-f.cam.x1)*f.box.w,f.box.y+(y-f.cam.y1)/(f.cam.y2-f.cam.y1)*f.box.h];
 const b0=[B.cx,B.cy],t=at(gx,0);console.log("css ball",b0,"goal spot",t.map(Math.round));
 const l=Math.hypot(t[0]-b0[0],t[1]-b0[1]),d=[(b0[0]-t[0])/l,(b0[1]-t[1])/l];let pull=10;const want=+(E.POW??.85);while(pull<250&&await g(([x,y])=>window.__starMatch.power(x,y),[d[0]*pull,d[1]*pull])<want)pull+=2;
 const pr=()=>{const m=window.__starMatch,b=m.ballState();return{ph:m.phase(),b:b?[+b.pos.x.toFixed(2),+b.pos.y.toFixed(2),+(b.z??0).toFixed(2)]:null,score:document.body.innerText.replace(/\s+/g," ").slice(0,40),m:m.frame().men.filter(q=>/mate|runner|follower|keeper|you/.test(q.role)).map(q=>[q.role[0],+q.x.toFixed(1),+q.y.toFixed(1),Math.round(q.cx),Math.round(q.cy)])}};
 const DR=+(E.DRAG??24),film=k=>E.LOOK?A.skip(k):A.film(k,pr);
 await film(+(E.PRE??40));if(E.LOOK)await p.screenshot({path:A.out+"/a0.png"});
 await p.mouse.move(...b0);await p.mouse.down();for(let i=1;i<=DR;i++){const k=i/DR,e=k*k*(3-2*k);await p.mouse.move(b0[0]+d[0]*pull*e,b0[1]+d[1]*pull*e);await film(1);}
 await film(+(E.AFTER??14));if(E.LOOK)await p.screenshot({path:A.out+"/a1.png"});await p.mouse.up();await film(2);
 for(let i=0;i<90;i++){if(await g(()=>window.__starMatch.phase()==="contact"))break;await film(1);}
 console.log("contact at",A.n,await g(()=>window.__starMatch.phase()));await film(+(E.HOLD??26));if(E.LOOK)await p.screenshot({path:A.out+"/a2.png"});
 const bb=await p.locator("div.relative.cursor-pointer").last().boundingBox().catch(()=>null);console.log("ball picture",JSON.stringify(bb));
 if(bb)await p.mouse.click(bb.x+bb.width*(.5+(+(E.CX??0))/2),bb.y+bb.height*(.5+(+(E.CY??-.1))/2));console.log("kick at frame",A.n);
 if(E.LOOK){let last="";for(let i=0;i<+(E.N??170);i++){await A.skip(1);const q=await g(pr);const s=[q.ph,q.score].join();if(s!==last||i%25===0){console.log(i,q.ph,q.score,JSON.stringify(q.b));last=s;await p.screenshot({path:A.out+`/z${String(i).padStart(3,0)}.png`});}}return;}
 await A.film(+(E.N??150),pr);
 const T=await g(()=>window.__track?JSON.stringify(window.__track):null);if(T&&E.TRACK){(await import('node:fs')).writeFileSync(E.TRACK,T);console.log('the goal is recorded',E.TRACK);}
};
