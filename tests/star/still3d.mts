/**
 * THE 3D PLAYER WITHOUT 3D (card E8; Harry, 30 Dec 2026: "the game can't look trash as soon as 3d is off"). The ready-made
 * pictures are all there and small, any player gets his own, and every place that stands in for the 3D man uses them.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { numFile, PARTS, partCode, partOf, patternFile, STILL_PATTERNS, STILL_POSES, stillFile, STILL_FRAME, SUIT_HEADS, waistUp } from "../../lib/star/still3d/format";
import { aces, linearOf, skinGain, toScreen } from "../../lib/star/still3d/tone";
import { BUST_CUT, stillHead, stillKey, stillOf, stillOfLook, stillOnMenu } from "../../lib/star/still3d/still";
import { KICK_STILL, kickStillFile, placeKickStill } from "../../lib/star/still3d/kick";
import { TOON_ALL_HEADS, TOON_OLDER_HEADS, TOON_PLAYER_HEADS } from "../../lib/star/style3d/toon/bodies";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { youLook } from "../../lib/star/youPicture/look";
import { headshotLookFor } from "../../lib/star/headshot3d/look";
import { BUILT_IN_CATALOGUE } from "../../lib/star/rewardCatalogue";
import { makeInitialCareer } from "../../lib/star/careerFlow";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const at = (f: string) => new URL("../../" + f, import.meta.url);
const read = (f: string) => readFileSync(at(f), "utf8");
const size = (f: string) => (existsSync(at("public" + f)) ? statSync(at("public" + f)).size : -1);

// ── every head has its pictures, and one man is a small download ──
for (const head of [...TOON_PLAYER_HEADS, ...TOON_OLDER_HEADS]) for (const pose of STILL_POSES) {
  if (pose === "suit" ? !SUIT_HEADS.includes(head) : pose !== "bust" && !TOON_PLAYER_HEADS.includes(head)) continue;
  const files = [...(["dark", "fair"] as const).flatMap((hair) => (pose === "bust" && head === "h21" && hair === "fair" ? [] : [false, true].flatMap((shaven) => (["l", "c", "p"] as const).map((f) => stillFile(head, pose, f, hair, shaven))))), ...(waistUp(pose) ? [] : [numFile(head, pose)]), ...(pose === "suit" ? [] : STILL_PATTERNS.map((k) => patternFile(head, pose, k)))];
  for (const f of files) check(size(f) > 0, `${f}: missing (node scripts/still3d/bake.mjs --missing)`);
  check(files.filter((f) => !/fair|shaven/.test(f)).filter((f, i, a) => a.indexOf(f) === i).reduce((t, f) => t + size(f), 0) < 90_000, `${head} ${pose}: over 90 KB`);
}
check(size("/star/still3d/ball.webp") > 0, "his ball is missing");
for (const night of [true, false]) { const kb = size(kickStillFile(night, "ground")) + size(kickStillFile(night, "ball")); check(kb > 0 && kb < 190_000, `the kick screen's picture (${night ? "night" : "day"}): ${kb} bytes`); }
for (const h of TOON_ALL_HEADS) for (const pose of STILL_POSES) check(existsSync(at("public" + stillFile(stillHead(h, pose), pose, "l", "dark"))), `${h}: a man with this head has a ${pose} picture`);

for (const c of BUILT_IN_CATALOGUE) if (c.art.live) { const f = `/star/still3d/prize-${c.art.live.item.split("/").pop()!.replace(/^reward-|\.glb$/g, "")}.webp`; check(size(f) > 0, `${f}: missing (node scripts/still3d/bake.mjs --prizes)`); }
for (const f of ["office", "gym", "gala-ball", "gala-awards"]) { const kb = size(`/star/still3d/${f}.webp`); check(kb > 0 && kb < 70_000, `the picture of the ${f}: ${kb} bytes`); }
for (const f of ["shop", "street", "house", "gym", "garden-day", "garden-sunset", "garden-night"]) check(size(`/star/loading/${f}.webp`) > 0, `the picture of the ${f} is missing`);

// ── the colours ──
PARTS.forEach((_, i) => { for (const off of [-3, 0, 3]) check(partOf(partCode(i) + off) === i, "a dot blurred by a careful browser still says its part"); });
{
  const o = [0, 0, 0]; aces(0.18, 0.18, 0.18, o);
  check(Math.abs(o[0] - o[1]) < 0.01 && o[0] > 0.1 && o[0] < 0.35, "grey stays grey through the tone curve");
  check(Math.abs(skinGain(0.18) * 0.18 - o[0]) < 0.02, "skin's curve is the same curve by brightness");
  check(linearOf("#ff0000")[0] === 1 && linearOf("#6b3d1f")[0] > linearOf("#6b3d1f")[1] && linearOf("#fff")[2] === 1, "colours are read whole");
  check(toScreen(1) === 255 && toScreen(0) === 0, "white and black");
}
// ── who he is ──
{
  const c = { ...makeInitialCareer({ firstName: "Kai", lastName: "Mendes", nationality: "England", position: "ST", club: "Arsenal", age: 18, startYear: 2026 } as never, [...PREMIER_LEAGUE_CLUBS]), squadNumber: 11 } as never;
  const a = stillOf(c, "back");
  check(!!a && a.pose === "back" && /mendes/i.test(a.wear.name ?? "") && a.wear.number === 11, "from behind: his name and number");
  // the main menu: the same man in the menu's own frame, in the light of where his career has reached
  const m = stillOnMenu(youLook(c)!);
  check(m.pose === "back" && m.place === youLook(c)!.ground && stillKey(m) !== stillKey(a!), "the menu's man stands in his place's light");
  check(Math.abs(STILL_FRAME.back.w / STILL_FRAME.back.h - 900 / 1440) < 1e-6, "from behind he fills the menu's own frame (menu/career/box.ts)");
  check(!!a && a.wear.shirt !== a.wear.trim, "in his club's colours");
  check(stillKey(a!) !== stillKey({ ...a!, wear: { ...a!.wear, hair: "#d7b26a" } }), "new hair colour, new picture");
  const man = headshotLookFor({ id: "Leeds United|A Man", kit: { shirt: "#ffffff", trim: "#1d428a" } });
  check(stillOfLook(man)?.pose === "bust" && stillOfLook({ ...man, suit: { coat: "#111", trousers: "#111", shirt: "#fff", tie: "#a00" } }) .pose === "suit", "a man on a card, and one in a suit");
  check(BUST_CUT.head.w < BUST_CUT.card.w && BUST_CUT.card.w < BUST_CUT.talk.w, "a chip is closer in than a card");
}
// ── the kick screen's ball is on the picture's ball, whole, on any screen ──
for (const [w, h] of [[390, 844], [390, 660], [360, 560], [430, 932], [800, 1200], [1280, 720], [844, 390]]) {
  const p = placeKickStill(w, h), y = p.top + KICK_STILL.ball.y * p.k, r = KICK_STILL.ball.r * p.k;
  check(p.left <= 0.5 && p.top <= 0.5 && p.left + p.width >= w - 0.5 && p.top + p.height >= h - 0.5, `${w}x${h}: the picture fills the screen`);
  check(y - r > 0 && y + r < h, `${w}x${h}: the whole ball can be seen`);
}
// ── every stand-in for the 3D man ──
for (const [f, how] of [
  ["components/star/PlayerAvatar.tsx", /<StillPlayer ask=\{ask\}[\s\S]*fallback=\{<PaintedAvatar/], // Home, the news, the front page, the title, the menu
  ["components/star/ToonHomePlayer.tsx", /if \(lightMode\(\)\) \{ setFailed\(true\); return; \}/],
  ["components/star/Headshot3D.tsx", /noShot \? <StillPlayer ask=\{stillOfLook\(look, frame\)\}/], // every card and chip
  ["components/star/YouPicture.tsx", /stillUrl\(stillOfYou\(look, "home", \{ cut: YOU_CUT \}\)\)/], // Load career, Settings
  ["components/star/menu/career/YouStanding.tsx", /return readyMade\(\)[\s\S]*stillUrl\(stillOnMenu\(look\)\)/], // the main menu
  ["components/star/StoryPerson.tsx", /if \(lightMode\(\)\) \{ const ask = stillOfLook/],
  ...["Garden3D", "Street3D", "Shop3D", "Home3D", "Barber3D"].map((f) => [`components/star/${f}.tsx`, /lightMode\(\)\) \{ set[\s\S]*<StillPlace id=/] as const), // the 3D places: a picture of the place with him in it
  ["components/star/Gym3D.tsx", /lightMode\(\)\) \{ set[\s\S]*<GymLight [\s\S]*onExercise=/], // the gym: every machine and its thumb game work without 3D
  ["components/star/GymLight.tsx", /<StillPlayer ask=\{stillOf\(career, "home"/],
  ["components/star/SigningScene.tsx", /paintOfficeStill\(ctx, men\)/], // signing: the 3D office, you and the boss
  ["components/star/TransferSigning.tsx", /<SigningScene /],
  ["components/star/BallonDorNight.tsx", /<BallNightStill /], // the big nights (StageStill.tsx)
  ["components/star/SeasonAwardsNight.tsx", /<AwardsNightStill /],
  ["components/star/Farewell.tsx", /<FarewellStill [\s\S]*<FarewellStill /],
  ["components/star/Podium3D.tsx", /src=\{prizeStill\(cfg\)\}/],
  ["components/star/ContactBall.tsx", /!see3d && wantsKickStill\(\)/],
] as const) check(how.test(read(f)), `${f}: no longer uses the ready-made picture without 3D`);

if (problems.length) { console.log(`still3d: ${problems.length} problem(s)`); for (const p of problems.slice(0, 30)) console.log("  ✗ " + p); process.exit(1); }
console.log("still3d: all checks pass");
