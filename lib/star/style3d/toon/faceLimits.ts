/**
 * THE FACE'S LIMITS, on their own.
 * Numbers only, no imports: the career's first screen reads them (barber.ts, people/age.ts), and it must not load the 3D
 * people to do so (that added 107 KB to the first download, 25 Dec 2026; scripts/size-guard.mjs). faceId.ts passes them on.
 */

/** Nothing leaves these (RUL-3D-010: never caricature). The mould's are on the summed shape. */
export const FACE_LIMITS = {
  eyeW: [0.0158, 0.021], eyeUp: [0.0054, 0.0114], eyeLow: [0.0038, 0.0076], eyeTilt: [-0.19, 0.25], eyeGap: [-0.0052, 0.0056], eyeDy: [-0.003, 0.003],
  irisR: [0.0066, 0.0088], browH: [0.0145, 0.0285], browT: [0.003, 0.0088], browArch: [0, 0.0068], browTilt: [-0.0105, 0.0065], browLen: [1.9, 2.5],
  mouthW: [0.88, 1.14], lipUp: [0.0026, 0.0066], lipLow: [0.004, 0.0086],
  shape: {
    // (25 Dec 2026: about half as wide again. At the old limits two bald men could not be told apart by their outline)
    jawW: [-0.1, 0.045], chinLen: [-0.007, 0.011], chinW: [-0.2, 0.24], chinZ: [-0.0045, 0.006], cheek: [-0.005, 0.012], full: [-0.0036, 0.004], noseW: [-0.36, 0.55], noseLen: [-0.007, 0.01],
    noseBridge: [-0.005, 0.0095], noseTip: [-0.0022, 0.006], faceLen: [-0.012, 0.018], browRidge: [-0.002, 0.0062], lips: [-0.3, 0.5], faceW: [-0.12, 0.07], taper: [-0.08, 0.19],
    skullW: [-0.13, 0.14], skullH: [-0.12, 0.13], skullD: [-0.11, 0.11], ear: [-0.26, 0.34], earOut: [-0.3, 0.4], earTilt: [-0.12, 0.34], earY: [-0.006, 0.006],
    foreSlope: [-0.009, 0.026], topIn: [-0.11, 0.2], crown: [-0.009, 0.011], occiput: [-0.014, 0.018], neckW: [-0.11, 0.12],
  },
} as const;
