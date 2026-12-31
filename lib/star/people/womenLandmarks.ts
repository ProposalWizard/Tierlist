/**
 * WHERE THE FACE IS ON EACH WOMAN'S BODY FILE, keyed by the file's model name. v2 (3 Dec 2026): her own
 * generated head (tools/women3d/v2), measured off her own painted picture by the bench's Faces page
 * (node scripts/bench3d/faces.mjs --files=/star/women3d/toon-w1.glb,...). Read by eye off the same picture
 * where the find slipped: every mouth's half width and lip line (the find caught only the middle of the
 * lips), w1's right eye (it caught the eye shadow), w2's eyes, irises and brow line (it caught a lid and a shadow). Measured again
 * after the last bodies (w2's short crop, 3 Dec 2026); measure again after any rebuild.
 */
import type { ToonFaceLandmarks } from "../style3d/toon/faceLandmarks";

import { NEW_WOMEN } from "./newWomenFaces";

export const WOMEN_FACE_LANDMARKS: Record<string, ToonFaceLandmarks> = {
  "toon-w1": {"eyes":[[-0.0352,1.5431,0.0109,0.0045],[0.0358,1.5431,0.0109,0.0045]],"iris":[[-0.0341,1.5438,0.0063],[0.0361,1.5438,0.0063]],"eyeZ":0.0783,"browY":1.5663,"nose":[0,1.5112,0.1088],"mouth":[0,1.481,0.026,0.0896],"chinY":1.4428,"colors":{"white":"#f1d6c9","lid":"#ce8f6e","lash":"#402917"}},
  "toon-w2": {"eyes":[[-0.0328,1.5279,0.012,0.0042],[0.0296,1.5279,0.012,0.0042]],"iris":[[-0.0329,1.5279,0.0055],[0.0296,1.5279,0.0055]],"eyeZ":0.0971,"browY":1.551,"nose":[-0.002,1.5015,0.1369],"mouth":[-0.0016,1.4715,0.027,0.1245],"chinY":1.4191,"colors":{"white":"#f3ccc3","lid":"#e49e7a","lash":"#4f2c20"}},
  "toon-w3": {"eyes":[[-0.05,1.3576,0.0194,0.0117],[0.0378,1.3578,0.0191,0.0115]],"iris":[[-0.0494,1.3593,0.0136],[0.0371,1.3593,0.0135]],"eyeZ":0.0887,"browY":1.3931,"nose":[-0.004,1.3162,0.1157],"mouth":[-0.005,1.287,0.028,0.1111],"chinY":1.2451,"colors":{"white":"#faf6ef","lid":"#bb784a","lash":"#2a1308"}},
  ...Object.fromEntries(Object.entries(NEW_WOMEN).map(([k, w]) => [`toon-${k}`, w.face])),
};
