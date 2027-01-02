/** Takes the 3D away, as a phone does when it runs out of room, and checks the game comes back to where it was; a second time straight after, it says so.
    node tools/toss/lose.mjs title|loading|level|map <folder for pictures> [http://localhost:3471/]   (the page from page.mjs) */
import { chromium } from "playwright";
const b=await chromium.launch({executablePath:process.env.CHROMIUM??'/opt/pw-browsers/chromium',args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
const c=await b.newContext({viewport:{width:402,height:874},deviceScaleFactor:1,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'});
const D=`${process.argv[3]}/`, URL_=process.argv[4]??'http://localhost:3471/';
const at=p=>p.evaluate(()=>{const o=document.querySelector('.mw-over');return `${o?.dataset.at} level ${o?.dataset.level} place ${o?.dataset.place??'-'} canvases ${document.querySelectorAll('.mw canvas').length} ${document.querySelector('.mw-load p')?.textContent??''}`});
const lose=p=>p.evaluate(()=>{const g=document.querySelector('.mw canvas').getContext('webgl2');g.getExtension('WEBGL_lose_context').loseContext()});
const until=(p,w,ms=50000)=>p.waitForSelector(`.mw-over[data-at="${w}"]`,{timeout:ms}).then(()=>true,()=>false);
const open=async(q,w)=>{const p=await c.newPage();p.on('pageerror',e=>console.log('  ERR',e.message));await p.addInitScript(()=>{window.__TOSS_EVERY=1});await p.goto(URL_+q);if(w)await until(p,w);return p};
const which=process.argv[2];
if(which==='title'){const p=await open('','title');console.log('before:',await at(p));await lose(p);await p.waitForTimeout(150);console.log('just after:',await at(p));await until(p,'title');await p.waitForTimeout(1500);console.log('came back:',await at(p));await p.screenshot({path:D+'back_title.png'});await lose(p);await until(p,'broken',5000);console.log('a second time:',await at(p));await p.screenshot({path:D+'twice.png'})}
if(which==='level'){const p=await open('?level=s02','play');await p.waitForTimeout(2500);await p.screenshot({path:D+'lvl_before.png'});console.log('before:',await at(p));await lose(p);await p.waitForTimeout(150);console.log('just after:',await at(p));await until(p,'play');await p.waitForTimeout(3000);console.log('came back:',await at(p));await p.screenshot({path:D+'lvl_back.png'});
 // it can still be kicked
 await p.mouse.move(201,600);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(201,600+i*25);await p.waitForTimeout(40)}await p.mouse.up();await p.waitForTimeout(600);console.log('kicked:',await p.evaluate(()=>document.querySelector('.mw-over').dataset.flying??'no'))}
if(which==='loading'){const p=await open('');await p.waitForSelector('.mw canvas');await p.waitForTimeout(700);console.log('before:',await at(p));await lose(p);console.log('title again:',await until(p,'title'),await at(p))}
if(which==='map'){const p=await open('','title');await p.click('text=Levels');await until(p,'map');await p.waitForTimeout(800);console.log('before:',await at(p));await lose(p);await p.waitForTimeout(200);await until(p,'map');await p.waitForTimeout(1500);console.log('came back:',await at(p));await p.screenshot({path:D+'map_back.png'})}
await b.close();
