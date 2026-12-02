// v17c render (v21b: SAFE=1 draws the FACT-KIB-019 safe box on every frame, for the debug sheet). WORK holds engine.html, assets/, timeline.json, mix.wav.
// node render.cjs WORK stills 0.5,2,3.1     -> WORK/stills/t0.50.png ...
// node render.cjs WORK frames A B           -> WORK/frames/fNNNNN.jpg for frames A..B-1 (one page per 250-frame chunk, FACT-KIB-008)
// then: ffmpeg -framerate 30 -i WORK/frames/f%05d.jpg -i WORK/mix.wav ... (see script.md)
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require('/home/user/Tierlist/node_modules/playwright')}})();
const fs=require('fs'),path=require('path');const V=path.resolve(process.argv[2]),mode=process.argv[3];
(async()=>{const tl=JSON.parse(fs.readFileSync(V+'/timeline.json'));
  const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  let bad=0;pg.on('pageerror',e=>{bad++;console.log('ERR',e.message)});pg.on('console',m=>console.log('PAGE',m.text()));
  await pg.goto('file://'+V+'/engine.html');if(process.env.SAFE)await pg.evaluate(()=>{window.SAFE=1});console.log('images',await pg.evaluate(t=>window.boot(t),tl));
  if(mode==='stills'){fs.mkdirSync(V+'/stills',{recursive:true});
    for(const t of process.argv[4].split(',').map(Number)){await pg.evaluate(t=>window.render(t),t);await pg.screenshot({path:`${V}/stills/t${t.toFixed(2)}.png`})}}
  else{fs.mkdirSync(V+'/frames',{recursive:true});const a=+process.argv[4],z=Math.min(+process.argv[5],Math.ceil(tl.total*30));
    for(let i=a;i<z;i++){await pg.evaluate(t=>window.render(t),i/30);await pg.screenshot({type:'jpeg',quality:92,path:`${V}/frames/f${String(i).padStart(5,'0')}.jpg`})}}
  await b.close();if(bad){console.log('PAGE ERRORS',bad);process.exitCode=1}})();
