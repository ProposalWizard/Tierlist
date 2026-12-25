// node film3d.mjs <query> <outdir> <actions.mjs>: like film.mjs, plus PR (sharpness) and the 3D quality
import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs";
import { installVClock, vStart } from "/home/user/Tierlist/scripts/film/vclock.mjs";
import fs from "node:fs";
const [q,out,act]=process.argv.slice(2);const E=process.env;
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:"/opt/pw-browsers/chromium",args:["--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
const c=await b.newContext({viewport:{width:390,height:+(E.VH??844)},deviceScaleFactor:+(E.DSF??2),hasTouch:true,isMobile:true});c.setDefaultTimeout(600000);
await installVClock(c,{fps:60,audioMaxS:60});
await c.addInitScript(([pr,ql])=>{window.__v81pr=pr;window.__v81t=3.5;window.__v81nodraw=true;localStorage.setItem("star-3d-quality",ql);},[+(E.PR??2),E.QUAL??"low"]);
const p=await c.newPage();p.on("pageerror",e=>console.log("ERR",e.message.slice(0,200)));p.on("console",m=>{if(/award|3D|webgl/i.test(m.text()))console.log("page:",m.text().slice(0,200));});
const T0=Date.now();await p.goto("http://localhost:"+(E.PORT81??3182)+"/v81?"+q,{waitUntil:"domcontentloaded",timeout:90000});
let cdp,n=0;const log=[];
const A={p,out,log,
 async start(){await vStart(p);cdp=await c.newCDPSession(p);},
 async step(k,paint){await p.evaluate(([k,q])=>{window.__vclock.paint=q;return window.__vclock.step(k)},[k,!!paint]);},
 async shot(){const r=await cdp.send("Page.captureScreenshot",{format:"jpeg",quality:+(E.Q??92),clip:{x:0,y:0,width:390,height:+(E.VH??844),scale:+(E.DSF??2)}});fs.writeFileSync(`${out}/f${String(n++).padStart(4,"0")}.jpg`,Buffer.from(r.data,"base64"));},
 get n(){return n}};
try{await (await import(process.cwd()+"/"+act)).default(A);}catch(e){console.log("FAIL",e.message.slice(0,400));try{await p.screenshot({path:out+"/fail.png",timeout:120000});}catch{}}
console.log(out,n,"frames",((Date.now()-T0)/1000).toFixed(0)+"s");await b.close();
