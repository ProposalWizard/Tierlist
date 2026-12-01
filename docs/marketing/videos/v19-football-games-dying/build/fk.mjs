// node fk.mjs <KIND regex> <takes> <outDir> [uSpread]
import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs";
import fs from "node:fs"; import path from "node:path";
import { installVClock, vStart, vCapture, vStep, vUntil, vStopAudio } from "/home/user/Tierlist/scripts/film/vclock.mjs";
const [KIND, TAKES, OUT] = process.argv.slice(2); const SPREAD=+(process.argv[5]||0.28); const POW=+(process.env.POW||0.75);
const FPS=30; fs.mkdirSync(OUT,{recursive:true});
const ctx = await chromium.launchPersistentContext(path.join(OUT,"prof"),{executablePath:"/opt/pw-browsers/chromium",args:["--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"],viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
await installVClock(ctx,{fps:FPS,audioMaxS:900});
const pg = ctx.pages()[0]||await ctx.newPage(); pg.on("pageerror",e=>console.log("ERR",(e.stack||e.message).slice(0,700)));
await pg.goto("http://localhost:3422/star-highlights-dev",{waitUntil:"networkidle",timeout:600000});
await pg.waitForTimeout(2500); await pg.getByText("No thanks").click().catch(()=>{});
await pg.addStyleTag({content:"[class*=chat],button[aria-label*=eed]{}"}).catch(()=>{});
const btn=(re)=>pg.evaluate((src)=>{const r=new RegExp(src);const b=[...document.querySelectorAll("button")].find(b=>r.test(b.innerText)&&b.offsetParent);if(b){b.click();return true}return false},re);
await btn("^Off$"); await pg.waitForTimeout(300);
await vStart(pg,{scale:+(process.env.SCALE||3)});
const kind=async()=>(await pg.locator("text=/#\\d{6,}/").first().evaluate(e=>e.parentElement.innerText).catch(()=>"?")).replace(/\s+/g," ");
const btn0=(re)=>pg.evaluate((src)=>{const r=new RegExp(src);const b=[...document.querySelectorAll("button")].find(b=>r.test(b.innerText)&&b.offsetParent);if(b){b.click();return true}return false},re);
const results=[]; let take=0;
for(let attempt=0; attempt<60 && take<+TAKES; attempt++){
  // stop any running play, then next chance of the kind
  if(await btn("STOP"))await vStep(pg,10);
  for(let i=0;i<60;i++){await btn("NEXT"); await vStep(pg,6); if(new RegExp(KIND,"i").test(await kind()))break;}
  const label=await kind();
  await btn("PLAY"); await vStep(pg,10); 
  const ok=await vUntil(pg,()=>window.__starMatch?.phase?.()==="aim",300); if(!ok){console.log("no aim");continue;}
  await vStep(pg,+(process.env.SETTLE||75));
  const aim=await pg.evaluate((SP)=>{const fr=window.__starMatch.frame();const by=r=>fr.men.find(m=>m.role===r);
    const pl=by("postL"),pr=by("postR"),b=by("ball"),k=by("keeper"); if(!pl||!pr||!b||!k)return null;
    const ku=Math.max(0.1,Math.min(0.9,(k.x-(34-3.66))/7.32)); const side=Math.random()<0.5?1:-1; let u=ku+side*(SP*(0.8+Math.random()*0.4)); u=Math.max(0.06,Math.min(0.94,u));
    return {tx:pl.cx+(pr.cx-pl.cx)*u,ty:pl.cy+(pr.cy-pl.cy)*u,bx:b.cx,by:b.cy,ku,u,kind:fr.kind};},SPREAD);
  if(!aim){console.log("no aim geo");continue;}
  //console.log("AIM",JSON.stringify(aim), await pg.evaluate(()=>[scrollY,innerHeight, JSON.stringify(document.querySelector("canvas")?.getBoundingClientRect())])); 
  take++; const dir=path.join(OUT,`t${String(take).padStart(2,"0")}`); fs.rmSync(dir,{recursive:true,force:true});
  const mark=await vCapture(pg,dir);
  await vStep(pg,8);
  let dx=aim.bx-aim.tx,dy=aim.by-aim.ty;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L; let pull=30;
  for(let i=0;i<30;i++){const pw=await pg.evaluate(([x,y])=>window.__starMatch.power(x,y),[dx*pull,dy*pull]); if(pw>=POW)break; pull+=5;}
  await pg.mouse.move(aim.bx,aim.by); await pg.mouse.down();
  for(let i=1;i<=12;i++){await pg.mouse.move(aim.bx+dx*pull*i/12,aim.by+dy*pull*i/12); await vStep(pg,2);} await vStep(pg,4);
  await pg.mouse.up();
  const ballSel='div.cursor-pointer[style*="aspect-ratio"]';
  const ss=await vUntil(pg,s=>!!document.querySelector(s),200,ballSel);
  if(ss){await vStep(pg,12); const bb=await pg.locator(ballSel).first().boundingBox(); if(bb) await pg.mouse.click(bb.x+bb.width/2,bb.y+bb.width*(+(process.env.TAPY||0.72)));}
  let res=null, left=false;
  for(let i=0;i<240;i++){ const p=await pg.evaluate(()=>{const sm=window.__starMatch;const bs=sm?.ballState?.();return {ph:sm?.phase?.()??null,log:(bs?.actionLog??[]).map(a=>a.kind+(a.save?":"+a.save:"")).join(","),banner:JSON.stringify(sm?.banner?.()??null).slice(0,80),err:!!document.body.innerText.match(/Something went wrong/)}});
    res=p; if(p.err){console.log("CRASH");break;} if(p.ph!=="aim")left=true; if(left&&(p.ph==="result"||p.ph===null))break; await vStep(pg,1);}
  await vStep(pg,45); await vCapture(pg,null);
  const r={take,label,mark,ss,aim:{u:+aim.u.toFixed(2),ku:+aim.ku.toFixed(2)},res}; results.push(r); console.log(JSON.stringify(r));
  fs.writeFileSync(path.join(OUT,"results.json"),JSON.stringify(results,null,1));
}
await vStopAudio(pg,path.join(OUT,"audio.wav")).catch(e=>console.log("noaudio",e.message));
await ctx.close();
