/**
 * THE PHOTOGRAPHS IN THE STORY (the newspaper's, Mum's phone, Len's pass, the fridge door): taken of our own people in
 * our own places, then cut and packed by photos.mjs. `cut`: [x, y, width, height] of the part we keep, as shares of the picture.
 */
const AMBER = { kit: { shirt: "#f2a516", trim: "#17181b" }, number: 39 };
export default [
  { name: "hero", set: "pitch", mood: "floodlit-night", cast: [{ id: "a", as: "you", mark: [0, 0, 22], face: 0, outfit: "kit", look: AMBER, pose: "arms-up" }],
    shots: [{ face: "a", preset: "medium", pos: [0.55, 1.35, 24.6], look: [0, 1.62, 22], lens: 30 }], cut: [0.12, 0.36, 0.76, 0.33] },
  { name: "landlord", set: "feathers", mood: "interior-warm", scene: ["grill", 6, "pub"], cast: [{ id: "a", as: "keith", mark: "behind" }], words: [{ id: "m", word: "mug" }], holds: [{ actor: "a", prop: "m", how: "cup" }],
    shots: [{ face: "a", preset: "medium", pos: [0.42, 1.45, -0.7], look: [2.1, 1.42, -0.9], lens: 34 }], cut: [0, 0.2, 1, 0.5] },
  { name: "len", set: "training-ground", mood: "overcast", cast: [{ id: "a", as: "len", mark: [0, 0, 0], face: 0, clip: "idle" }],
    shots: [{ face: "a", preset: "close", pos: [0.1, 1.62, 1.5], look: [0, 1.58, 0], lens: 50 }], cut: [0.05, 0.27, 0.9, 0.48] },
  { name: "wash", set: "carwash", mood: "overcast", scene: ["photo", 8, "carwash"], cast: [{ id: "a", as: "marv", mark: "bay", face: 18, wear: { on: [{ kind: "scarf", color: "#f0a11f", color2: "#17181b" }] }, feel: ["grin", 0.8] }], words: [{ id: "s", word: "sponge" }], holds: [{ actor: "a", prop: "s", how: "out" }],
    shots: [{ face: "a", preset: "medium", pos: [-0.35, 1.55, 5.3], look: [-1.05, 1.22, 3.05], lens: 34 }], cut: [0, 0.13, 1, 0.78] },
  { name: "school", set: "training-ground", mood: "overcast", cast: [{ id: "a", as: "boy-jamie", mark: [-0.21, 0, 0], face: 8, clip: "idle" }, { id: "b", as: "boy-marv", mark: [0.21, 0, 0.02], face: -8, clip: "idle" }],
    shots: [{ face: "a", preset: "medium", pos: [0, 1.32, 2.1], look: [0, 1.24, 0], lens: 34 }], cut: [0.12, 0.34, 0.8, 0.36] },
];
