// node render.mjs <cut dir> [--from n --to n]   reads edit.json, writes seg/*.mp4 (kept: a stopped render carries on) and list.txt. mix.py puts them together with the sound. --silent: also one silent.mp4
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import crypto from 'crypto';import {spawn,execFileSync} from 'child_process';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..');const {chromium}=createRequire(ROOT+'/')('playwright');
const D=path.resolve(process.argv[2]),E=JSON.parse(fs.readFileSync(D+'/edit.json')),FPS=E.fps;fs.mkdirSync(D+'/seg',{recursive:true});
const md5=x=>crypto.createHash('md5').update(x).digest('hex').slice(0,12),look=md5(fs.readFileSync(D+'/film.html')),sums={};const sum=f=>sums[f]??=md5(fs.readFileSync(`${D}/${f}.json`));
let b,p,cur,curW;const open=async()=>{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-vsync']});p=await b.newPage({viewport:{width:E.size[0],height:E.size[1]}});p.on('pageerror',e=>{console.log('ERR',e.message);process.exitCode=1});await p.goto('file://'+D+'/film.html');await p.waitForFunction(()=>window.ready);if(E.kits)await p.evaluate(k=>kits(...k),E.kits);cur=curW=''};
const list=[],keep=new Set();let n=0,t0=Date.now(),drawn=0,left=0;const name=s=>md5(JSON.stringify([s,E.kits,E.size,look,s.match?sum(s.match):0,(s.matches||[]).map(sum),s.wall?sum(s.wall):0]));
for(const s of E.segments)if(!fs.existsSync(`${D}/seg/${name({...s,id:0})}.mp4`))left+=Math.round(s.secs*FPS);console.log('frames to draw:',left);
for(const s of E.segments){const h=name({...s,id:0}),f=`${D}/seg/${h}.mp4`;list.push(`file '${f}'`);keep.add(h+'.mp4');n++;if(fs.existsSync(f))continue;if(!p)await open();
 if(s.matches){await p.evaluate(m=>loadRow(m),s.matches.map(q=>JSON.parse(fs.readFileSync(`${D}/${q}.json`))));cur=''}
 if(s.match&&cur!==s.match){await p.evaluate(m=>load(m),JSON.parse(fs.readFileSync(`${D}/${s.match}.json`)));cur=s.match}
 if(s.wall&&curW!==s.wall){await p.evaluate(m=>loadWall(m),JSON.parse(fs.readFileSync(`${D}/${s.wall}.json`)));curW=s.wall}
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-c:v','libx264','-threads','1','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-r',FPS,'-video_track_timescale','15360',f+'.part.mp4'],{stdio:['pipe','inherit','inherit']});
 const N=Math.round(s.secs*FPS);await p.evaluate(s=>{window.__s=s},{...s,id:n+':'+h});
 for(let i=0;i<N;i++){await p.evaluate(t=>run(window.__s,t),i/FPS);const j=await p.screenshot({type:'jpeg',quality:92});drawn++;if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));fs.renameSync(f+'.part.mp4',f);left-=N;const ms=(Date.now()-t0)/drawn;console.log(`${n}/${E.segments.length}  ${ms.toFixed(0)} ms a frame, about ${(left*ms/60000).toFixed(0)} min left`)}
if(b)await b.close();if(process.argv.includes('--clean'))for(const f of fs.readdirSync(D+'/seg'))if(!keep.has(f))fs.unlinkSync(D+'/seg/'+f);
fs.writeFileSync(D+'/list.txt',list.join('\n'));if(process.argv.includes('--silent'))execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',D+'/list.txt','-c','copy',D+'/silent.mp4']);console.log('all shots done');
