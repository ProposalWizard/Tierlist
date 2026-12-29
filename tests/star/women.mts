/**
 * WOMEN IN 3D (job M): her look is fixed by her id, follows her heritage (RUL-3D-010), her body follows
 * her age, every file she needs is on disk, and every story role that had no 3D body is now a woman's role.
 *   npx tsx tests/star/women.mts
 */
import fs from "node:fs";
import path from "node:path";
import { womanLook, castWomen, isWomanRole, womanBodyFor, WOMAN_ROLES, WOMAN_HAIRS, WOMAN_HAIR_INFO, WOMAN_BODIES, WOMAN_FILES, WOMAN_HEIGHT, womanHairFile, OLDER_WOMAN_FROM, type WomanRole } from "../../lib/star/people/women";
import { WOMEN_FACE_LANDMARKS } from "../../lib/star/people/womenLandmarks";
import { allowedOwnHair, allowedOwnColour } from "../../lib/star/people/allowedLooks";
import { SKIN_TONES } from "../../lib/star/playerIdentity";
import { HERITAGE } from "../../lib/star/people/presets";
import { NO_3D_BODY } from "../../lib/star/life/talk3d";
import { FACE_LIMITS } from "../../lib/star/style3d/toon/faceId";

let fails = 0;
const ok = (c: unknown, what: string) => { if (!c) { fails++; console.log("FAIL", what); } };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");

// the same id, the same woman
const a = womanLook("fam:mum#karen", "mum", { age: 49 }), b = womanLook("fam:mum#karen", "mum", { age: 49 });
ok(JSON.stringify(a) === JSON.stringify(b), "the same id gives the same woman");

// every role, many women: heritage rules, age, body, clothes, files
const roles = Object.keys(WOMAN_ROLES) as WomanRole[];
const seen = { bodies: new Set<string>(), hairs: new Set<string>(), heritages: new Set<string>() };
for (const role of roles) {
  for (let i = 0; i < 120; i++) {
    const l = womanLook(`${role}-${i}`, role, { club: i % 2 ? "Arsenal" : undefined });
    const R = WOMAN_ROLES[role], sk = SKIN_TONES.findIndex((t) => t.id === l.skinId);
    ok(l.age >= R.age[0] && l.age <= R.age[1], `${role} ${i}: age ${l.age} in ${R.age}`);
    ok(l.woman === womanBodyFor(l.id, l.age, sk), `${role} ${i}: body by age`);
    ok((l.woman === "w3") === (l.age < 13), `${role} ${i}: ${l.woman} at ${l.age}: a child's face on a woman, or the other way round`);
    ok(l.woman !== "w2" || l.age >= OLDER_WOMAN_FROM, `${role} ${i}: the older woman's body at ${l.age}`);
    // (one change in her grown life, to the older woman at 58: the only head whose haircut is clean in grey, RUL-3D-026)
    ok(womanBodyFor(l.id, OLDER_WOMAN_FROM - 1, sk) === womanBodyFor(l.id, 20, sk) && womanBodyFor(l.id, OLDER_WOMAN_FROM, sk) === womanBodyFor(l.id, 85, sk), `${role} ${i}: one body to 57, one from 58 on`);
    // (only hair that is part of her head, or that sits inside its hairline)
    ok(allowedOwnHair(l.woman, l.womanHair) === l.womanHair && allowedOwnColour(l.woman, l.hairColour) === l.hairColour, `${role} ${i}: ${l.womanHair} on ${l.woman}`);
    const H = HERITAGE[l.heritage];
    ok(H.hair.includes(l.hairId), `${role} ${i}: hair colour of her heritage`);
    const tex = WOMAN_HAIR_INFO[l.womanHair].textures;
    ok(H.textures.some((t) => tex.includes(t)), `${role} ${i}: ${l.womanHair} suits a ${l.heritage} hair texture`);
    if (tex.every((t) => t === "coily")) ok(H.textures.includes("coily"), `${role} ${i}: coily-only style on coily hair`);
    ok(l.faceId.beardStyle === "none" && l.faceId.beardCheek === 0, `${role} ${i}: no beard`);
    ok(l.faceId.browT >= FACE_LIMITS.browT[0] && l.faceId.browT <= FACE_LIMITS.browT[1] && l.faceId.lipUp <= FACE_LIMITS.lipUp[1] && l.faceId.eyeUp <= FACE_LIMITS.eyeUp[1], `${role} ${i}: face inside FACE_LIMITS`);
    if (role === "canteen") ok(!!l.tabard, `canteen ${i}: a tabard`);
    if (role === "physio") ok(l.cloth === "polo", `physio ${i}: a polo`);
    if (l.outfitW === "coat") ok(l.cloth === "suit" && !!l.scarf, `${role} ${i}: a coat and a scarf`);
    seen.bodies.add(l.woman); seen.hairs.add(l.womanHair); seen.heritages.add(l.heritage);
  }
}
ok(seen.bodies.size === 3, `the woman's, the older woman's and the girl's body used (${[...seen.bodies]})`);
ok(seen.heritages.size >= 6, `heritages spread (${seen.heritages.size})`);
// (was 10 and more of the laid-on hairstyles, until they were ruled out: RUL-3D-026. More as new sculpted ones go in)
ok(seen.hairs.size === 4, `hairstyles spread (${seen.hairs.size} of ${WOMAN_HAIRS.length})`);

// every file on disk, every face measured
for (const body of WOMAN_BODIES) {
  ok(fs.existsSync(path.join(ROOT, "public", WOMAN_FILES[body])), `body file ${WOMAN_FILES[body]}`);
  ok(!!WOMEN_FACE_LANDMARKS[`toon-${body}`], `face spots for toon-${body}`);
  for (const hair of WOMAN_HAIRS) ok(fs.existsSync(path.join(ROOT, "public", womanHairFile(hair, body))), `hair file ${womanHairFile(hair, body)}`);
  const h = WOMAN_HEIGHT[body];
  ok(h > 1.45 && h < 1.75 && h < 1.83, `${body}: height ${h} m (a real woman's or girl's, under the men's 1.83: RUL-3D-006)`);
}
// the hair builds: nothing into her head
for (const body of WOMAN_BODIES) {
  const st = JSON.parse(fs.readFileSync(path.join(ROOT, `tools/women3d/hair-${body}.json`), "utf8")) as Record<string, { crossing: number; leastMm: number }>;
  for (const hair of WOMAN_HAIRS) if (hair !== "own") ok(st[hair] && st[hair].crossing === 0 && st[hair].leastMm > 0, `${body} ${hair}: hair clear of her head (${JSON.stringify(st[hair])})`);
}

// every story role that had no 3D body is a woman's role now
for (const r of NO_3D_BODY) ok(isWomanRole(r), `story role ${r} is a woman's role`);

// a scene's women differ
const eight = castWomen(roles.slice(0, 8).map((role, i) => ({ id: `scene-${i}`, role })));
ok(new Set(eight.map((l) => `${l.woman}|${l.womanHair}|${l.clothColours.top}|${l.hairId}`)).size === eight.length, "castWomen: no two alike");

console.log(fails ? `women: ${fails} failed` : `women OK: ${roles.length} roles x 120, ${seen.hairs.size} hairstyles, ${seen.heritages.size} heritages, ${seen.bodies.size} bodies, ${WOMAN_HAIRS.length * 3} hair files`);
process.exit(fails ? 1 : 0);
