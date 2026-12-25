import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { dequantize, textureCompress, unweld } from "@gltf-transform/functions"; import { MeshoptDecoder } from "meshoptimizer"; import sharp from "sharp"; import draco3d from "draco3dgltf"; import path from "node:path";
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "draco3d.decoder": await draco3d.createDecoderModule() });
const [, , out, ...files] = process.argv;
for (const f of files) { const d = await io.read(f); await d.transform(dequantize()); 
  for (const t of d.getRoot().listTextures()) { t.setImage(await sharp(Buffer.from(t.getImage())).png().toBuffer()); t.setMimeType("image/png"); }
  for (const e of d.getRoot().listExtensionsUsed()) if (/meshopt|quantiz|webp|draco/i.test(e.extensionName)) e.dispose();
  await io.write(path.join(out, path.basename(f)), d); console.log(path.basename(f), d.getRoot().listAnimations().length); }
