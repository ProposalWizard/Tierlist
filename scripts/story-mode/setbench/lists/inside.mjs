/** STORY MODE'S INSIDE PLACES, every one in each mood it is used in, with its people on their marks. */
const at = (id, mark, more = {}) => ({ id, as: id === "jamie" ? "you" : id, mark, clip: "idle", ...more });
const sit = (id, mark, more = {}) => at(id, mark, { clip: "sit", ...more });
export default [
  // ── the kitchen ──
  { name: "kitchen-stool", set: "kitchen", mood: "interior-warm", options: { tap: 0 },
    cast: [at("mum", "stool-back"), sit("marv", "stool"), sit("jamie", "table"), sit("dad", "chair")],
    words: [{ id: "paper", word: "newspaper", where: "open" }, { id: "bag", word: "bag", at: "put.bag" }], holds: [{ actor: "dad", prop: "paper", seated: true }],
    shots: [{ name: "wide", pos: [-1.55, 1.4, 2.62], look: [0.5, 0.94, -0.75], lens: 23 }, { name: "two", face: "marv", preset: "medium", pos: [-1.25, 1.4, 2.3], look: [-0.72, 1.14, 0.3], lens: 32 }, { name: "table", face: "dad", preset: "medium", pos: [-0.75, 1.4, 1.75], look: [0.95, 0.98, 0.1], lens: 30 }] },
];
