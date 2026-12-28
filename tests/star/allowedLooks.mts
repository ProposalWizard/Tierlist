/**
 * NOBODY LOOKS LIKE THAT (RUL-3D-026; Harry, 28 Dec 2026: "there should NEVER be people like this").
 * Every route that makes a person is walked, 5,000 people of every role and age and more, and each must be on the one list
 * (lib/star/people/allowedLooks.ts): a sculpted head as it is, its own beard on or off, no shaved scalp, no paint, no separate
 * hairstyle on a man; on a woman or a kid only what the list names. And the same id is always given the same look.
 */
import * as A from "../../lib/star/people/allowedLooks";
import { ALL_PRESETS, personLook, presetLook, castScene, type PersonLookResult } from "../../lib/star/people/presets";
import { womanLook, WOMAN_ROLES, type WomanLookResult, type WomanRole } from "../../lib/star/people/women";
import { kidLook, type KidLookResult } from "../../lib/star/people/kids";
import { TOON_ALL_HEADS, TOON_PLAYER_HEADS, TOON_SUIT_HEADS, toonHeadFor, toonHairFor, toonGreyHairFor, resolveToonHead, yourToonHead, setToonYou, toonYou } from "../../lib/star/style3d/toon/bodies";
import { playerLookFor } from "../../lib/star/playerLook";
import { likenessLook } from "../../lib/star/people/likeness";
import * as B from "../../lib/star/barber";
import { castMember, CAST_IDS } from "../../lib/star/storyMode/cast";
import { familyLook } from "../../lib/star/life/family";
import { storyPersonLook } from "../../lib/star/storyPeople";
import { headshotLookFor } from "../../lib/star/headshot3d/look";
import { SAMPLE_MENU_CAREERS, sampleMenuCareer } from "../../lib/star/menu/sampleCareers";
import { SKIN_TONES } from "../../lib/star/playerIdentity";
import { managerLook } from "../../lib/star/managerFace";
import type { CareerState } from "../../lib/star/types";

let n = 0; const bad: string[] = [];
const ok = (yes: unknown, what: string) => { n++; if (!yes) bad.push(what); };
type Cut = { scalp: number; beard: number; stubble: number; pattern?: number };
const HEAD_AGE_SLACK = 0;

/** One man against the list. */
function man(where: string, L: { head: string; hairMesh?: unknown; cut?: Cut; hairCut?: Cut; age?: number; outfit?: string; hair?: string; beard?: unknown; dress?: { hair?: string; hairMesh?: unknown; hairCut?: Cut } }) {
  const r = A.ALLOWED_HEADS[L.head as keyof typeof A.ALLOWED_HEADS], c = L.cut ?? L.hairCut ?? L.dress?.hairCut;
  ok(r, `${where}: head ${L.head} is not on the list`);
  if (!r) return;
  ok(!L.hairMesh && !L.dress?.hairMesh, `${where}: hair laid on (${L.hairMesh ?? L.dress?.hairMesh})`);
  if (c) {
    ok(c.scalp === 0 && c.stubble === 0 && !c.pattern, `${where}: bald, shaved or painted (${JSON.stringify(c)})`);
    ok(c.beard === 0 || r.beard.length === 2, `${where}: a beard painted out on ${L.head}`);
    const beard = r.beard.length === 2 ? c.beard < 0.5 : r.beard[0] === "own";
    if (L.age !== undefined) ok(!beard || L.age >= A.BEARD_FROM_AGE, `${where}: a full beard at ${L.age}`);
  }
  if (L.age !== undefined) ok(L.age >= r.from - HEAD_AGE_SLACK && L.age <= r.to, `${where}: ${L.head} at ${L.age}`);
  if (r.suit) ok(L.outfit !== "kit", `${where}: a suit head in a kit`);
  const hair = L.dress?.hair ?? L.hair;
  if (hair && r.maxGrey !== undefined) ok(A.allowedHair(L.head as never, hair, 0).hair === hair, `${where}: ${L.head} with ${hair} hair`);
}
const own = (where: string, L: WomanLookResult | KidLookResult) => {
  const body = "kid" in L ? L.kid : (L as WomanLookResult).woman, hair = "kid" in L ? L.kidHair : (L as WomanLookResult).womanHair;
  ok(A.allowedOwnHair(body, hair) === hair, `${where}: ${hair} on ${body}`);
  ok(A.allowedOwnColour(body, L.hairColour) === L.hairColour, `${where}: ${L.hairColour} hair on ${body}`);
};

