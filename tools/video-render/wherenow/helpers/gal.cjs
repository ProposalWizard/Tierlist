// gal.cjs out.txt url... : opens each page in the browser, scrolls, lists every picture address it shows
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});const S=new Set();
for(const u of process.argv.slice(3)){const p=await b.newPage({viewport:{width:1400,height:1000}});p.on('response',r=>{const x=r.url();if(/\.(jpe?g|png|webp|avif)/i.test(x)||(r.headers()['content-type']||'').startsWith('image/'))S.add(x)});
try{await p.goto(u,{timeout:30000,waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);for(let i=0;i<8;i++){await p.mouse.wheel(0,1500);await p.waitForTimeout(350)}
(await p.evaluate(()=>[...document.querySelectorAll('img,source,a')].flatMap(e=>[e.currentSrc,e.src,e.href,e.dataset?.src,(e.srcset||'').split(',').pop().trim().split(' ')[0]]).filter(x=>x&&/\.(jpe?g|png|webp)|_next\/image|cdn/i.test(x)))).forEach(x=>{try{S.add(new URL(x,u).href)}catch{}});console.log(u.slice(0,90),S.size,await p.title())}catch(e){console.log(u,String(e).slice(0,100))}await p.close()}
fs.writeFileSync(process.argv[2],[...S].join('\n'));await b.close()})()
