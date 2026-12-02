// Films ONE chance of the real match (EnginePlay on /star-troll-dev), frame by frame (vclock).
// node film.mjs <kind> <n> <u> <outDir>   env: POW (0-1), TAPY (strike point on ball, 0.5 centre, higher = under it)
// u = where across the goal mouth we aim (0 = left post, 1 = right post; <0 or >1 = wide).
import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs";
import fs from "node:fs"; import path from "node:path";
import { installVClock, vStart, vCapture, vStep, vUntil, vStopAudio } from "/home/user/Tierlist/scripts/film/vclock.mjs";
const [KIND, N, U, OUT] = process.argv.slice(2); const POW=+(process.env.POW||0.7); const TAPY=+(process.env.TAPY||0.6);
const FPS=30; fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
const ctx = await chromium.launchPersistentContext(path.join(OUT,"prof"),{executablePath:"/opt/pw-browsers/chromium",args:["--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"],viewport:{width:560,height:1000},deviceScaleFactor:2,hasTouch:true,isMobile:true});
await installVClock(ctx,{fps:FPS,audioMaxS:120});
const pg = ctx.pages()[0]||await ctx.newPage(); pg.on("pageerror",e=>console.log("ERR",(e.stack||e.message).slice(0,400)));
await pg.goto(`http://localhost:3422/star-troll-dev?kind=${KIND}&n=${N}`,{waitUntil:"networkidle",timeout:600000});
await pg.getByText("No thanks").click({timeout:8000}).catch(()=>{});
await pg.addStyleTag({content:"header,nav,[class*=AdminTab],a[href='/admin']{display:none!important}"}).catch(()=>{});
for(let i=0;i<200;i++){ if(await pg.evaluate(()=>window.__starMatch?.phase?.()==="aim"))break; await pg.waitForTimeout(250);}
// bring the canvas to the top of the window
await pg.evaluate(()=>{const c=document.querySelector("canvas");window.scrollTo(0,0);const r=c.getBoundingClientRect();window.scrollBy(0,r.top);});
await pg.waitForTimeout(400);
const rect=await pg.evaluate(()=>{const r=document.querySelector("canvas").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
await vStart(pg,{scale:3});
const mark=await vCapture(pg,path.join(OUT,"frames"),{probe:()=>{const sm=window.__starMatch;return {ph:sm?.phase?.()??null,ss:!!document.querySelector('div.cursor-pointer[style*="aspect-ratio"]')}}});
await vStep(pg,+(process.env.LEAD||40));
const aim=await pg.evaluate((u)=>{const fr=window.__starMatch.frame();const by=r=>fr.men.find(m=>m.role===r);
  const pl=by("postL"),pr=by("postR"),b=by("ball");return {tx:pl.cx+(pr.cx-pl.cx)*u,ty:pl.cy+(pr.cy-pl.cy)*u,bx:b.cx,by:b.cy};},+U);
let dx=aim.bx-aim.tx,dy=aim.by-aim.ty;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L; let pull=30;
for(let i=0;i<40;i++){const pw=await pg.evaluate(([x,y])=>window.__starMatch.power(x,y),[dx*pull,dy*pull]); if(pw>=POW)break; pull+=5;}
await pg.mouse.move(aim.bx,aim.by); await pg.mouse.down();
for(let i=1;i<=12;i++){await pg.mouse.move(aim.bx+dx*pull*i/12,aim.by+dy*pull*i/12); await vStep(pg,2);} await vStep(pg,4);
await pg.mouse.up();
const ballSel='div.cursor-pointer[style*="aspect-ratio"]';
const ss=await vUntil(pg,s=>!!document.querySelector(s),200,ballSel);
let strikeFrame=null;
if(ss){await vStep(pg,14); const bb=await pg.locator(ballSel).first().boundingBox(); if(bb){await pg.mouse.click(bb.x+bb.width/2,bb.y+bb.width*TAPY);}}
let res=null,left=false,kickF=null;
for(let i=0;i<300;i++){ const p=await pg.evaluate(()=>{const sm=window.__starMatch;const bs=sm?.ballState?.();return {ph:sm?.phase?.()??null,log:(bs?.actionLog??[]).map(a=>a.kind+(a.save?":"+a.save:"")).join(",")}});
  res=p; if(p.ph!=="aim"&&!left){left=true;} if(left&&(p.ph==="result"||p.ph===null))break; await vStep(pg,1);}
await vStep(pg,+(process.env.TAIL||50)); const plog=(await import("/home/user/Tierlist/scripts/film/vclock.mjs")).vLog(pg); fs.writeFileSync(path.join(OUT,"phases.json"),JSON.stringify(plog)); await vCapture(pg,null);
await vStopAudio(pg,path.join(OUT,"audio.wav")).catch(e=>console.log("noaudio",e.message));
const r={KIND,N,U,POW,TAPY,ss,rect,mark,res}; fs.writeFileSync(path.join(OUT,"result.json"),JSON.stringify(r,null,1)); console.log(JSON.stringify(r));
await ctx.close(); fs.rmSync(path.join(OUT,"prof"),{recursive:true,force:true});