// ── 5,000 people of every role and age ──
const ROLES = ["player", "manager", "staff", "agent", "journalist", "fan"] as const;
const heads = new Map<string, number>();
for (let i = 0; i < 5000; i++) {
  const role = ROLES[i % ROLES.length], age = role === "player" ? 16 + (i % 25) : 16 + (i % 55), id = `walk-${i}`;
  const L = personLook(id, role, { age, club: "Everton" });
  man(`${role} ${id} (${age})`, L);
  heads.set(L.head, (heads.get(L.head) ?? 0) + 1);
  if (i % 10 === 0) ok(JSON.stringify(L) === JSON.stringify(personLook(id, role, { age, club: "Everton" })), `${id}: another look the second time`);
  if (i % 5 === 0) man(`${role} ${id} (no age)`, personLook(id, role, {}));
}
ok([...TOON_PLAYER_HEADS, ...TOON_SUIT_HEADS].filter(A.isAllowedHead).every((h) => heads.get(h)), `every allowed head is used (${[...heads]})`);
// ── every preset, as written and seeded; a scene's cast ──
for (const p of ALL_PRESETS) { man(`preset ${p.id}`, presetLook(p, p.id, p.roles[0], { exact: true })); for (let i = 0; i < 6; i++) man(`preset ${p.id} #${i}`, personLook(`p-${i}`, p.roles[0], { preset: p.id })); }
for (let s = 0; s < 40; s++) for (const L of castScene(["manager", "staff", "player", "player", "agent", "fan"].map((role, i) => ({ id: `s${s}-${i}`, role: role as never })))) man(`scene ${s} ${L.id}`, L);
for (const k of ["Arteta", "Guardiola", "Slot", "Howe", "Nobody Known", "Smith", "Jones"]) for (let i = 0; i < 20; i++) man(`known manager ${k}`, personLook(`${k}-${i}`, "manager", { known: { ...managerLook(k), grey: (i % 11) / 10 } }) as PersonLookResult);
// ── the squad, the match and headshots ──
const POS = ["GK", "RB", "CB", "LB", "CDM", "CM", "CAM", "LW", "RW", "ST", undefined];
for (let i = 0; i < 3000; i++) {
  const l = playerLookFor({ id: `sp-${i}`, position: POS[i % POS.length], skin: i % 3 ? undefined : SKIN_TONES[i % SKIN_TONES.length].hex });
  man(`player look ${i}`, { ...l, outfit: "kit" });
  const h = headshotLookFor({ id: `sp-${i}`, position: POS[i % POS.length], kit: { shirt: "#aa0000", trim: "#ffffff" } });
  const [scalp, beard, stubble, pattern] = (h.cut ?? "0,0,0,0").split(",").map(Number);
  man(`headshot ${i}`, { head: h.head, cut: { scalp, beard, stubble, pattern }, outfit: "kit" });
}
// ── what a words-only likeness asks for ──
for (const hair of ["bald", "shaved", "buzz", "fade", "short afro", "afro", "locs", "long locs", "braids", "cornrows", "waves", "twists", "high top", "man bun", "mullet", "receding", "thinning", "curly", "long", "short", ""])
  for (const facialHair of ["none", "stubble", "beard", "goatee", "moustache"]) for (const skin of ["pale", "tan", "deep"]) for (const meshes of [true, false])
    man(`likeness ${hair}/${facialHair}/${skin}`, { ...likenessLook({ hair, facialHair, skin, hairStyle: hair, beard: facialHair, hairColour: "black" } as never, `lk-${hair}`, { meshes, shapes: meshes }), outfit: "kit" });
