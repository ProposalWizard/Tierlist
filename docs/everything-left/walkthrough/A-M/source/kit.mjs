// Picture kit. node kit.mjs <agentName> [--pc] [--fresh] "cmd" "cmd" ...   (state = localStorage kept per agentName between runs)
//  save <file.json>   put a ready save in (saves/*.json: {key:value} localStorage)   goto <path>   reload   wait <ms>
//  click <regex>      sel <css>   xy <x> <y>   drag x1 y1 x2 y2 [ms]   fill <n> <text>   until <regex>
//  text   btns   js <code>       run code in the page (mock a change: edit the DOM)      jsf <file.js>   css <css text>
//  html <file.html>   open a local html file (for a drawn mock)     shot now/<ID>  or  shot fix/<ID>  or  shot tmp/<x>
import { createRequire } from 'module'; import fs from 'fs'; import { execSync } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const DIR='/tmp/claude-0/s/691146089621/scratchpad/plan'; fs.mkdirSync(DIR+'/tmp',{recursive:true}); fs.mkdirSync(DIR+'/lock',{recursive:true});
let a=process.argv.slice(2); const name=a.shift(); const pc=a.includes('--pc'), fresh=a.includes('--fresh'); a=a.filter(x=>!['--pc','--fresh'].includes(x));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
if(!process.argv.some(x=>x.startsWith('html'))){ const up=await fetch('http://localhost:3111/robots.txt',{signal:AbortSignal.timeout(20000)}).then(r=>r.ok).catch(()=>false); if(!up){ console.log('SITE REBUILDING: a much faster version is being built (ready in about 10 minutes). This is not a failed try. Do your code reading, drawings (html command works now) and card writing first, then come back for screens: run  sleep 170  between checks.'); process.exit(0);} }
let slot=-1; // at most 2 browsers at once
while(slot<0){ for(let i=0;i<5&&slot<0;i++){ const f=`${DIR}/lock/${i}`; try{ fs.writeFileSync(f,String(process.pid),{flag:'wx'}); slot=i; }catch{ try{ const pid=+fs.readFileSync(f,'utf8'); if(pid) try{process.kill(pid,0)}catch{ fs.rmSync(f,{force:true}) } }catch{} } } if(slot<0) await sleep(700); }
const free=()=>fs.rmSync(`${DIR}/lock/${slot}`,{force:true}); process.on('exit',free); for(const s of ['SIGINT','SIGTERM']) process.on(s,()=>process.exit(1));
const S=`${DIR}/state/${name}.json`;
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--proxy-bypass-list=localhost']});
const ctx=await b.newContext({viewport:pc?{width:1280,height:800}:{width:390,height:844},deviceScaleFactor:pc?1:2,isMobile:!pc,hasTouch:!pc,...(!fresh&&fs.existsSync(S)?{storageState:S}:{})});
await ctx.addInitScript(()=>{try{localStorage.setItem('kib-cookie-consent','no')}catch{}});
const p=await ctx.newPage(); p.setDefaultTimeout(8000); const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
await p.addLocatorHandler(p.getByRole('button',{name:'GOT IT'}),async x=>{await x.evaluate(e=>e.click()).catch(()=>{})});
const BASE='http://localhost:3111';
for(const raw of a){ const [c,...r]=raw.split(' '); const arg=r.join(' '); try{
 if(c==='save'){ await p.goto(BASE+'/robots.txt').catch(()=>{}); const o=JSON.parse(fs.readFileSync(arg.startsWith('/')?arg:`${DIR}/${arg}`,'utf8')); await p.evaluate(o=>{localStorage.clear();for(const k in o)localStorage.setItem(k,o[k])},o); }
 else if(c==='goto'){ await p.goto(BASE+arg,{waitUntil:'domcontentloaded',timeout:240000}); await sleep(2500); }
 else if(c==='html'){ await p.goto('file://'+(arg.startsWith('/')?arg:`${DIR}/${arg}`)); await sleep(500); }
 else if(c==='reload'){ await p.reload({waitUntil:'domcontentloaded'}); await sleep(2500); }
 else if(c==='wait') await sleep(+arg);
 else if(c==='click'){ await p.locator('button:visible, a:visible, [role=button]:visible').filter({hasText:new RegExp(arg,'i')}).first().click(); await sleep(800); }
 else if(c==='sel'){ await p.locator(arg).filter({visible:true}).first().click(); await sleep(800); }
 else if(c==='xy'){ pc?await p.mouse.click(+r[0],+r[1]):await p.touchscreen.tap(+r[0],+r[1]); await sleep(600); }
 else if(c==='drag'){ const [x1,y1,x2,y2,ms=300]=r.map(Number); await p.mouse.move(x1,y1); await p.mouse.down(); for(let i=1;i<=12;i++){await p.mouse.move(x1+(x2-x1)*i/12,y1+(y2-y1)*i/12);await sleep(ms/12)} await p.mouse.up(); await sleep(400); }
 else if(c==='fill') await p.locator('input:visible').nth(+r[0]).fill(r.slice(1).join(' '));
 else if(c==='until'){ await p.locator('body').filter({hasText:new RegExp(arg,'i')}).waitFor({timeout:60000}); console.log('until ok'); }
 else if(c==='text') console.log('TEXT:',(await p.locator('body').innerText()).split('\n').map(s=>s.trim()).filter(Boolean).slice(0,90).join(' | '));
 else if(c==='btns') console.log('BTNS:',(await p.locator('button:visible,a:visible').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).join(' | '));
 else if(c==='js') console.log('JS:',JSON.stringify(await p.evaluate(arg))?.slice(0,3000));
 else if(c==='jsf') console.log('JS:',JSON.stringify(await p.evaluate(fs.readFileSync(arg.startsWith('/')?arg:`${DIR}/${arg}`,'utf8')))?.slice(0,3000));
 else if(c==='css') await p.addStyleTag({content:arg});
 else if(c==='shot'){ const f=`${DIR}/${arg}.jpg`; fs.mkdirSync(f.replace(/\/[^/]*$/,''),{recursive:true}); if(!process.env.KEEP_NOTICE){ await p.evaluate(()=>{ for(const b of document.querySelectorAll('button')) if(/^got it$/i.test(b.textContent.trim())) b.click(); for(const e of document.querySelectorAll('button,a,div')) if(/^admin$/i.test(e.textContent.trim())) e.style.display='none'; const n=document.createElement('style'); n.textContent='nextjs-portal,[data-admin-play]{display:none!important}'; document.head.append(n); }).catch(()=>{}); await sleep(450); } await p.screenshot({path:f,type:'jpeg',quality:78}); console.log('SHOT',f); }
 else console.log('UNKNOWN',c);
 }catch(e){ console.log(`FAIL ${raw.slice(0,90)}: ${String(e.message).split('\n')[0].slice(0,200)}`); } }
if(!a.some(x=>x.startsWith('html'))) await ctx.storageState({path:S}).catch(()=>{});
if(errs.length) console.log('PAGE ERRORS:',[...new Set(errs)].slice(0,4).join(' || '));
await b.close(); process.exit(0);
