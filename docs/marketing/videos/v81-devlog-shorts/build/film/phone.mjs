// node phone.mjs <port> <outdir> <actions.mjs> [save.json]
// Films the real game as a player sees it: the whole phone page, 390 x 844, nothing hidden, nothing cropped, clock stepped by hand.
// The version of the game that runs on <port> decides what it looks like. See README.md, "The real old versions".
import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs";
import { installVClock, vStart } from "/home/user/Tierlist/scripts/film/vclock.mjs";
import fs from "node:fs"; import path from "node:path";
const [port,out,act,save]=process.argv.slice(2),E=process.env;
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:"/opt/pw-browsers/chromium",args:["--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"]});
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:+(E.DSF??3),hasTouch:true,isMobile:true});
await installVClock(c,{fps:60,audioMaxS:60});
// the save that was made with that version's own code (mk.mts); the skip-the-intro switches are the game's own
if(save)await c.addInitScript(s=>{if(!localStorage.getItem("star-career-v2::anon")){localStorage.setItem("star-career-v2::anon",s);localStorage.setItem("star-career-saved-at-v1::anon",String(Date.now()))}},fs.readFileSync(save,"utf8"));
if(E.MATCH)await c.addInitScript(n=>{window.__seed=n},+E.MATCH);   // which match number is played (season x 1000 + week)
// today's game: no cookie bar, no admin bar, no first-time notes (the game's own saved switches)
await c.addInitScript(o=>{const S=(k,v)=>localStorage.setItem(k,v);S("kib-admin-mode","off");S("kib-cookie-consent","no");S("star-3d-quality","low");S("star-3d-notice-seen","1");if(o.kind)window.__kind=o.kind;if(o.cs)window.__cs=o.cs;},{kind:E.KIND,cs:+(E.CS??0)});
const p=await c.newPage();p.on("pageerror",e=>{if(!/ydrat/.test(e.message))console.log("ERR",e.message.slice(0,200))});
let cdp,n=0;const log=[];
const A={p,out,log,E,
 async start(){await p.addStyleTag({content:"nextjs-portal{display:none!important}"});await vStart(p);cdp=await c.newCDPSession(p);},
 async skip(k=1){await p.evaluate(k=>{window.__vclock.paint=false;return window.__vclock.step(k)},k);},
 async film(k,probe,ticks=1){for(let i=0;i<k;i++){await p.evaluate(t=>{window.__vclock.paint=true;return window.__vclock.step(t)},ticks);
   log.push(probe?await p.evaluate(probe):null);
   const r=await cdp.send("Page.captureScreenshot",{format:"jpeg",quality:+(E.Q??90),clip:{x:0,y:await p.evaluate(()=>scrollY),width:390,height:844,scale:+(E.DSF??3)}});fs.writeFileSync(`${out}/f${String(n++).padStart(4,"0")}.jpg`,Buffer.from(r.data,"base64"));}},
 async click(re,w=700){const q=p.getByRole("button",{name:re});await q.last().click({timeout:15000});await p.waitForTimeout(w)},
 get n(){return n}};
const t0=Date.now();
try{await p.goto(`http://localhost:${port}/${E.PAGE??"star-dev"}`,{waitUntil:"load",timeout:120000});
 await p.waitForFunction(n=>!/Loading career/.test(document.body.innerText)&&document.body.innerText.length>(+n),E.PAGE?20:200,{timeout:90000});await p.waitForLoadState("networkidle",{timeout:60000}).catch(()=>{});await p.waitForTimeout(+(E.WAIT??3000));
 await (await import(path.resolve(act))).default(A);
}catch(e){console.log("FAIL",e.message.slice(0,400));await p.screenshot({path:out+"/fail.png"});}
fs.writeFileSync(out+"/log.json",JSON.stringify(log));
console.log(out,n,"frames",((Date.now()-t0)/1000).toFixed(0)+"s");await b.close();
