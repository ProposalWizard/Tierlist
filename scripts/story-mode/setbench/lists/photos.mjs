/**
 * THE PHOTOGRAPHS IN THE STORY (the newspaper's, Mum's phone, Len's pass, the fridge door): taken of our own people in
 * our own places, then cut and packed by photos.mjs. `cut`: [x, y, width, height] of the part we keep, as shares of the picture.
 */
const AMBER = { kit: { shirt: "#f2a516", trim: "#17181b" }, number: 39 };
export default [
  { name: "hero", set: "pitch", mood: "floodlit-night", cast: [{ id: "a", as: "you", mark: [0, 0, 22], face: 0, outfit: "kit", look: AMBER, pose: "arms-up" }],
    shots: [{ face: "a", preset: "medium", pos: [0.55, 1.35, 24.6], look: [0, 1.62, 22], lens: 30 }], cut: [0, 0.2, 1, 0.42] },
  { name: "landlord", set: "pub", mood: "interior-warm", cast: [{ id: "a", as: "keith", mark: [0, 0, 0], face: 0, clip: "idle" }], words: [{ id: "m", word: "mug" }], holds: [{ actor: "a", prop: "m", how: "cup" }],
    shots: [{ face: "a", preset: "medium", pos: [0.45, 1.5, 2.0], look: [0, 1.36, 0], lens: 35 }], cut: [0, 0.22, 1, 0.44] },
  { name: "len", set: "training-ground", mood: "overcast", cast: [{ id: "a", as: "len", mark: [0, 0, 0], face: 0, clip: "idle" }],
    shots: [{ face: "a", preset: "close", pos: [0.1, 1.62, 1.5], look: [0, 1.58, 0], lens: 50 }], cut: [0.05, 0.27, 0.9, 0.48] },
  { name: "wash", set: "driveway", mood: "overcast", cast: [{ id: "a", as: "marv", mark: [1.55, 0, 1.2], face: 40, clip: "idle" }], words: [{ id: "s", word: "sponge" }], holds: [{ actor: "a", prop: "s", how: "out" }],
    props: [{ id: "w", kind: "scarf", state: "worn" }], tracks: [{ type: "prop", prop: "w", action: "attach", actor: "a", part: "chest", at: 0, dur: 0.12 }],
    shots: [{ face: "a", preset: "medium", pos: [3.4, 1.55, 3.4], look: [1.35, 1.15, 1.1], lens: 32 }], cut: [0, 0.2, 1, 0.5] },
  { name: "school", set: "training-ground", mood: "overcast", cast: [{ id: "a", as: "boy-jamie", mark: [-0.21, 0, 0], face: 8, clip: "idle" }, { id: "b", as: "boy-marv", mark: [0.21, 0, 0.02], face: -8, clip: "idle" }],
    shots: [{ face: "a", preset: "medium", pos: [0, 1.32, 2.1], look: [0, 1.24, 0], lens: 34 }], cut: [0, 0.24, 1, 0.42] },
];
