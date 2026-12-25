/** STORY MODE'S INSIDE PLACES, every one in each mood it is used in, with its people on their marks. */
const at = (id, mark, more = {}) => ({ id, as: id === "jamie" ? "you" : id, mark, clip: "idle", ...more });
const sit = (id, mark, more = {}) => at(id, mark, { clip: "sit", ...more });
export default [
  // ── the kitchen ──
  { name: "kitchen-stool", set: "kitchen", mood: "interior-warm", options: { tap: 0 },
    cast: [at("mum", "stool-back"), sit("marv", "stool"), sit("jamie", "table"), sit("dad", "chair")],
    words: [{ id: "paper", word: "newspaper", where: "open" }, { id: "bag", word: "bag", at: "put.bag" }], holds: [{ actor: "dad", prop: "paper", seated: true }],
    shots: [{ name: "wide", pos: [-0.1, 1.62, 3.75], look: [-0.04, 1.02, 0], lens: 25 }, { name: "two", face: "marv", preset: "medium", pos: [-0.35, 1.42, 2.35], look: [-0.66, 1.12, 0.2], lens: 34 }, { name: "table", face: "dad", preset: "medium", pos: [-0.62, 1.5, 1.55], look: [0.86, 0.98, 0.1], lens: 30 }] },
];
