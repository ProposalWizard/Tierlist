// node stills.mjs <cut dir> <out folder> 0:1.2 3:0.5 ...   pictures of moments in the edit (segment number : seconds into it), to look before a long render
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..');const {chromium}=createRequire(ROOT+'/')('playwright');
const D=path.resolve(process.argv[2]),O=process.argv[3],E=JSON.parse(fs.readFileSync(D+'/edit.json'));fs.mkdirSync(O,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:E.size[0],height:E.size[1]}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('ERR',m.text()));
await p.goto('file://'+D+'/film.html');await p.waitForFunction(()=>window.ready);if(E.kits)await p.evaluate(k=>kits(...k),E.kits);let cur='',curW='',n=0;
let want=process.argv.slice(4);if(want[0]==='every'){const step=+want[1];want=[];let t=0,nx=+(want[2]||0);for(const s of E.segments){for(;nx<t+s.secs;nx+=step)want.push(s.id+':'+(nx-t).toFixed(2));t+=s.secs}}
for(const w of want){const[i,t]=w.split(':').map(Number),s=E.segments[i];if(s.matches){await p.evaluate(m=>loadRow(m),s.matches.map(q=>JSON.parse(fs.readFileSync(`${D}/${q}.json`))));cur=''}
 if(s.match&&cur!==s.match){await p.evaluate(m=>load(m),JSON.parse(fs.readFileSync(`${D}/${s.match}.json`)));cur=s.match}if(s.wall&&curW!==s.wall){await p.evaluate(m=>loadWall(m),JSON.parse(fs.readFileSync(`${D}/${s.wall}.json`)));curW=s.wall}
 // the camera and the figures carry on from frame to frame, so play the half second before
 for(const q of[-.5,-.4,-.3,-.2,-.1,0])if(t+q>=0)await p.evaluate(([s,t])=>run(s,t),[s,t+q]);await p.screenshot({path:`${O}/${String(n++).padStart(3,'0')}_${i}_${t}.jpg`,type:'jpeg',quality:88})}
await b.close();console.log(n,'pictures');
