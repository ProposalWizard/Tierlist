// Render many drawings in one browser. node render.js jobs.json
// job: {out, scene, o, ui:true|false, dsf}. Scenes live in window.SCENES (places.js/props.js), overlays in window.UI (ui.js).
// Backgrounds render at dsf 1.35 (2592x1458) so the compositor can push in without blurring; overlays at 1.0.
const {chromium}=require('/home/user/Tierlist/node_modules/playwright');
const fs=require('fs'); const jobs=JSON.parse(fs.readFileSync(process.argv[2]));
(async()=>{
  const b=await chromium.launch();
  const N=4; let done=0, fail=0;
  const groups={}; for(const j of jobs){ const d=j.dsf||(j.ui?1:1.35); (groups[d]=groups[d]||[]).push(j); }
  for(const [dsf,list] of Object.entries(groups)){
    const queue=[...list];
    async function worker(){
      const ctx=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:+dsf});
      const p=await ctx.newPage(); p.on('pageerror',e=>console.log('PAGEERR',e.message));
      await p.goto('file://'+__dirname+'/index.html'); await p.evaluate(()=>document.fonts.ready);
      while(queue.length){
        const j=queue.shift();
        try{
          const ok=await p.evaluate(j=>{ const f=j.ui?window.UI[j.scene]:window.SCENES[j.scene];
            if(!f) return 'no scene '+j.scene; UID=0; document.getElementById('stage').innerHTML=f(j.o||{}); return 'ok';},j);
          if(ok!=='ok'){console.log('ERR',j.out,ok);fail++;continue;}
          await p.evaluate(()=>document.fonts.ready);
          await p.screenshot({path:j.out,omitBackground:!!j.ui,type:j.out.endsWith('.jpg')?'jpeg':'png',quality:j.out.endsWith('.jpg')?92:undefined});
          done++;
        }catch(e){console.log('ERR',j.out,e.message);fail++;}
      }
      await ctx.close();
    }
    await Promise.all(Array.from({length:Math.min(N,queue.length)},worker));
  }
  await b.close(); console.log('rendered',done,'failed',fail);
})();
