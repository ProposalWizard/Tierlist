// Today's Ballon d'Or night, won by the player: the moment his name comes up. Page /star-retirement-dev of the today copy (our own test page: it plays the game's real ceremony on a made-up result).
// FROM = seconds before the name, N = pictures at 30 a second.
export default async(A)=>{const {p,E}=A;const mine=p.getByRole("button",{name:/Harry Star/});if(await mine.count()){await mine.first().click();await p.waitForTimeout(800);}
 await p.locator(".rt-card",{hasText:/You win/}).getByRole("button").click();await p.waitForFunction(()=>!!window.__bdorNight,null,{timeout:90000});
 const info=await p.evaluate(()=>({mode:window.__bdorNight.mode,at:window.__bdorNight.plan.revealAt,end:window.__bdorNight.plan.end}));console.log(JSON.stringify(info));
 await p.waitForFunction(()=>!/Taking your seats/.test(document.body.innerText),null,{timeout:200000});await p.waitForTimeout(2500);
 await A.start();const t0=info.at-(+(E.FROM??1));for(let i=0;i<+(E.N??120);i++){await p.evaluate(t=>window.__bdorNight.seek(t),t0+i/30);await A.film(1,null,2);}
 console.log((await p.evaluate(()=>document.body.innerText)).replace(/\s+/g," ").slice(0,200));};
