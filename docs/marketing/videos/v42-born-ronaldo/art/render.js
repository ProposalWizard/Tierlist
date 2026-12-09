// Render many drawings in one browser. node render.js jobs.json
// job: {out, scene, o, ui:true|false, scale}. scene names live in window.SCENES (places.js/props.js) and window.UI (ui.js).
const {chromium}=require('/home/user/Tierlist/node_modules/playwright');
const fs=require('fs'); const jobs=JSON.parse(fs.readFileSync(process.argv[2]));
(async()=>{
  const b=await chromium.launch();
  const N=3, queue=[...jobs]; let done=0, fail=0;
  async function worker(){
    const ctx=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1.1});
    const p=await ctx.newPage(); p.on('pageerror',e=>console.log('PAGEERR',e.message));
    await p.goto('file://'+__dirname+'/index.html'); await p.evaluate(()=>document.fonts.ready);
    let cur=1.1;
    while(queue.length){
      const j=queue.shift(); const sc=j.scale||1.1;
      if(sc!==cur){ await p.setViewportSize({width:1920,height:1080}); }
      try{
        const ok=await p.evaluate(j=>{ const f=j.ui?window.UI[j.scene]:window.SCENES[j.scene];
          if(!f) return 'no scene '+j.scene; UID=0; document.getElementById('stage').innerHTML=f(j.o||{}); return 'ok';},j);
        if(ok!=='ok'){console.log('ERR',j.out,ok);fail++;continue;}
        await p.evaluate(()=>document.fonts.ready);
        await p.screenshot({path:j.out,omitBackground:!!j.ui,type:j.out.endsWith('.jpg')?'jpeg':'png',quality:j.out.endsWith('.jpg')?93:undefined});
        done++;
      }catch(e){console.log('ERR',j.out,e.message);fail++;}
    }
    await ctx.close();
  }
  await Promise.all(Array.from({length:N},worker));
  await b.close(); console.log('rendered',done,'failed',fail);
})();
