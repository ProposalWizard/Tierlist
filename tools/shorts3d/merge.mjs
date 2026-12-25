// merge.mjs out.glb body.glb anim1.glb anim2.glb ... : plain (uncompressed, PNG) body with every clip put onto its own bones by name
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dequantize,textureCompress,prune} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import sharp from 'sharp';import draco from 'draco3dgltf';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder,'draco3d.decoder':await draco.createDecoderModule()});
const [out,body,...an]=process.argv.slice(2);const D=await io.read(body);await D.transform(dequantize(),textureCompress({encoder:sharp,targetFormat:'png'}));
for(const e of D.getRoot().listExtensionsUsed()) if(/meshopt|webp|draco|quant/i.test(e.extensionName)) e.dispose();
const N=new Map(D.getRoot().listNodes().map(n=>[n.getName(),n]));const buf=D.getRoot().listBuffers()[0];let k=0,miss=new Set();
for(const p of an){const A=await io.read(p);for(const c of A.getRoot().listAnimations()){const nm=(process.env.PREFIX==='1'?p.split('/').pop().replace('.glb','')+':':'')+c.getName();const a=D.createAnimation(nm);
 for(const ch of c.listChannels()){const t=ch.getTargetNode();const n=t&&N.get(t.getName());if(!n){t&&miss.add(t.getName());continue}const s=ch.getSampler();const cp=x=>D.createAccessor().setType(x.getType()).setArray(Float32Array.from((()=>{const o=[];const e=[];for(let i=0;i<x.getCount();i++){x.getElement(i,e);o.push(...e)}return o})())).setBuffer(buf);
  const S=D.createAnimationSampler().setInput(cp(s.getInput())).setOutput(cp(s.getOutput())).setInterpolation(s.getInterpolation());a.addSampler(S).addChannel(D.createAnimationChannel().setTargetNode(n).setTargetPath(ch.getTargetPath()).setSampler(S))}k++}}
await io.write(out,D);console.log(out,'clips',k,'bones not found',[...miss].slice(0,8));
