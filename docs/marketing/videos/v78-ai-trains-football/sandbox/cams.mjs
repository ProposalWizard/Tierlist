// node cams.mjs <cut dir> [--old] [--dry]   every low shot can be filmed looking left or looking right. This tries both, without drawing, and takes the one that shows the FACE of the man with the ball
// (as long as he, the ball and the goal are in the picture just as well). Writes the choice into edit.json, and prints how often a face can be seen. --old: how it was before (always looking right, nobody turns round after a goal)
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..');const {chromium}=createRequire(ROOT+'/')('playwright');
const D=path.resolve(process.argv[2]),old=process.argv.includes('--old'),E=JSON.parse(fs.readFileSync(D+'/edit.json'));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:E.size[0],height:E.size[1]}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+D+'/film.html');await p.waitForFunction(()=>window.ready);if(old)await p.evaluate(()=>__turn(false));
const S=E.segments.filter(s=>s.kind==='play'&&s.match&&['low','near','watch','man','close'].includes(s.o?.cam)&&s.stare==null&&!(s.card&&!s.lite)&&s.rise==null);
// parts of one stretch of play stay on one side: a new side only after a kick-off or a new match
// a match of the final is filmed from one side only, so that you always know who plays which way
const G=[];for(const s of S){const q=G[G.length-1],l=q&&q[q.length-1];if(l&&l.match===s.match&&(s.match.startsWith('final_')&&s.o.cam===l.o.cam||l.goal==null&&Math.abs(s.from-l.to)<=2))q.push(s);else G.push([s])}
let cur='',R=[],flips=0;
for(const g of G){if(cur!==g[0].match){await p.evaluate(m=>load(m),JSON.parse(fs.readFileSync(`${D}/${g[0].match}.json`)));cur=g[0].match}
 const see=async(s,flip)=>p.evaluate(([s,flip])=>{const o=[],q={...s,o:{...s.o,flip}},T=s.goal!=null?(s.goal-s.from)/30/(s.speed||1):-1;for(let t=0;t<s.secs-.01;t+=.15)o.push(__see(q,t));const at=T>=0?__see(q,T+.05):null;return{o,at}},[s,flip]);
 const sum=l=>{const o=l.flatMap(q=>q.o),n=Math.max(1,o.length),w=o.map((q,i)=>1);return{size:o.reduce((a,q)=>a+Math.min(q.h,.3),0)/n,face:o.filter(q=>q.face&&q.h>=.14).length/n,good:o.filter(q=>q.in&&!q.hid&&q.ball&&q.h>=.14).length/n,goal:l.some(q=>q.at)?l.filter(q=>q.at).every(q=>q.at.ball)?1:0:1}};
 let pick=false;if(!old&&g.every(s=>s.o.cam==='low'&&!s.lock)){const A=[],B=[];for(const s of g){A.push(await see(s,false));B.push(await see(s,true))}const a=sum(A),c=sum(B);const pt=q=>q.face+q.good+.6*q.goal+2.5*q.size;pick=pt(c)>pt(a)+.03;
  if(process.argv.includes('--say'))console.log(g[0].id,'right',Object.values(a).map(v=>v.toFixed(2)).join(' '),' left',Object.values(c).map(v=>v.toFixed(2)).join(' '),pick?'LEFT':'')}
 for(const s of g){if(!old){delete s.o.flip;if(pick){s.o.flip=true;flips++}}const r=(await see(s,!!s.o.flip)).o;R.push({s,r})}}
await b.close();if(!old&&!process.argv.includes('--dry'))fs.writeFileSync(D+'/edit.json',JSON.stringify(E));
const near=R.filter(({r})=>r.filter(q=>q.h>=.15).length>=r.length*.5),T=near.reduce((a,{r})=>a+r.length,0),pc=(a,b)=>Math.round(100*a/Math.max(1,b))+'%',sec=f=>near.filter(({r})=>r.filter(f).length*.15>=Math.min(1,r.length*.15*.5)).length;
console.log(`${old?'BEFORE':'NOW'}  ${near.length} near shots of ${R.length}, ${(T*.15).toFixed(0)} s. The face of the man with the ball (or the man it is about) can be seen in ${pc(sec(q=>q.face),near.length)} of the near shots (for a second or more), ${pc(near.reduce((a,{r})=>a+r.filter(q=>q.face).length,0),T)} of the time. Any face: ${pc(sec(q=>q.any>0),near.length)} of the shots, ${pc(near.reduce((a,{r})=>a+r.filter(q=>q.any>0).length,0),T)} of the time. Looking left: ${flips}`);
const lost=R.filter(({s})=>s.goal!=null).map(({s,r})=>({s,ok:r.filter(q=>q.cel>=0&&q.cel<.4).every(q=>q.ball)})),bad=lost.filter(q=>!q.ok);console.log(`goals: ${lost.length}, the ball is in the picture when it goes in: ${lost.length-bad.length}`+(bad.length?`  (not in shots ${bad.map(q=>q.s.id).join(', ')})`:''));
