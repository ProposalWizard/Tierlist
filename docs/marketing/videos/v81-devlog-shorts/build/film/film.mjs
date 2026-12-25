// node film.mjs <query> <outdir> <actions.mjs>   : steps the page's own clock, one jpg per 1/30 s
import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs";
import { installVClock, vStart } from "/home/user/Tierlist/scripts/film/vclock.mjs";
import fs from "node:fs";
const [q,out,act]=process.argv.slice(2);
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:"/opt/pw-browsers/chromium",args:["--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"]});
const c=await b.newContext({viewport:{width:390,height:+(process.env.VH??844)},deviceScaleFactor:+(process.env.DSF??1080/390),hasTouch:true,isMobile:true});
await installVClock(c,{fps:60,audioMaxS:60});
await c.addInitScript((v)=>{localStorage.setItem("star-look-match-3d",v?"on":"off");},q.includes("view=3d"));
const p=await c.newPage();p.on("pageerror",e=>console.log("ERR",e.message.slice(0,200)));
await p.goto("http://localhost:"+(process.env.PORT81??3182)+"/v81?"+q,{waitUntil:"domcontentloaded",timeout:90000});
const clip=process.env.CLIP?(([x,y,width,height])=>({x,y,width,height,scale:+(process.env.DSF??1)}))(process.env.CLIP.split(",").map(Number)):null;
let cdp,n=0;const log=[];
const A={p,out,log,
 async start(){await vStart(p);if(process.env.MSEED)await p.evaluate(s=>{let a=s;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},+process.env.MSEED);cdp=await c.newCDPSession(p);},
 async skip(k){await p.evaluate(k=>{window.__vclock.paint=false;return window.__vclock.step(k)},k);},
 async film(k,probe,ticks=2){for(let i=0;i<k;i++){await p.evaluate(t=>{window.__vclock.paint=true;return window.__vclock.step(t)},ticks);
   if(probe)log.push(await p.evaluate(probe));
   const r=await cdp.send("Page.captureScreenshot",{format:"jpeg",quality:+(process.env.Q??90),...(clip?{clip}:{})});fs.writeFileSync(`${out}/f${String(n++).padStart(4,"0")}.jpg`,Buffer.from(r.data,"base64"));}},
 get n(){return n}};
const t0=Date.now();
try{await (await import(process.cwd()+"/"+act)).default(A);}catch(e){console.log("FAIL",e.message.slice(0,400));await p.screenshot({path:out+"/fail.png"});}
fs.writeFileSync(out+"/log.json",JSON.stringify(log));
console.log(out,n,"frames",((Date.now()-t0)/1000).toFixed(0)+"s");await b.close();
