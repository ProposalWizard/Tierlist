const {chromium}=require('playwright'),fs=require('fs');const k=process.argv[2],n=+k[1],S=(process.env.OLD_DIR||'/tmp/old-versions')+'/',T=Date.now(),L=(+process.argv[3]||52)*1000;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader']});const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});
const sv=fs.readFileSync(S+k+'.json','utf8');await c.addInitScript(s=>{if(!localStorage.getItem('star-career-v2::anon')){localStorage.setItem('star-career-v2::anon',s);localStorage.setItem('star-career-phase-v1::anon','dashboard');localStorage.setItem('star-career-saved-at-v1::anon',String(Date.now()))}},sv);
const p=await c.newPage();p.on('pageerror',e=>console.log(k,'ERR',e.message.slice(0,120)));
await p.goto('http://localhost:320'+n+(n==5?'/road-to-the-golden-ball':'/star-dev'),{waitUntil:'domcontentloaded',timeout:45000});await p.waitForTimeout(6000);
await p.addStyleTag({content:'nextjs-portal{display:none!important}'});
let i=0,last='';const W=[/no thanks/i,/second half/i,/get out there/i,/^thanks!/i,/^(tap to|i.m ready|onto the pitch|got it)/i,/^(NEXT ▸|NEXT)$/i,/^(got it|ok|done|skip|skip all|close|not now|let.?s go|maybe later)/i,/team sheets/i,/kick ?off/i,/^play match/i,/^(continue|start)/i];
while(Date.now()-T<L){const t=(await p.innerText('body')).replace(/\n+/g,' | ');if(i<60){await p.screenshot({path:S+k+'-p'+i+'.png'});i++}last=t;
 let hit=false;if(!globalThis.hi&&/KICK OFF/.test(t)&&/HIGH/i.test(t)&&!/NEXT ▸|GOT IT/.test(t)){globalThis.hi=1;await p.mouse.click(313,800)}if(/speed the match up/.test(t)){await p.mouse.click(340,268);await p.waitForTimeout(500);await p.mouse.click(345,125);continue}const gi=p.getByText(/^(GOT IT|NEXT ▸|Skip ▸+|LATER)$/).last();if(await gi.count()&&await gi.isVisible()){await gi.click({timeout:900,force:true}).then(()=>hit='g').catch(()=>{})}if(!hit)for(const r of W){const q=p.getByRole('button',{name:r}).last();if(await q.count()&&await q.isVisible()){await q.click({timeout:1200,force:true}).then(()=>hit=r).catch(()=>{});break}}
 if(!hit){const ts=p.getByText(/^(Team sheets|KICK OFF|Play Match)/i).last();if(await ts.count()&&await ts.isVisible()&&/SUBSTITUTES|Team sheets|Play match/i.test(t))await ts.click({timeout:1500}).then(()=>hit='ts').catch(()=>{})}
 if(!hit&&/(Next: |NEXT MATCH)/.test(t)&&!/NEXT ▸/.test(t)){await p.mouse.click(n==2||n==5?352:195,n==5?808:815);hit='play'}
 if(!hit&&/NEXT ▸/.test(t)){await p.mouse.click(300,600)}
 await p.waitForTimeout(1500)}
await b.close()})().catch(e=>{console.log(k,e.message.slice(0,200));process.exit(1)})
