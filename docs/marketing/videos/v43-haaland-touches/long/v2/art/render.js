// Render figure sprites / backdrops in one headless browser (our own drawings, local files only).
// node render.js jobs.json   job: {out, kind:'fig'|'bg', who, anim, t, u, w, h} | {out, kind:'bg', name, w, h}
const {chromium}=require('/home/user/Tierlist/node_modules/playwright');
const fs=require('fs'); const jobs=JSON.parse(fs.readFileSync(process.argv[2]));
(async()=>{
  const b=await chromium.launch(); let done=0, fail=0; const queue=[...jobs];
  async function worker(){
    const ctx=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1}); const p=await ctx.newPage();
    p.on('pageerror',e=>console.log('PAGEERR',e.message));
    await p.goto('file://'+__dirname+'/index.html'); await p.evaluate(()=>document.fonts.load('800 40px Poppins'));
    while(queue.length){
      const j=queue.shift();
      try{
        await p.setViewportSize({width:j.w,height:j.h});
        const ok=await p.evaluate(j=>{
          let svg;
          if(j.kind==='fig'){ const pose=POSES[j.anim](j.t); if(j.mood) pose.mood=j.mood;
            svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${j.w}" height="${j.h}"><g transform="translate(${j.w/2} ${j.h-j.foot})">${fig(j.who,pose,j.u)}</g></svg>`; }
          else svg=SCENERY[j.name](j.w,j.h,j.o||{});
          document.getElementById('stage').innerHTML=svg; return 'ok';},j);
        if(ok!=='ok'){console.log('ERR',j.out,ok);fail++;continue;}
        await p.screenshot({path:j.out,omitBackground:j.kind==='fig',type:'png'}); done++;
      }catch(e){console.log('ERR',j.out,e.message);fail++;}
    }
    await ctx.close();
  }
  await Promise.all(Array.from({length:4},worker)); await b.close(); console.log('rendered',done,'failed',fail);
})();
