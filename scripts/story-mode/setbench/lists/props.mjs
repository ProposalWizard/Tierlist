/** THE PROP SHEET: every one of the story's hand-held things, close, on a wooden board, as the story's own close camera sees it. */
const W = (word, where, more = {}) => ({ word, where, ...more });
export const THINGS = [
  W("teamsheet"), W("teamsheet", "folded"), W("sheet"), W("newspaper"), W("notebook"), W("notebook", "page"), W("folder"), W("folder", "open"),
  W("paper"), W("paper", "down"), W("paper", "new"), W("paper", "marv"), W("letter"), W("letter", "back"), W("letter", "envelope"), W("drawing"), W("note"), W("note", "draw"), W("clipboard"),
  W("boots"), W("boots", "tape"), W("boots", "new"), W("boot"), W("box"), W("box", "shut"), W("bag"), W("trainers"), W("shirt"), W("shirt", "foot"), W("coat"),
  W("chips"), W("chips", "half"), W("chips", "open"), W("flask"), W("cup"), W("mug"), W("grill"), W("orange"),
  W("phone", "chat"), W("phone", "call"), W("phone", "video"), W("phone", "result"), W("phone", "photo"), W("phone", "bag"), W("bag", "freezer"),
  W("stapler"), W("lozenge"), W("lozenges"), W("scissors"), W("sponge"), W("bucket"), W("hose"), W("pen"), W("pen", "good"), W("scarf"), W("pillow"), W("remote"), W("pass"), W("ball"),
  W("mug", "foot"), W("mug", "sponge"), W("bag", "city"), W("paper", "ellis"), W("sausage"), W("beermat"), W("beermat", "four"), W("phone", "marv"), W("phone", "howmuch"),
];
/** Things that hang or stand on a wall: held up in the air over the board. */
const UP = { sheet: 0.6, drawing: 0.6, "bag@freezer": 0.6, shirt: 1.2, "shirt@foot": 1.2, coat: 0.8, sausage: 0.1 };
const PER = 10;
export default Array.from({ length: Math.ceil(THINGS.length / PER) }, (_, k) => {
  const some = THINGS.slice(k * PER, k * PER + PER);
  return {
    name: `props${k + 1}`, set: "training-ground", mood: "overcast", things: some, board: [PER * 0.75, 0.76, 0, PER * 1.5 + 6, 3],
    // (the page turns a word of the script into the prop itself)
    words: some.map((t, i) => ({ id: `p${i}`, word: t.word, where: t.where, at: [i * 1.5, 0.76 + (UP[`${t.word}${t.where ? `@${t.where}` : ""}`] ?? 0), 0] })),
    shots: some.map((t, i) => ({ name: `${t.word}${t.where ? `-${t.where}` : ""}`, close: t.word, where: t.where, prop: `p${i}` })),
  };
});
