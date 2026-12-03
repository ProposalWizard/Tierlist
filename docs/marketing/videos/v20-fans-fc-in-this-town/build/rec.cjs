const {chromium}=require('/home/user/Tierlist/node_modules/playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const pg=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
await pg.goto('https://knowitball.co.uk/fans-fc',{waitUntil:'networkidle',timeout:60000});await pg.waitForTimeout(2000);
try{await pg.getByRole('button',{name:'No thanks'}).click({timeout:5000})}catch(e){console.log('no cookie btn')}
await pg.waitForTimeout(800);fs.mkdirSync('src/site',{recursive:true});
const N=150,D=170;for(let i=0;i<N;i++){const p=i/(N-1);const e=0.5-0.5*Math.cos(Math.PI*p);
await pg.evaluate(y=>window.scrollTo(0,y),Math.round(e*D*3)/3);await pg.waitForTimeout(30);
await pg.screenshot({path:`src/site/${String(i+1).padStart(5,'0')}.jpg`,type:'jpeg',quality:92})}
await b.close()})();