// ── the seeded pools and a saved head ──
for (let i = 0; i < 2000; i++) for (const suit of [false, true]) {
  const h = toonHeadFor(`t-${i}`, suit);
  ok(suit ? A.isAllowedHead(h) : TOON_PLAYER_HEADS.includes(h), `seeded head ${h}`);
  if (suit) ok(A.allowedHair(h, toonGreyHairFor(`t-${i}`), 0.1).hair === toonGreyHairFor(`t-${i}`), `seeded suit hair t-${i}`); else ok(!!toonHairFor(`t-${i}`), "hair");
}
for (const h of [...TOON_ALL_HEADS, "nope", undefined, 7]) for (const t of SKIN_TONES) {
  const got = resolveToonHead(h, t.id);
  ok(A.isAllowedHead(got) && got === resolveToonHead(h, t.id), `a saved ${h} on ${t.id} gives ${got}`);
  if (TOON_PLAYER_HEADS.includes(h as never)) ok(got === h, `a saved ${h} stays`);
  setToonYou({ head: h as never, skin: t.hex }); ok(A.isAllowedHead(toonYou().head), `you, saved as ${h}`);
}
for (const hairStyle of ["buzz", "long", "short", undefined]) for (let i = 0; i < 60; i++) ok(TOON_PLAYER_HEADS.includes(yourToonHead({ hairStyle, firstName: `F${i}`, lastName: "L", startYear: 2027, skinTone: SKIN_TONES[i % SKIN_TONES.length].id })), `an old save's ${hairStyle}`);
// ── every barber choice, old saves included ──
for (const head of TOON_PLAYER_HEADS) for (const style of B.STYLE_IDS) for (const t of B.TEXTURES) for (let beard = 0; beard <= 4; beard++) for (const weeks of [0, 3, 8, 30]) {
  man(`barber ${style}/${t}/${beard} on ${head}`, { ...B.hairLook3d(style, beard, head, { texture: t, hairWeeks: weeks, beardWeeks: weeks, week: 40 }), hairMesh: (B.hairLook3d(style, beard, head, { texture: t }) as { mesh?: unknown }).mesh, outfit: "kit" });
  const save = { season: 2, week: 20, player: { age: 24, skinTone: "deep" }, hair: `${style}.${{ straight: "s", wavy: "w", curly: "c", coily: "k" }[t]}.${beard}.${40 - weeks}.${40 - weeks}` } as unknown as CareerState;
  const now = B.yourHairLook3d(save, head);
  man(`save ${save.hair} on ${head}`, { ...now, hairMesh: (now as { mesh?: unknown }).mesh, outfit: "kit" });
}
for (const t of B.TEXTURES) ok(B.stylesFor(t).length >= 1 && B.stylesFor(t).every((s) => B.OFFERED.has(s)), `the barber's list for ${t} hair`);
// ── the story, your family, the menu ──
for (const id of CAST_IDS) { const L = castMember(id, { id: "x", place: "rec", chapter: 3, flags: {} } as never).look.people as PersonLookResult; if ("woman" in L) own(`story ${id}`, L as unknown as WomanLookResult); else man(`story ${id}`, L); }
for (const who of ["dad", "brother"]) for (const t of SKIN_TONES) for (const hair of ["#17110d", "#d7b26a", "#865036", "#2255ff"]) man(`your ${who}`, familyLook(who, t.hex, hair)!.people as PersonLookResult);
for (const s of SAMPLE_MENU_CAREERS) { const c = sampleMenuCareer(s.id); if (!c) continue; ok(A.isAllowedHead((c.player as { head3d?: string }).head3d as never), `menu sample ${s.id}`); ok(B.OFFERED.has(B.hairState(c, yourToonHead(c.player as never)).style) && (c.hair ?? "").startsWith("own"), `menu sample ${s.id}'s haircut`);
  for (const who of ["gaffer", "chairman", "agent", "manager"]) { const L = storyPersonLook(c, who as never)?.look; if (L) man(`${who} in ${s.id}`, { head: L.head, hair: L.hair }); } }
// ── women and kids ──
for (const role of Object.keys(WOMAN_ROLES) as WomanRole[]) for (let i = 0; i < 150; i++) own(`${role} ${i}`, womanLook(`w-${role}-${i}`, role, i % 2 ? { age: 14 + (i % 70) } : {}));
for (let i = 0; i < 600; i++) own(`kid ${i}`, kidLook(`k-${i}`, undefined, { club: "Everton" }) as never);

// (and the list itself says no)
for (const h of ["h3", "h7", "h8", "h9", "m1"] as const) ok(!A.isAllowedHead(h), `${h} is banned`);
for (const h of ["afro", "braids", "bobW", "longLoose", "twists", "crew"]) ok(A.allowedOwnHair("w1", h) === "own", `${h} is banned`);

if (bad.length) { console.error(`allowedLooks: ${bad.length} of ${n} failed`); const seen = new Set<string>(); for (const b of bad) { const k = b.replace(/\d+/g, "#"); if (!seen.has(k) && seen.size < 40) { seen.add(k); console.error("  " + b); } } process.exit(1); }
console.log(`allowedLooks OK: ${n} checks; heads of 5,000: ${[...heads].map(([h, c]) => `${h} ${(c / 50).toFixed(0)}%`).join(", ")}`);
