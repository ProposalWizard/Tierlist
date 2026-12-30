/** The age layer (lib/star/people/age.ts, RUL-3D-016): the same person at every age; a boy of 16 is not a man of 30. */
import { AGE_ROOM, ageLook, beardForAge, beardStepCap, greyAt } from "../../lib/star/people/age";
import { faceIdFor, FACE_LIMITS, BEARD_STYLES } from "../../lib/star/style3d/toon/faceId";
import { hairNow, yourHairLook3d } from "../../lib/star/barber";

let bad = 0;
const ok = (c: boolean, t: string) => { console.log(`${c ? "  ✓" : "  ✗"} ${t}`); if (!c) bad++; };
const ids = Array.from({ length: 600 }, (_, i) => `man-${i}`);
const at = (id: string, age?: number, woman = false) => faceIdFor(id, "white", { skin: "#e0ac86", hair: "#3a2415", age, beard: "full", role: "player", woman });

ok(ids.every((id) => JSON.stringify(at(id, 24)) === JSON.stringify(at(id, 24))), "the same id and age, the same face");
ok(ids.every((id) => { const a = at(id, 16), b = at(id, 34); return a.iris === b.iris && a.eyeShape === b.eyeShape && a.browStyle === b.browStyle && a.faceBuild === b.faceBuild && a.freckles === b.freckles && a.mole === b.mole && a.shape.skullW === b.shape.skullW && a.shape.foreSlope === b.shape.foreSlope && a.shape.earTilt === b.shape.earTilt; }), "16 and 34: the same skull, eyes, brows' style, ears, freckles");
ok(ids.every((id) => { let was = -1; for (let y = 15; y <= 80; y++) { const l = ageLook(id, y).looks; if (l <= was) return false; was = l; } return true; }), "nobody grows younger");
ok(ids.every((id) => ageLook(id, 16).looks < ageLook(id, 30).looks - 8), "16 always looks years younger than 30");
const mean = (f: (id: string) => number) => ids.reduce((s, id) => s + f(id), 0) / ids.length;
const h = 1.83, d = (mean((id) => ageLook(id, 30).body.h) - mean((id) => ageLook(id, 16).body.h)) * h * 100;
ok(d > 5 && d < 7, `16 is ${d.toFixed(1)} cm shorter than 30 on average (about 6 asked)`);
const full16 = ids.filter((id) => ["full", "boxed"].includes(at(id, 16).beardStyle)).length, any16 = ids.filter((id) => at(id, 16).beardStyle !== "none").length;
ok(full16 / ids.length < 0.03, `at 16 a real beard on ${full16} of 600; a few hairs or stubble on ${any16}`);
ok(ids.filter((id) => at(id, 28).beardStyle === "full").length > 590, "at 28 a beard is as given");
// (every grown man once had one ageless face: the beard step gave the whole face back)
ok(mean((id) => at(id, 26).age) < 0.1 && mean((id) => at(id, 33).age) > 0.2 && mean((id) => at(id, 45).age) > 0.6 && mean((id) => at(id, 65).age) > 0.95, "lines: none at 26, some at 33, plain at 45, all of them at 65");
ok(ids.every((id) => ageLook(id, 40, { woman: true }).beard === 0), "a woman grows none");
ok(mean((id) => greyAt(id, ageLook(id, 25))) === 0 && mean((id) => greyAt(id, ageLook(id, 65))) > 0.5 && mean((id) => greyAt(id, ageLook(id, 46))) > 0.2, "no grey at 25, some at 46, plainly grey at 65");
ok(ids.every((id) => [16, 20, 26, 33, 45, 65].every((y) => { const s = at(id, y).shape as Record<string, number>; return Object.entries(FACE_LIMITS.shape).every(([k, [a, b]]) => { const r = AGE_ROOM[k as keyof typeof AGE_ROOM] ?? [0, 0]; return s[k] === undefined || (s[k] >= a - r[0] - 1e-9 && s[k] <= b + r[1] + 1e-9); }); })), "every face inside the limits at every age");
ok(beardForAge(BEARD_STYLES.full, 1) === BEARD_STYLES.full && beardStepCap(0) === 0, "all of it, or none");
// your own player and the barber: a beard started and left for 20 weeks
const c = (age: number) => ({ hair: "own.s.0.1.1", player: { age }, season: 1, week: 21 }) as never;
const steps = [16, 18, 20, 22, 25].map((a) => hairNow(c(a), "h6").beard);
ok(steps[0] === 0 && steps[4] === 4 && steps.every((s, i) => i === 0 || s >= steps[i - 1]), `your beard after 20 weeks at 16, 18, 20, 22, 25: step ${steps.join(", ")} of 4`);
ok(hairNow(c(25), "h2").beard === 0, "on a head with no beard modelled in, none grows (RUL-3D-026)");
ok(yourHairLook3d(c(16), "h2").age === 16, "your age goes with your look");
console.log(bad ? `FAIL ${bad}` : "PASS"); process.exit(bad ? 1 : 0);
