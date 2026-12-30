// node run.mjs out.jpg '{"who":..}' ... : one sheet of pictures
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const L=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../../..'); const here=path.dirname(new URL(import.meta.url).pathname);
const esbuild=createRequire(import.meta.url)('esbuild');
await esbuild.build({entryPoints:[here+'/bench.ts'],bundle:true,format:'esm',splitting:true,outdir:here+'/www',target:'es2020',alias:{LANE:L,'@':L},nodePaths:[L+'/node_modules'],define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_SUPABASE_URL':'""'},loader:{'.css':'empty'},logLevel:'error',plugins:[{name:'at',setup(b){b.onResolve({filter:/^(LANE|@)\//},a=>{const f=L+'/'+a.path.replace(/^(LANE|@)\//,'');for(const e of ['','.ts','.tsx','.js','/index.ts'])if(fs.existsSync(f+e)&&fs.statSync(f+e).isFile())return{path:f+e};})}}]});
const { chromium }=createRequire(L+'/package.json')('playwright');
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const [out,...qs]=process.argv.slice(2); const W=+(process.env.W||720);
const p=await b.newPage({viewport:{width:W,height:Math.round(W*16/9)}}); p.on('pageerror',e=>console.log('ERR',e.message.slice(0,300))); p.on('console',m=>['error','warning'].includes(m.type())&&!/404/.test(m.text())&&console.log(m.type(),m.text().slice(0,300)));
const type={'.js':'text/javascript','.webp':'image/webp','.glb':'model/gltf-binary','.wasm':'application/wasm','.json':'application/json'};
await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:`<!doctype html><script>window.process={env:{NODE_ENV:'production',NEXT_PUBLIC_SUPABASE_URL:'http://x.local',NEXT_PUBLIC_SUPABASE_ANON_KEY:'x'}}</script><style>body{margin:0;background:#333}</style><body></body><script type=module src="/www/bench.js"></script>`});
 const f=u.pathname.startsWith('/www/')?here+u.pathname:u.pathname.startsWith('/bg/')?(fs.existsSync(here+u.pathname)?here+u.pathname:L+'/public/star/menu/you/'+u.pathname.slice(4)):L+'/public'+u.pathname; if(!fs.existsSync(f))return (console.log('404',u.pathname),r.fulfill({status:404,body:''})); r.fulfill({path:f,contentType:type[path.extname(f)]||'application/octet-stream'});});
await p.goto('http://bench.local/'); await p.waitForFunction(()=>window.run,{timeout:30000}); let i=0; const files=[];
for(const q of qs){ const j=JSON.parse(q); const ts=[].concat(j.t??0); const r=await p.evaluate(j=>window.run(j),{...j,t:ts[0],w:W}); console.log(q,r); for(const t of ts){ if(t!==ts[0]) await p.evaluate(t=>window.y.draw(t),t); const f=`${here}/${i++}.png`; await p.screenshot({path:f}); files.push(f);} await p.evaluate(()=>window.y.free()); }
await b.close(); const {execFileSync}=await import('child_process'); execFileSync('python3',['-c',`
import sys;from PIL import Image
f=sys.argv[2:];im=[Image.open(x).convert('RGB') for x in f];w,h=im[0].size;n=min(len(im),${process.env.COLS||5});o=Image.new('RGB',(w*n,h*((len(im)+n-1)//n)))
for i,m in enumerate(im):o.paste(m,(w*(i%n),h*(i//n)))
o.save(sys.argv[1],quality=90)`,out,...files]);
