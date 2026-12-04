/**
 * WHERE THE FACE IS ON EACH KID'S BODY FILE, keyed by the file's model name (3 Dec 2026, tools/kids3d): measured
 * off his own painted picture by the bench's Faces page (node scripts/bench3d/faces.mjs
 * --files=/star/kids3d/toon-k1.glb,/star/kids3d/toon-k2.glb), checked by eye on its marked picture (eyes, irises,
 * brows and mouth on the painted ones). Measure again after any rebuild.
 */
import type { ToonFaceLandmarks } from "../style3d/toon/faceLandmarks";

export const KIDS_FACE_LANDMARKS: Record<string, ToonFaceLandmarks> = {
  "toon-k1": {"eyes":[[-0.0437,1.3745,0.0174,0.0099],[0.0432,1.3746,0.0176,0.0098]],"iris":[[-0.0429,1.3761,0.0107],[0.0424,1.3766,0.0106]],"eyeZ":0.0945,"browY":1.4041,"nose":[-0.002,1.3345,0.1267],"mouth":[0.0032,1.3051,0.0101,0.109],"chinY":1.2651,"colors":{"white":"#faf8f2","lid":"#e3a07e","lash":"#4f2d1b"}},
  "toon-k2": {"eyes":[[-0.0411,1.6048,0.0165,0.0088],[0.0412,1.6049,0.0164,0.0086]],"iris":[[-0.0399,1.6053,0.0109],[0.0394,1.606,0.0104]],"eyeZ":0.0816,"browY":1.634,"nose":[0.002,1.5579,0.1179],"mouth":[-0.0011,1.5263,0.009,0.0998],"chinY":1.4833,"colors":{"white":"#f9f1e9","lid":"#c2896a","lash":"#31190f"}},
};
