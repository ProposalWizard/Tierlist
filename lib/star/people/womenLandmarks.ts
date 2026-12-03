/**
 * WHERE THE FACE IS ON EACH WOMAN'S BODY FILE, keyed by the file's model name. v2 (3 Dec 2026): her own
 * generated head (tools/women3d/v2), measured off her own painted picture by the bench's Faces page
 * (node scripts/bench3d/faces.mjs --files=/star/women3d/toon-w1.glb,...); the mouth's half width read by eye
 * off the same picture (the lip find caught only the middle of the lips). Measure again after a rebuild.
 */
import type { ToonFaceLandmarks } from "../style3d/toon/faceLandmarks";

export const WOMEN_FACE_LANDMARKS: Record<string, ToonFaceLandmarks> = {
  "toon-w1": {"eyes":[[-0.0343,1.5419,0.0109,0.0049],[0.034,1.541,0.0114,0.0045]],"iris":[[-0.0341,1.5422,0.007],[0.0334,1.5412,0.0066]],"eyeZ":0.0848,"browY":1.5587,"nose":[0,1.5111,0.1229],"mouth":[0.0005,1.476,0.021,0.1033],"chinY":1.44,"colors":{"white":"#f5d7cf","lid":"#ba8e75","lash":"#2a1008"}},
  "toon-w2": {"eyes":[[-0.0328,1.4994,0.0094,0.0031],[0.0314,1.4989,0.0097,0.0029]],"iris":[[-0.0329,1.4995,0.005],[0.0314,1.4993,0.0049]],"eyeZ":0.085,"browY":1.5183,"nose":[0.002,1.4689,0.1178],"mouth":[-0.0007,1.439,0.02,0.106],"chinY":1.392,"colors":{"white":"#faddcd","lid":"#c99277","lash":"#321a10"}},
  "toon-w3": {"eyes":[[-0.0428,1.306,0.0181,0.011],[0.0427,1.3062,0.0189,0.011]],"iris":[[-0.0419,1.3085,0.0124],[0.0421,1.3087,0.0122]],"eyeZ":0.0956,"browY":1.3397,"nose":[0.004,1.2696,0.1248],"mouth":[0.0001,1.24,0.026,0.1137],"chinY":1.199,"colors":{"white":"#f6f2ee","lid":"#b57046","lash":"#28170e"}},
};
