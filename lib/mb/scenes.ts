/**
 * lib/mb/scenes.ts: what each of the 64 levels looks like (30 Dec 2026).
 * Mikey: "the biggest thing right now is probably still the designs". Before this a whole world shared one view, one ground
 * and one light. Now every level is its own place: its own three layers behind, its own ground, sky, light, clouds and plants.
 * The rules, creatures, sound and music still go by the level's `theme`; only the look goes by its scene.
 * The pictures come from tools/mb/art (world1.py to world8.py and grounds.py).
 */
import { GRAINY } from "./clay";
export type Scene = { name: string; room: boolean; /** top, middle, horizon */ sky: [string, string, string]; fog: string; sun: string; /** the colour of its clouds, or none */ cloud: string; /** place:picture, how often */ plants: [string, number][] };
const S = (name: string, room: 0 | 1, a: string, b: string, c: string, fog: string, sun: string, cloud: string, plants: string): Scene => ({ name, room: !!room, sky: [a, b, c], fog, sun, cloud, plants: plants.split(",").map((p) => { const [f, n] = p.split(" "); return [f, Number(n)]; }) });
/** By level id. */
export const SCENES: Record<number, Scene> = {
  16: S("pods", 0, "#3f8fd8", "#8cc4ec", "#dcecf0", "#b8daf0", "#fff4dc", "#ffffff", "set:daisies 3,set:bush 2,set:grass 2"),
  17: S("lawn", 0, "#5aa4dc", "#a4d0ec", "#e8f0ec", "#c4e0ee", "#fff6e0", "#ffffff", "set:daisies 3,set:bush 2,set:bluebells 1.5"),
  18: S("under", 1, "#1c1418", "#2c2024", "#4a3834", "#3a3038", "#ffdcae", "", "set:browncaps 3,set:rocks 2,set:fern 1"),
  19: S("beanpole", 0, "#3a86d8", "#7ebaea", "#d4e8f4", "#a8d0ec", "#fff4dc", "#ffffff", "set:grass 2,set:fern 2,set:poppies 1"),
  20: S("wheat", 0, "#4a5668", "#7c8490", "#c0ac90", "#a89a88", "#ffd498", "#8a8c94", "set:wheat 3,set:sunflower 2,set:drybush 1"),
  21: S("pond", 0, "#6cb0c0", "#a4d0cc", "#dceadc", "#a8d0cc", "#fff2d8", "#f0f8f0", "set:cattails 3,set:fern 2,set:bluebells 1"),
  22: S("heap", 1, "#24443c", "#3a6656", "#6a9a80", "#4f8876", "#fff2cc", "", "set:mushrooms 3,set:fern 2,set:rocks 1"),
  23: S("potshed", 1, "#1e1410", "#34241c", "#5a4030", "#5a4034", "#ffd8a4", "", "set:pots 3,set:crates 2,set:candles 1"),
  24: S("shore", 0, "#3a3844", "#7a5c5c", "#d89468", "#8a6a62", "#ffd0a0", "#6a5a60", "set:ashrocks 3,set:thorns 1"),
  25: S("terrace", 0, "#86b0c4", "#b4ccd0", "#e4e4d8", "#c8d4d0", "#fff0d8", "#f4f8f4", "set:rocks 2,set:drybush 2"),
  26: S("canyon", 0, "#4a90cc", "#94bcd4", "#ecd4b8", "#d0b8a4", "#ffe4bc", "#fff4e4", "set:redrocks 3,set:drybush 2"),
  27: S("gorge", 0, "#6a4438", "#b0704a", "#f0b878", "#b8805a", "#ffb878", "#b08064", "set:ashrocks 2,set:drybush 1.5,set:thorns 1"),
  28: S("shaft", 1, "#161c28", "#262e40", "#3a4660", "#3a4460", "#e8e4ff", "", "set:greyrocks 2,set:tealgems 2"),
  29: S("darkgem", 1, "#0c0a18", "#161428", "#2a2444", "#1a1a30", "#b8c4ff", "", "set:pinkgems 3,set:tealgems 2.5"),
  30: S("islets", 0, "#28342f", "#5a6050", "#d08a58", "#4a5a50", "#ffc89a", "#4a5450", "set:ashrocks 3,set:thorns 2"),
  31: S("summit", 0, "#5a5a94", "#b88498", "#ffc49c", "#b08a98", "#ffb890", "#f4c4b4", "set:redrocks 2,set:emberbush 1.5,set:urn 1"),
  32: S("beach", 0, "#2a92d8", "#7cc8ec", "#dcf2f0", "#b8e0ee", "#fff2d4", "#ffffff", "set:palm 2,set:shells 2,set:grass 1"),
  33: S("lagoon", 0, "#4cacc8", "#98d4cc", "#e4f0dc", "#a0d4c4", "#fff6dc", "#ffffff", "set:palm 2,set:hibiscus 2.5,set:fern 2"),
  34: S("coralcave", 1, "#0c3450", "#14506e", "#2a86a4", "#1f6a90", "#d8f4ff", "", "set:coral 3,set:kelp 3,set:shells 1"),
  35: S("chalk", 0, "#7ea8cc", "#b0cade", "#e4ecee", "#c4d4e0", "#fff8ec", "#ffffff", "set:daisies 3,set:grass 2,set:bluebells 1"),
  36: S("wreck", 1, "#081c20", "#103238", "#1c4a50", "#1c4a50", "#c8f0d8", "", "set:kelp 3,set:barrel 2,set:crates 1"),
  37: S("river", 0, "#5ab0c4", "#a4d4c8", "#ecf0d4", "#b0d4b4", "#fff0c8", "#ffffff", "set:cattails 2,set:fern 2,set:daisies 2"),
  38: S("gale", 0, "#141c2a", "#2c3a50", "#566a80", "#3a4a60", "#b8c8e8", "#4a5a70", "set:greyrocks 3,set:grass 1"),
  39: S("shellhall", 1, "#3a4a4c", "#5c6e6c", "#8a9c94", "#7a8a88", "#ffecc8", "", "set:shells 2,set:coral 2,set:urn 1.5"),
  40: S("firwood", 0, "#5a94d0", "#a0c4e4", "#eaf0f6", "#bcd0e8", "#fff4e0", "#ffffff", "set:pine 4,set:snowrocks 2"),
  41: S("frozen", 0, "#5e92cc", "#a8c8e6", "#f4e8e0", "#c0d4ea", "#ffe8cc", "#ffffff", "set:snowdrops 3,set:snowrocks 2,set:pine 1"),
  42: S("icicles_", 1, "#0e2438", "#1c3c58", "#345878", "#345878", "#e4f0ff", "", "set:icegems 3,set:snowrocks 1"),
  43: S("alps", 0, "#4a68b0", "#b498c4", "#ffc4b0", "#c0a8c4", "#ffb8a0", "#f8ccc8", "set:pine 2,set:snowrocks 2"),
  44: S("village", 0, "#5c78b8", "#b8a8c8", "#ffd4ac", "#c4b8cc", "#ffcf94", "#fae0d4", "set:snowman 1.5,set:pine 3,set:barrel 1"),
  45: S("aurora", 0, "#0c1a38", "#1c3c5c", "#3a7c84", "#2a4468", "#b8d0ff", "", "set:tealgems 2,set:icegems 2,set:snowrocks 1"),
  46: S("whiteout", 0, "#74808e", "#9ca8b6", "#c4ccd6", "#9ca8b8", "#e8ecf4", "#b4bcc8", "set:pine 3,set:snowrocks 2"),
  47: S("palace", 1, "#101c30", "#1c3050", "#2c4468", "#2c4468", "#e8f0ff", "", "set:icegems 2,set:urn 1.5"),
  48: S("lane", 0, "#1a1e44", "#3c3c6c", "#9a6880", "#3a3f6a", "#ffdcb0", "#3c3c68", "set:lamppost 3,set:barrel 1,set:balloons 1"),
  49: S("bigwheel", 0, "#4a4a8c", "#b87c98", "#ffba90", "#b88a9a", "#ffb088", "#e8b0ac", "set:balloons 2,set:bush 1,set:poppies 2"),
  50: S("bigtop", 1, "#28101a", "#4a2030", "#6a3444", "#5a2a38", "#ffe0b8", "", "set:tent_drum 2,set:juggle 2,set:balloons 1"),
  51: S("dodgems", 1, "#141e2c", "#22344a", "#34465a", "#34465a", "#e8e8ff", "", "set:lamppost 2,set:balloons 1.5"),
  52: S("mirrors", 1, "#120e22", "#201a36", "#2c2444", "#2c2444", "#f0e0ff", "", "set:juggle 2,set:urn 2"),
  53: S("ramparts", 0, "#5a5c9c", "#c88c94", "#ffc48c", "#d09a88", "#ffa870", "#f4c0a8", "set:poppies 2,set:redrocks 1,set:urn 1"),
  54: S("coaster", 0, "#101636", "#2a3260", "#6a5a90", "#34406a", "#ffdcb0", "#30386a", "set:lamppost 2,set:balloons 2,set:crates 1"),
  55: S("ringside", 1, "#1a0a12", "#301420", "#4a2030", "#3a1824", "#ffd8a0", "", "set:tent_drum 2,set:juggle 2,set:torch 1"),
  56: S("yard", 0, "#7aa4bc", "#b4c8cc", "#e8e0cc", "#c0c8c4", "#fff0d8", "#f8f4ea", "set:barrel 2,set:cogs 2,set:valve 1.5"),
  57: S("assembly", 1, "#6a5e54", "#8c7e70", "#a89a88", "#a89a88", "#ffeccc", "", "set:crates 2,set:cogs 2,set:valve 1"),
  58: S("sewer", 1, "#0e1e1a", "#182e28", "#28483e", "#1c3430", "#d8f0d0", "", "set:valve 2,set:fern 1.5,set:browncaps 2"),
  59: S("clocks", 0, "#86aac8", "#c0ccd0", "#f8ead0", "#d4ccc0", "#ffe0b0", "#fffaf0", "set:cogs 3,set:lamppost 1"),
  60: S("smithy", 1, "#0e1014", "#181c22", "#2a2826", "#20242c", "#ffd0a0", "", "set:barrel 2,set:crates 1,set:torch 1.5"),
  61: S("boilers", 1, "#241412", "#3a2220", "#5a3428", "#4a2c26", "#ffdcb0", "", "set:kettle 1.5,set:valve 2.5,set:barrel 1"),
  62: S("harbour", 0, "#3e4c64", "#8a8490", "#e4a888", "#8a8490", "#ffb890", "#a89ca0", "set:crates 3,set:barrel 3"),
  63: S("ironhall", 1, "#101216", "#1c2026", "#2e3036", "#262a32", "#ffe0b8", "", "set:valve 2,set:cogs 2"),
  64: S("sugar", 0, "#7cb4e4", "#c4d4ec", "#fae8ec", "#e0d4e0", "#fff0dc", "#ffffff", "set:cupcake 2,set:gumdrops 2,set:lollies 2"),
  65: S("wafers", 0, "#7c7cb8", "#e0a8a8", "#ffd4a0", "#ecc0a0", "#ffc890", "#fce0cc", "set:gumdrops 2,set:cherries 1.5"),
  66: S("trufflecave", 1, "#1a0c0e", "#2c181a", "#3a2024", "#3a2024", "#ffe4c8", "", "set:browncaps 2,set:cherries 1,set:candles 1.5"),
  67: S("chocriver", 0, "#6cb4cc", "#b0d8cc", "#f0ecdc", "#b4d0bc", "#fff4dc", "#ffffff", "set:lollies 2,set:daisies 1.5,set:gumdrops 1"),
  68: S("bakery", 1, "#8a7460", "#a89078", "#c0a890", "#c0a890", "#ffecd0", "", "set:cupcake 2.5,set:crates 1,set:pots 1"),
  69: S("gelato", 0, "#5cace0", "#a8d4ec", "#e8f6f4", "#c0dce8", "#fffaf0", "#ffffff", "set:cherries 2,set:lollies 1.5"),
  70: S("candles_", 0, "#1c1638", "#443a68", "#a86a90", "#443a68", "#ffd8b8", "#4c4070", "set:candles 3,set:cupcake 1.5"),
  71: S("icing", 1, "#4c2e3a", "#6c4452", "#8a5a68", "#8a5a68", "#ffe8d8", "", "set:cupcake 2,set:cherries 1,set:candles 1"),
  72: S("spine", 0, "#3c305c", "#94587a", "#f48c74", "#94607a", "#ff9a78", "#b87888", "set:bones 2,set:thorns 2,set:emberbush 1"),
  73: S("graves", 0, "#3e5c58", "#7a9a88", "#c4d8bc", "#7a9a88", "#e0f0d0", "#a8c0ac", "set:bones 2.5,set:greyrocks 1.5,set:browncaps 1"),
  74: S("lavahall", 1, "#100a0e", "#1e1218", "#3a1a1c", "#2a1a22", "#ffc090", "", "set:torch 2,set:ashrocks 2"),
  75: S("burning", 0, "#4c2428", "#a04c38", "#ffa458", "#a8604c", "#ffa870", "#8c5048", "set:emberbush 2,set:ashrocks 2,set:thorns 1"),
  76: S("armoury_", 1, "#121118", "#1e1c26", "#2a2834", "#2a2834", "#ffd8a8", "", "set:knight 2.5,set:torch 2"),
  77: S("nightwing", 1, "#0a0e20", "#141a32", "#1c2440", "#1c2440", "#c0d0ff", "", "set:urn 2,set:candles 2"),
  78: S("nightclimb", 0, "#0c1230", "#26305c", "#6470a0", "#34406c", "#c8d4ff", "#4a5684", "set:torch 2,set:greyrocks 2,set:urn 1"),
  79: S("throne", 1, "#120a10", "#1e1018", "#2c1a24", "#2c1a24", "#ffd8a0", "", "set:knight 2,set:urn 1,set:torch 2"),
};
/** A try-out, 30 Dec 2026: `?clean` in the address shows two places in the clean look (tools/mb/art/smooth.py). Off for everybody else. */
export const CLEAN = typeof location !== "undefined" && new URLSearchParams(location.search).has("clean");
if (CLEAN) { GRAINY.value = 0; SCENES[16] = S("pods_c", 0, "#4db4ff", "#86d0ff", "#d4f2ff", "#c4ecff", "#fff6dc", "#ffffff", "set_c:daisies 3,set_c:tulips 2,set_c:bush 2"); SCENES[24] = S("shore_c", 0, "#4a3c8c", "#a8508c", "#ffa468", "#dc7078", "#ffd0a0", "#d880a8", "set_c:embers 2,set_c:rocks 2"); }
export const BY_NAME: Record<string, Scene> = Object.fromEntries(Object.values(SCENES).map((s) => [s.name, s]));
/** What a level's pictures go by: its own place, or its theme if it is one of the old levels. */
export const seen = (lv: { id: number; theme: string }) => SCENES[lv.id]?.name ?? lv.theme;
