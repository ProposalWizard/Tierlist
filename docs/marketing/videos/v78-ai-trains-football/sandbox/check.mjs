// node check.mjs <cut dir>   for every caption that is about one robot: how tall he is in the picture (at least 15%), and whether he is in it at all. Small pictures, so it is quick
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..');const {chromium}=createRequire(ROOT+'/')('playwright');
const D=path.resolve(process.argv[2]),E=JSON.parse(fs.readFileSync(D+'/edit.json')),k=E.size[0]>E.size[1]?[320,180]:[180,320];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:k[0],height:k[1]}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+D+'/film.html');await p.waitForFunction(()=>window.ready);let cur='',t0=0,bad=0;
for(const s of E.segments){const L=(s.says||[]).filter(c=>typeof c.who==='number');if(L.length&&s.match&&s.o?.pose!=='line'){if(cur!==s.match){await p.evaluate(m=>load(m),JSON.parse(fs.readFileSync(`${D}/${s.match}.json`)));cur=s.match}
  for(const c of L){const r=await p.evaluate(([s,c])=>{const o=[];for(let t=Math.max(0,c.t0-.3);t<Math.min(c.t1,s.secs);t+=.3){run({...s,says:[]},t);if(t>=c.t0-.01){const h=__h(c.who);o.push([h.h,h.x/innerWidth,h.y/innerHeight])}}return o},[s,c]);
   const h=r.map(q=>q[0]).sort((a,b)=>a-b),mid=h[h.length>>1]||0,out=r.filter(q=>q[1]<.02||q[1]>.98||q[2]>1||q[2]<-.1).length/Math.max(1,r.length),w=mid<.15||out>.34;bad+=w;
   console.log(`${w?'LOOK':'ok  '} ${Math.floor(t0/60)}:${(t0%60).toFixed(1).padStart(4,'0')} seg ${s.id} ${s.o.cam}  robot ${(100*mid).toFixed(0)}% of the picture (smallest ${(100*(h[0]||0)).toFixed(0)}%), out of the picture ${(100*out).toFixed(0)}%  ${c.text.replace(/<[^>]*>/g,'')}`)}}
 t0+=s.secs}
await b.close();console.log(bad,'to look at');
