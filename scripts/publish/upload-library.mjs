import { readFileSync, statSync, existsSync, writeFileSync, unlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
// SPACE=kib puts the video in the team's Cloudflare library; football (default) and content go in Mikey's own storage.
const site="https://knowitball.co.uk", headers={"Content-Type":"application/json","x-publish-agent":process.env.PUBLISH_AGENT_TOKEN};
const list=JSON.parse(readFileSync(process.argv[2],"utf8")), out=process.argv[3];
const done=existsSync(out)?JSON.parse(readFileSync(out,"utf8")):{};
for (const [id,path] of list){ if(done[id]) continue;
  const size=statSync(path).size; const name=id+"-"+path.split("/").pop();
  const r=await fetch(site+"/api/admin/publish/upload",{method:"POST",headers,body:JSON.stringify({name,size,space:process.env.SPACE||"football"})}); const up=await r.json();
  if(!r.ok){console.log("FAIL",id,up.error);continue}
  const put=await fetch(up.url,{method:"PUT",body:readFileSync(path),headers:{"content-length":String(size)}});
  if(!put.ok){console.log("PUTFAIL",id,put.status);continue}
  done[id]=up.key; writeFileSync(out,JSON.stringify(done,null,1)); console.log("ok",id,(size/1e6).toFixed(1)+"MB");
  // The cover picture (a still from 0.5 s, 360 px wide) goes in beside the video, made with ffmpeg when it is installed.
  try{ const jpg="/tmp/cover-"+id+".jpg"; const f=spawnSync("ffmpeg",["-loglevel","error","-y","-ss","0.5","-i",path,"-frames:v","1","-vf","scale=360:-2","-q:v","4",jpg]);
    if(f.status===0&&existsSync(jpg)){ const buf=readFileSync(jpg); unlinkSync(jpg);
      const c=await (await fetch(site+"/api/admin/publish/upload",{method:"POST",headers,body:JSON.stringify({cover_for:up.key,size:buf.length,space:process.env.SPACE||"football"})})).json();
      if(c.url){ const pc=await fetch(c.url,{method:"PUT",body:buf,headers:{"content-length":String(buf.length)}}); console.log(pc.ok?"  cover ok":"  cover failed "+pc.status) } else console.log("  cover not accepted:",c.error) }
  }catch(e){ console.log("  cover skipped:",e.message) }
}
console.log("total",Object.keys(done).length);
