// The goal video of a recorded goal: TRACK=<json> STYLE=broadcast VAR=0 FROM=0 TO=99 STEP=1 (every picture at 30 a second; STEP=.5 = half speed) SCALE=3
import fs from "node:fs"; import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs";
const E=process.env,out=process.argv[2];fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:"/opt/pw-browsers/chromium",args:["--disable-dev-shm-usage"]});const p=await b.newPage();p.on("pageerror",e=>console.log("ERR",e.message.slice(0,200)));
await p.goto("http://localhost:3183/v81clip",{waitUntil:"load",timeout:120000});await p.waitForFunction(()=>window.__clip,null,{timeout:60000});
const m=await p.evaluate(([t,s,v])=>window.__clip.make([t],s,v),[JSON.parse(fs.readFileSync(E.TRACK,"utf8")),E.STYLE??"broadcast",+(E.VAR??0)]);console.log(JSON.stringify(m));
const st=(+(E.STEP??1))/30;let n=0;for(let t=+(E.FROM??0);t<Math.min(m.dur,+(E.TO??99))-1e-6;t+=st){const d=await p.evaluate(([t,k])=>window.__clip.draw(t,k),[t,+(E.SCALE??3)]);fs.writeFileSync(`${out}/f${String(n++).padStart(4,"0")}.jpg`,Buffer.from(d.split(",")[1],"base64"));}
console.log(n,"pictures");await b.close();
