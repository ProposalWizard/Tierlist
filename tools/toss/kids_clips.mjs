/**
 * The few moves the two kids of Home for Tea need, cut out of the shared motion-capture file (public/star/anims3d/mocap.glb).
 *   node tools/toss/kids_clips.mjs public/star/anims3d/mocap.glb public/mind-the-window/street/kids.json
 */
import fs from "fs";
import path from "path"; const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"../..")+"/";
globalThis.self=globalThis; 
const T=await import(root+"node_modules/three/build/three.module.js"); const {GLTFLoader}=await import(root+"node_modules/three/examples/jsm/loaders/GLTFLoader.js"); const {MeshoptDecoder}=await import(root+"node_modules/three/examples/jsm/libs/meshopt_decoder.module.js"); await MeshoptDecoder.ready;
const load=f=>new Promise((ok,no)=>{const b=fs.readFileSync(f);const l=new GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);l.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",ok,no)});
const g=await load(process.argv[2]); 
const want={run:"run",dribble:"dribble_run",kick:"kick_r",idle:"idle_relaxed",fist:"celebrate_fist",sad:"frustrated",pump:"celebrate_pump"}, B=["Hips","Spine02","Spine01","Spine","neck","Head","LeftShoulder","LeftArm","LeftForeArm","LeftHand","RightShoulder","RightArm","RightForeArm","RightHand","LeftUpLeg","LeftLeg","LeftFoot","LeftToeBase","RightUpLeg","RightLeg","RightFoot","RightToeBase"],out={bones:B,clips:{}};
for(const [k,n] of Object.entries(want)){const c=g.animations.find(a=>a.name===n),F=Math.round(c.duration*(c.duration>1?20:30)),a=new Int16Array((F+1)*(B.length*4+3));let p=0;const q=new T.Quaternion();const I=B.map(b=>{const t=c.tracks.find(t=>t.name===b+".quaternion");return t&&t.createInterpolant()}),H=c.tracks.find(t=>t.name==="Hips.position").createInterpolant();
 for(let f=0;f<=F;f++){const t=c.duration*f/F;for(const i of I){const v=i?i.evaluate(t):[0,0,0,1];for(let j=0;j<4;j++)a[p++]=Math.round(v[j]*32000)}const v=H.evaluate(t);a[p++]=Math.round(v[0]*100);a[p++]=Math.round(v[1]*100);a[p++]=Math.round(v[2]*100)}
 out.clips[k]={secs:+c.duration.toFixed(4),frames:F,d:Buffer.from(a.buffer).toString("base64")}}
fs.writeFileSync(process.argv[3],JSON.stringify(out));console.log(fs.statSync(process.argv[3]).size);
