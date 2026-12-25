// The real end-of-season awards screen of 8 Oct 2026 (b08c900ef), from a save that has just finished season 6 (real_season.mts).
// Opened once first so every face is loaded, then opened again and filmed at normal speed: the cards come in, then a scroll down to the Team of the Season.
export default async(A)=>{const {p}=A;const ready=()=>p.waitForFunction(()=>!/Loading career/.test(document.body.innerText)&&window.__setPhase,null,{timeout:60000});
 const open=async()=>{await p.evaluate(()=>{window.__setPhase("season-awards")});};
 await ready();for(let i=0;i<20&&!(await p.evaluate(()=>/Season Awards/i.test(document.body.innerText)));i++){await p.waitForTimeout(3000);await open();await p.waitForTimeout(500);}   // the first load can put the home screen back once
 
 await p.waitForFunction(()=>/Season Awards/i.test(document.body.innerText)&&[...document.images].every(i=>i.complete),null,{timeout:60000});await p.waitForTimeout(6000);
 console.log("blank faces:",await p.evaluate(()=>[...document.images].filter(i=>!i.naturalWidth).length));
 await p.reload({waitUntil:"load"});await ready();await p.waitForTimeout(4000);await A.start();await A.skip(4);await open();
 const pr=()=>({y:Math.round(scrollY),tos:[...document.querySelectorAll('[title^="Abdukodir"]')].map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height].map(Math.round)})[0],t:[...document.querySelectorAll(".kit-card")].filter(e=>/Golden Boot/i.test(e.innerText)).map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height].map(Math.round).concat(e.innerText.replace(/\n/g," / "))})[0]});
 await A.film(110,pr,2);const max=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
 for(let i=1;i<=40;i++){const k=i/40,e=k*k*(3-2*k);await p.evaluate(y=>scrollTo(0,y),max*e);await A.film(1,pr,2);}
 await A.film(30,pr,2);console.log("scrolled",max);
};
