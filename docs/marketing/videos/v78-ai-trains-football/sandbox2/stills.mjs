// node stills.mjs <cut dir> <out dir> seg:sec seg:sec ...   single pictures of shots in edit.json
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..');const {chromium}=createRequire(ROOT+'/')('playwright');
const [D,O,...L]=process.argv.slice(2),E=JSON.parse(fs.readFileSync(D+'/edit.json'));fs.mkdirSync(O,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:E.size[0],height:E.size[1]}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text())});
await p.goto('file://'+path.resolve(D)+'/film.html');await p.waitForFunction(()=>window.ready,{timeout:60000});let n=0;
for(const q of L){const[a,t]=q.split(':'),s=E.segments[+a];await p.evaluate(m=>load(m),JSON.parse(fs.readFileSync(`${D}/${s.match}.json`)));await p.evaluate(s=>{window.__s=s},{...s,id:'x'+n});for(let i=Math.max(0,+t-.6);i<+t;i+=.1)await p.evaluate(t=>run(window.__s,t),i);await p.evaluate(t=>run(window.__s,t),+t);await p.screenshot({path:`${O}/${String(n++).padStart(3,'0')}.jpg`,type:'jpeg',quality:90})}
await b.close();
