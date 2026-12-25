/** THE PROPS IN PEOPLE'S HANDS: who holds what in the story, standing (hold1..), then sitting (sat1..). `--with` another builder's hands to see those. */
const H = (as, word, where, how) => ({ as, word, where, how });
const STAND = [
  H("marv", "shirt"), H("marv", "boots", "tape"), H("marv", "chips"), H("you", "ball"), H("cass", "phone", "video"), H("ellis", "folder"),
  H("marv", "clipboard"), H("len", "notebook"), H("marv", "box"), H("vic", "lozenge"), H("dad", "newspaper"), H("dad", "teamsheet"),
  H("you", "letter", "back"), H("vic", "paper"), H("len", "flask"), H("marv", "cup"), H("mum", "scissors"), H("marv", "sponge"),
  H("marv", "bucket"), H("marv", "hose"), H("marv", "bag", "shut"), H("dad", "scarf"), H("mum", "mug"), H("mum", "pillow"),
];
const SAT = [
  H("dad", "newspaper", "open"), H("marv", "chips", "half"), H("you", "folder", "open"), H("marv", "box"), H("mum", "phone", "photo"), H("dad", "remote"),
  H("vic", "paper"), H("marv", "boots", "new"), H("you", "ball"), H("nicky", "mug"), H("len", "notebook", "page"), H("marv", "letter", "envelope"),
];
const PER = 6;
const groups = (list, name, seated) => Array.from({ length: Math.ceil(list.length / PER) }, (_, k) => {
  const some = list.slice(k * PER, k * PER + PER), X = (i) => (i - 2.5) * 2.4;
  return {
    name: `${name}${k + 1}`, set: "training-ground", mood: "overcast",
    cast: some.map((h, i) => ({ id: `a${i}`, as: h.as, mark: [X(i), 0, 0], face: 0, clip: seated ? "sit" : "idle" })),
    words: some.map((h, i) => ({ id: `p${i}`, word: h.word, where: h.where })),
    holds: some.map((h, i) => ({ actor: `a${i}`, prop: `p${i}`, how: h.how, seated })),
    shots: some.map((h, i) => {
      const low = ["bucket", "bag"].includes(h.word) ? 0.32 : 0, y = seated ? 0.92 : 1.26;
      return { name: `${h.word}${h.where ? `-${h.where}` : ""}`, face: `a${i}`, preset: "medium", pos: [X(i) + 0.62, y + 0.24 - low, 1.75 + low * 2], look: [X(i), y - low, 0.12], lens: 40 };
    }),
  };
});
/** The ones that need looking at again after a change. */
const AGAIN = [H("dad", "newspaper", "open"), H("mum", "pillow"), H("vic", "lozenge"), H("marv", "clipboard"), H("marv", "box"), H("dad", "newspaper")];
const SATAGAIN = [H("dad", "newspaper", "open"), H("you", "folder", "open"), H("marv", "box"), H("mum", "scissors"), H("len", "notebook", "page"), H("vic", "paper")];
export default [...groups(AGAIN, "again", false), ...groups(SATAGAIN, "satagain", true), ...groups(STAND, "hold", false), ...groups(SAT, "sat", true)];
