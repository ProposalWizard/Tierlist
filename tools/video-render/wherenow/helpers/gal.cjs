const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const O=[];
await Promise.all(process.argv.slice(3).map(async u=>{const p=await b.newPage({viewport:{width:1200,height:2500}});const S=new Set();p.on('response',r=>{if(/image/.test(r.headers()['content-type']||''))S.add(r.url())});
try{await p.goto(u,{waitUntil:'domcontentloaded',timeout:25000});for(let i=0;i<8;i++){await p.waitForTimeout(1500);await p.mouse.wheel(0,2500)}
const im=await p.$$eval('img,a',e=>e.map(x=>x.currentSrc||x.src||x.href).filter(x=>/\.(jpe?g|webp|png)/i.test(x||'')));im.forEach(x=>S.add(x));console.log(u.slice(-50),(await p.title()).slice(0,60),S.size)}catch(e){console.log('ERR',u,String(e).slice(0,100))}O.push(...S)}));
fs.writeFileSync(process.argv[2],[...new Set(O)].join('\n'));await b.close()})()
