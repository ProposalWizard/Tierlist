// node render.cjs WORK stills 0.5,2,3   -> WORK/stills/tN.png      node render.cjs WORK frames -> WORK/out/fNNNNN.jpg
const {chromium}=require('/home/user/Tierlist/node_modules/playwright');
const fs=require('fs'),path=require('path');const W=path.resolve(process.argv[2]),mode=process.argv[3];
(async()=>{const tl=JSON.parse(fs.readFileSync(W+'/timeline.json'));
  const b=await chromium.launch({executablePath:fs.existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined,args:['--allow-file-access-from-files','--disable-dev-shm-usage']});
  const pg=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});let bad=0;
  pg.on('pageerror',e=>{bad++;console.log('ERR',e.message)});pg.on('console',m=>console.log('PAGE',m.text()));
  await pg.goto('file://'+__dirname+'/compose.html');if(process.env.SAFE)await pg.evaluate(()=>{window.SAFE=1});
  await pg.evaluate(([t,w])=>window.boot(t,'file://'+w),[tl,W]);
  if(mode==='stills'){fs.mkdirSync(W+'/stills',{recursive:true});
    for(const t of process.argv[4].split(',').map(Number)){await pg.evaluate(t=>window.render(t),t);await pg.screenshot({path:`${W}/stills/t${t.toFixed(2)}.png`})}}
  else{fs.mkdirSync(W+'/out',{recursive:true});const n=Math.round(tl.total*30);
    for(let i=0;i<n;i++){await pg.evaluate(t=>window.render(t),i/30);await pg.screenshot({type:'jpeg',quality:90,path:`${W}/out/f${String(i).padStart(5,'0')}.jpg`})}}
  await b.close();if(bad){console.log('PAGE ERRORS',bad);process.exitCode=1}})();
