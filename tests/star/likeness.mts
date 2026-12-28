/**
 * A FOOTBALLER'S LIKENESS → HIS STYLE A LOOK (lib/star/people/likeness.ts, 17 Dec 2026): the four words
 * (skinTone, hairColour, hairStyle, facialHair) give the same man every time, a style only on a hair texture it
 * suits, a beard only on a head with one modelled in, modelled hair only when the caller can load it, and the real
 * match's seeded men (playerLook.ts) only on the heads it loads.
 */
import { likenessLook, seededLikeness, skinIndexOf, hairColourOf } from "../../lib/star/people/likeness";
import { playerLookFor } from "../../lib/star/playerLook";
import { HEAD_BEARD } from "../../lib/star/people/presets";
import { TOON_PLAYER_HEADS } from "../../lib/star/style3d/toon/bodies";
import { toonHairFits, TOON_HAIR_INFO } from "../../lib/star/style3d/toon/hairStyles";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// 1. words, letters and hexes all land
check(skinIndexOf("dark") === 7 && skinIndexOf("K") === 7 && skinIndexOf("porcelain") === 0 && skinIndexOf("nonsense") === 3, "skin words");
check(hairColourOf("bk").hex === hairColourOf("black").hex && hairColourOf("dy-blonde").hex === hairColourOf("blond").hex, "hair words");

const STYLES = ["bald", "shaved", "buzz", "short", "crew", "quiff", "slick", "fringe", "curly", "curly-short", "afro", "high-top", "twists", "locs", "long-locs",
  "twists-or-dreads", "braids", "cornrows", "waves", "long", "bun", "ponytail", "man-bun", "bun-or-ponytail", "mullet", "receding", "thinning"];
const SKINS = ["porcelain", "fair", "light", "tan", "olive", "brown", "deep", "dark"];
const FACES = ["none", "stubble", "beard", "goatee", "moustache"];
let n = 0;
for (const hairStyle of STYLES) for (const skinTone of SKINS) for (const facialHair of FACES) for (const meshes of [false, true]) {
  const id = `t${n++}`;
  const lk = { skinTone, hairColour: "brown", hairStyle, facialHair };
  const a = likenessLook(lk, id, { meshes, shapes: meshes }), b = likenessLook(lk, id, { meshes, shapes: meshes });
  check(JSON.stringify(a) === JSON.stringify(b), `same words, same man (${id})`);
  // 2. modelled hair only when the caller can load it, on a head it fits, on a texture it suits
  if (!meshes) check(a.hairMesh === null, `no modelled hair without meshes (${hairStyle})`);
  if (a.hairMesh) { check(toonHairFits(a.head), `${a.hairMesh} on ${a.head}`); check(TOON_HAIR_INFO[a.hairMesh].textures.includes(a.texture) || a.hairMesh === "curlyTop", `${a.hairMesh} on ${a.texture} hair`); }
  if (!meshes) check(!["h7", "h8", "h9"].includes(a.head), "re-shaped heads only when asked");
  // 3. no quiff, bun or fringe head on coily hair
  if (a.texture === "coily") check(!["h2", "h4", "h5"].includes(a.head), `coily hair on ${a.head} (${hairStyle}, ${skinTone})`);
  // 4. a beard is a modelled one; without one the face is stubble at most
  if (a.beard === "beard") check(!!HEAD_BEARD[a.head] && (a.hairCut.beard ?? 0) < 0.5, `beard on ${a.head}`);
  if (facialHair === "none" && HEAD_BEARD[a.head]) check(a.hairCut.beard === 1, `clean-shaven on ${a.head}`);
  // 5. nobody is bald, shaved or painted (RUL-3D-026): the words get the nearest sculpted head
  check(!a.hairCut.scalp && !a.hairCut.stubble && !a.hairCut.pattern && !a.hairMesh, `${hairStyle}: a sculpted head as it is`);
}
// 6. the real match's seeded men: the heads it loads, no modelled hair, and coily hair never on a quiff/bun/fringe
const heads = new Set<string>();
for (let i = 0; i < 600; i++) {
  const l = playerLookFor({ id: `sp_${i}`, position: ["GK", "CB", "W", "ST", undefined][i % 5] });
  heads.add(l.head);
  check(TOON_PLAYER_HEADS.includes(l.head), `seeded head ${l.head}`);
  const s = seededLikeness(`sp_${i}`);
  if (skinIndexOf(s.skinTone) >= 6) check(!["h2", "h4", "h5"].includes(l.head), `dark-skinned seeded man on ${l.head}`);
}
check(heads.size >= 5, `seeded variety: ${heads.size} heads`);

if (problems.length) { console.error(`FAIL likeness: ${problems.length}\n  ` + [...new Set(problems)].slice(0, 20).join("\n  ")); process.exit(1); }
console.log(`likeness: ok (${n} looks, ${heads.size} seeded heads)`);
