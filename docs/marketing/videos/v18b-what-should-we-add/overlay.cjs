// node overlay.cjs WORK A B -> WORK/ov/oNNNNN.png (transparent) for output frames A..B-1, from WORK/plan.json
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require('/home/user/Tierlist/node_modules/playwright')}})();
const fs=require('fs'),path=require('path');const V=path.resolve(process.argv[2]);
(async()=>{const P=JSON.parse(fs.readFileSync(V+'/plan.json'));const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
  pg.on('pageerror',e=>console.log('ERR',e.message));await pg.goto('file://'+V+'/overlay.html');await pg.evaluate(p=>window.boot(p),P.overlay);fs.mkdirSync(V+'/ov',{recursive:true});
  for(let i=+process.argv[3];i<+process.argv[4];i++){await pg.evaluate(t=>window.render(t),i/30);await pg.screenshot({path:`${V}/ov/o${String(i).padStart(5,'0')}.png`,omitBackground:true})}
  await b.close()})();
