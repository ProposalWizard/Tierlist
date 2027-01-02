const {chromium}=require('playwright'),fs=require('fs');const [,,k,...st]=process.argv,n=+k[1],S=(process.env.OLD_DIR||'/tmp/old-versions')+'/';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader']});const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});
const sv=fs.readFileSync(S+k+'.json','utf8');await c.addInitScript(s=>{if(!localStorage.getItem('star-career-v2::anon')){localStorage.setItem('star-career-v2::anon',s);localStorage.setItem('star-career-phase-v1::anon','dashboard');localStorage.setItem('star-career-saved-at-v1::anon',String(Date.now()))}},sv);
const p=await c.newPage();let i=0;
for(const s of st){if(s[0]=='/'){await p.goto('http://localhost:320'+n+s,{waitUntil:'domcontentloaded',timeout:45000});await p.waitForTimeout(6000);await p.addStyleTag({content:'nextjs-portal{display:none!important}'})}
else if(s[0]=='@'){const[x,y]=s.slice(1).split(',').map(Number);await p.mouse.click(x,y);await p.waitForTimeout(2500)}
else if(s[0]=='w')await p.waitForTimeout(+s.slice(1));
else if(s[0]=='!')await p.screenshot({path:S+k+'-p'+(i++)+'.png'})}
await b.close()})().catch(e=>{console.log(k,e.message.slice(0,200));process.exit(1)})
