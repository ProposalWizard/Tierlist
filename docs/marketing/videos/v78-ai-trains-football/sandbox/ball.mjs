// node ball.mjs <cut dir> [--measure] [--all]   the final: you must always know where the ball is. For every shot of the final this measures, by real sight lines, when a robot stands between us and the ball,
// and lets the camera swing round the play so that it does not: one smooth swing a shot, never past the side line of the play, so left stays left. Writes o.orb into edit.json. --measure: only count. --all: count every shot of the film
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..');const {chromium}=createRequire(ROOT+'/')('playwright');
const D=path.resolve(process.argv[2]),only=process.argv.includes('--measure'),all=process.argv.includes('--all'),E=JSON.parse(fs.readFileSync(D+'/edit.json')),DT=.1,HALF=.5,LONG=.7,MOVE=+(process.argv.find(q=>q.startsWith('--move='))||'=.5').split('=')[1];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:E.size[0],height:E.size[1]}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+D+'/film.html');await p.waitForFunction(()=>window.ready);await p.evaluate(()=>{window.__blind=true});if(E.kits)await p.evaluate(k=>kits(...k),E.kits);let cur='';
const mine=s=>s.kind==='play'&&s.match&&s.stare==null&&!s.card&&s.o?.pose!=='line'&&s.o?.cam!=='face'&&(all||s.match.startsWith('final_'));
const load=async s=>{if(cur!==s.match){await p.evaluate(m=>load(m),JSON.parse(fs.readFileSync(`${D}/${s.match}.json`)));cur=s.match}};
// one shot, frame by frame as it is drawn, looked at ten times a second
const watch=s=>p.evaluate(([s,DT])=>{const o=[],k=Math.round(DT*30),n=Math.round(s.secs*30);for(let i=0;i<n;i++){run(s,i/30);if(i%k===0)o.push(__sight())}return o},[s,DT]);
const runs=(o,f)=>{const r=[];let a=-1,gap=0;o.forEach((q,i)=>{if(f(q)){if(a<0)a=i;gap=0}else if(a>=0&&++gap>1){r.push([a,i-gap+1-a]);a=-1;gap=0}});if(a>=0)r.push([a,o.length-gap-a]);return r.filter(q=>q[1]*DT>LONG-.001).map(q=>[q[0]*DT,q[1]*DT])};
const T0=[];{let t=0;for(const s of E.segments){T0.push(t);t+=s.secs}}const at=t=>`${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')}`;
const count=async(name,say)=>{let n=0,secs=0,hid=0,tot=0,nl=0,sl=0,out=0,tl=0,hl=0;const last=E.segments.filter(s=>s.match?.startsWith('final_')).reduce((a,s)=>s.match>a?s.match:a,'');
 for(const[i,s]of E.segments.entries()){if(!mine(s))continue;await load(s);const o=await watch(s),r=runs(o,q=>q.cov>=HALF),x=runs(o,q=>q.out);tot+=o.length;hid+=o.filter(q=>q.cov>=HALF).length;n+=r.length;out+=x.length;for(const q of r)secs+=q[1];if(s.match===last){nl+=r.length;for(const q of r)sl+=q[1];tl+=o.length;hl+=o.filter(q=>q.cov>=HALF).length}
  if(say)for(const q of r)console.log(`  ${at(T0[i]+q[0])} shot ${s.id}: a robot hides the ball for ${q[1].toFixed(1)} s`);if(say)for(const q of x)console.log(`  ${at(T0[i]+q[0])} shot ${s.id}: the ball is out of the picture or under the numbers for ${q[1].toFixed(1)} s`)}
 console.log(`${name}: ${all?'the whole film':'the final'} has ${n} stretches of ${LONG} s or more where a robot hides the ball (${secs.toFixed(1)} s), the last match has ${nl} (${sl.toFixed(1)} s). Hidden ${(100*hid/Math.max(1,tot)).toFixed(0)}% of the time, in the last match ${(100*hl/Math.max(1,tl)).toFixed(0)}%. Out of the picture or under the numbers: ${out} stretches`)};
if(!only)for(const s of E.segments)if(s.o)delete s.o.orb;
await count(only?'NOW':'BEFORE',true);
if(!only){
 const TH=[];for(let a=-32;a<=80;a+=4)TH.push(a);const UP=[0,.5,1],A=TH.flatMap(a=>UP.map(u=>[a,u])),nT=TH.length,nU=UP.length;
 for(const s of E.segments){if(!mine(s)||s.still||!['low','man'].includes(s.o.cam))continue;await load(s);
  const o=await p.evaluate(([s,DT,A])=>{const o=[],k=Math.round(DT*30),n=Math.round(s.secs*30);for(let i=0;i<n;i++){run(s,i/30);if(i%k===0)o.push(__swings(s,i/30,A))}return o},[s,DT,A]);
  const own=o.map(v=>v.map(([cov,out,h,face,see],j)=>{const[a,u]=A[j];return 3*cov+(cov>=HALF?4:0)+4*out+(see?0:1)-.5*(face&&h>=.14?1:0)+2.5*Math.max(0,.17-Math.min(.17,h))/.17+(a>0?.3*(a/60)**2:.9*(a/30)**2)+.45*u+(s.o.cam==='man'&&a>28?9:0)}));
  // the cheapest way through: at most 4 degrees and half a step up in a tenth of a second
  let best=own[0].slice();const from=[];for(let i=1;i<own.length;i++){const nb=new Array(A.length),f=new Array(A.length);for(let x=0;x<nT;x++)for(let y=0;y<nU;y++){let m=1e9,w=0;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=nT||Y>=nU)continue;const c=best[X*nU+Y]+MOVE*Math.abs(dx)+.5*Math.abs(dy);if(c<m){m=c;w=X*nU+Y}}nb[x*nU+y]=m+own[i][x*nU+y];f[x*nU+y]=w}best=nb;from.push(f)}
  let j=best.indexOf(Math.min(...best));const way=[j];for(let i=from.length-1;i>=0;i--){j=from[i][j];way.unshift(j)}
  // smooth it, and write one value for every picture
  const n=Math.round(s.secs*30),raw=[...Array(n)].map((_,i)=>{const q=Math.min(way.length-1,i/30/DT),a=Math.floor(q),c=Math.min(way.length-1,a+1),u=q-a;return[0,1].map(k=>A[way[a]][k]+(A[way[c]][k]-A[way[a]][k])*u)}),W=13,g=[...Array(2*W+1)].map((_,i)=>Math.exp(-(((i-W)/6.5)**2)/2));
  const v=raw.map((_,i)=>[0,1].map(k=>{let a=0,c=0;for(let q=-W;q<=W;q++){a+=g[q+W]*raw[Math.max(0,Math.min(n-1,i+q))][k];c+=g[q+W]}return+(a/c).toFixed(k?3:2)}));
  if(v.some(q=>Math.abs(q[0])>.5||q[1]>.02))s.o.orb={f:s.from,v}}
 fs.writeFileSync(D+'/edit.json',JSON.stringify(E));await count('AFTER',true);
 const sw=E.segments.filter(s=>s.o?.orb).map(s=>Math.max(...s.o.orb.v.slice(1).map((q,i)=>Math.abs(q[0]-s.o.orb.v[i][0])*30)));console.log(`the camera swings in ${sw.length} shots, at ${Math.max(0,...sw).toFixed(0)} degrees a second at most`)}
await b.close();
