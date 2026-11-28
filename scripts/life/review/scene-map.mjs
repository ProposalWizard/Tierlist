/**
 * THE SCENE MAP AND THE "NO FLAT SCENES" CHECK (job K review, Harry 28 Nov 2026:
 * "just needs everything to be in FULL 3D" — no flat drawn scene anywhere).
 *
 * A first version of the mapper the build plan asks for (docs/plans/STORY_PRESENTATION_REVIEW.md
 * part 5). It reads every story beat and decides, from the place word + the beat kind + who speaks:
 *   - the SCENE KIND: talk-3d, moment-3d (you alone with a note / a sight), phone-text, phone-call,
 *     video-call, game-screen (a 3D object: the board, the sheet on the door, the contract on the
 *     desk), mini-game (full screen), cut-scene;
 *   - the 3D AREA it is shown in, from three tiers:
 *       REAL  = a game area that exists (the compound, Home3D, the gym, Drive3D, Office3D …)
 *       SET   = a cut-scene director set (3D, but a stand-in for a real area)
 *       NEEDS = no 3D place yet: listed with what is needed. NEVER drawn flat.
 *   - the time of day (from the moment) and a camera, with no two scenes in a row in one story on
 *     the same backdrop and camera.
 * Nothing in the game reads this file. It changes no story.
 *
 *   node scripts/life/review/scene-map.mjs                       # this tree's stories
 *   node scripts/life/review/scene-map.mjs --dir <arcs dir>      # e.g. job H's tagged stories
 *   node scripts/life/review/scene-map.mjs --flat <places.ts>    # also count what a place table shows FLAT
 *   node scripts/life/review/scene-map.mjs --strict              # also fail while any NEEDS place is left
 *   node scripts/life/review/scene-map.mjs --json out.json       # every scene, for the retag job
 * Exit 1 when any scene would be flat (from this map, or from the --flat table).
 */
import fs from "node:fs";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const DIR = arg("dir", "lib/star/life/book/arcs/");
const STRICT = process.argv.includes("--strict");

// ── The 3D areas ─────────────────────────────────────────────────────────────────────────────
// tier: REAL (a game area), SET (a director set), NEEDS (nothing 3D yet: what is needed).
export const AREAS = {
  "compound:pitches": { tier: "REAL", what: "Training compound grounds: three pitches, the stand (lib/star/world3d/compoundPlace.ts)" },
  "compound:car-park": { tier: "REAL", what: "Compound car park, gate, security hut (compoundPlace.ts)" },
  "compound:front": { tier: "REAL", what: "Compound building front, the gym door (compoundPlace.ts)" },
  "compound:canteen": { tier: "REAL", what: "Compound canteen room: tables, counter, the chef or tea urn, three mates eating (world3d/roomsPlace.ts, 28 Nov)" },
  "compound:reception": { tier: "REAL", what: "Compound reception: Callum at the desk, crest wall, trophy cabinet, sofa (world3d/roomsPlace.ts, 28 Nov)" },
  gym: { tier: "REAL", what: "The club gym or your home gym by house level (world3d/gymPlace.ts, gym/homeGym.ts)" },
  "home:lounge": { tier: "REAL", what: "Your house, the lounge (Home3D, rooms.ts)" },
  "home:kitchen": { tier: "REAL", what: "Your house, the kitchen (Home3D)" },
  "home:bedroom": { tier: "REAL", what: "Your house, the bedroom / wardrobe (Home3D)" },
  "home:hall": { tier: "REAL", what: "Your house: the lit lobby and the real front door (Home3D, 28 Nov)" },
  "family-house": { tier: "REAL", what: "Mum's / dad's / a pal's house: Home3D at the starter or flat tier, dressed as theirs" },
  garden: { tier: "REAL", what: "Garden3D" },
  car: { tier: "REAL", what: "Drive3D / DriveToTraining: you at the wheel" },
  street: { tier: "REAL", what: "Street3D: the high street" },
  barber: { tier: "REAL", what: "Barber3D" },
  casino: { tier: "REAL", what: "Casino3D" },
  shop: { tier: "REAL", what: "Shop3D" },
  office: { tier: "REAL", what: "Office3D: the manager's office (live talk camera)" },
  "signing-room": { tier: "REAL", what: "SigningScene3D: the desk, the pen" },
  "awards-room": { tier: "REAL", what: "Season awards night room (awardsNight3d.ts)" },
  "stadium:pitch": { tier: "REAL", what: "The stadium bowl from the farewell (farewell3d.ts) / director pitch set" },
  tunnel: { tier: "SET", what: "Director set: the tunnel" },
  "dressing-room": { tier: "SET", what: "Director set: the dressing room" },
  "press-room": { tier: "SET", what: "Director set: the press room" },
  // job I's new director sets (not on Harry yet)
  pub: { tier: "SET", what: "Director set: the pub (job I)" },
  lounge: { tier: "SET", what: "Director set: the players' lounge (job I)" },
  // nothing 3D yet
  "compound:inside": { tier: "NEEDS", what: "Kit/boot room, physio room, the shed: three more rooms off the compound's reception (roomsPlace.ts has reception, canteen, gym)" },
  hotel: { tier: "NEEDS", what: "Team hotel: corridor + a room + the bar. Could reuse Home3D's penthouse rooms re-dressed" },
  "team-coach": { tier: "NEEDS", what: "Inside the team coach: two seats facing, windows. Job I has a bus prop (outside only)" },
  ward: { tier: "NEEDS", what: "Hospital ward / care home: a bed, a chair, a window" },
  hall: { tier: "NEEDS", what: "School hall / church / sports hall: one big room, chairs" },
  studio: { tier: "NEEDS", what: "Radio / TV studio: a desk, two mics" },
  cafe: { tier: "NEEDS", what: "Café / chip shop / bookshop: a counter + one table. Street3D shop fronts could open into one" },
  yard: { tier: "NEEDS", what: "Kart track / works yard: an outdoor yard (karting is a story game waiting too)" },
  "away-ground": { tier: "NEEDS", what: "An away ground's outside / away end. The stadium bowl re-dressed in the other club's colours" },
  "park-pitch": { tier: "NEEDS", what: "The rec / cage pitch: one small pitch with a fence. Compound pitch 3 re-dressed would do" },
};

// ── Place word → area ────────────────────────────────────────────────────────────────────────
// training:corridor (179 beats) is the writers' word for "at training": decided by the words and the speaker.
const RULES = [
  [/gym$/, "gym"],
  [/:(office|boardroom|board|meeting-room|coaches-room)$/, "office"],
  [/tunnel/, "tunnel"],
  [/(dressing-room|changing-room)$/, "dressing-room"],
  [/canteen/, "compound:canteen"],
  [/(players-lounge|:lounge)$/, "lounge"],
  [/(corridor|stairs|reception)$/, "compound:reception"],
  [/(kit-room|boot-room|physio-room|:shed|mower-shed)$/, "compound:inside"],
  [/^(compound|club):(car-park|gate|bus-stop)$|^(stadium|ground):(car-park|forecourt|turnstiles|barrier)$/, "compound:car-park"],
  [/^(compound|club|training):(pitch(-\d)?|pitch-two|academy|hill)$|^training$/, "compound:pitches"],
  [/^(stadium|ground):(pitch|stand|main-stand|corner|directors-box)$/, "stadium:pitch"],
  [/^away:(stadium|ground|city)$/, "away-ground"],
  [/^home:garden$/, "garden"],
  [/^home:(kitchen)$/, "home:kitchen"],
  [/^home:bed$/, "home:bedroom"],
  [/^home:(door|driveway|hall)$/, "home:hall"],
  [/^home:(mums|dads|mums-kitchen)$|pals-house|bungalow/, "family-house"],
  [/^home(:sofa)?$/, "home:lounge"],
  [/^home:street$|^town:(street|high-street|london|station)$/, "street"],
  [/^driving(:motorway)?$|^town:(car|carwash)$|^road$/, "car"],
  [/^(away|driving):coach$/, "team-coach"],
  [/hotel/, "hotel"],
  [/casino/, "casino"],
  [/:pub$|function-room|social-club/, "pub"],
  [/:cafe$|chip-shop|empty-shop|bookshop/, "cafe"],
  [/:school$|:church$|sports-hall/, "hall"],
  [/hospital|care-home/, "ward"],
  [/studio/, "studio"],
  [/kart-track|:yard$|works-ground/, "yard"],
  [/^town:(rec|cage-pitch)$|^park:/, "park-pitch"],
];
const WORDS = [ // for "training:corridor": the first that the beat's words name
  [/canteen|breakfast|tray|soup|bacon/, "compound:canteen"],
  [/dressing room|changing room|peg|physio bench|team talk/, "dressing-room"],
  [/kit room|boot room|kit man|laundry/, "compound:inside"],
  [/physio|treatment|ice bath|knee|ankle|hamstring/, "compound:inside"],
  [/office|desk|contract|wage/, "office"],
  [/car park|his car|your car|the van/, "compound:car-park"],
  [/gym|weights|bench press|plank/, "gym"],
];
const BY_ROLE = { manager: "office", chairman: "office", coach: "compound:pitches", kitman: "compound:pitches", groundsman: "compound:pitches",
  physio: "compound:inside", canteen: "compound:canteen", agent: "compound:car-park", reporter: "compound:reception", legend: "compound:reception" };

/** Where you are when a text or call reaches you, from the moment it plays at. */
const YOU_AT = { "home:evening": "home:lounge", "arrive:training": "car", "after-match": "dressing-room", walkout: "tunnel", driving: "car", "season-end": "home:lounge" };
/** Where the caller is on a video call, by role. */
const CALLER_AT = { mum: "family-house", dad: "family-house", brother: "family-house", sister: "family-house", partner: "home:kitchen", pal: "family-house",
  kitman: "compound:pitches", legend: "family-house", agent: "street", teammate: "home:lounge", squad: "home:lounge" };
const CLOSE = new Set(["mum", "dad", "brother", "sister", "partner", "pal", "legend", "kitman", "squad"]);
const GAME_AREA = { gym: "gym", "two-touch": "compound:pitches", "pace-sprint": "compound:pitches" }; // everything else: the engine on a compound pitch
const SCREEN_AREA = { tactics: "office", contract: "office", "team-sheet": "dressing-room", match: "stadium:pitch", game: null };
const CAMERAS = ["over-shoulder", "two-shot", "walk-and-talk", "wide-then-close"];

function areaFor(place, words, role) {
  const p = place.toLowerCase();
  if (p === "training:corridor") {
    for (const [re, a] of WORDS) if (re.test(words)) return a;
    return BY_ROLE[role] ?? "compound:pitches";
  }
  for (const [re, a] of RULES) if (re.test(p)) return a;
  return null; // unknown word: reported
}

function timeOf(when) {
  if (when.includes("home:evening") || when.includes("season-end")) return "evening";
  if (when.includes("after-match")) return "night";
  if (when.includes("arrive:training")) return "morning";
  return "day";
}

const scenes = [], unknown = new Map(), repeats = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".json")).sort()) {
  const arc = JSON.parse(fs.readFileSync(DIR + f, "utf8"));
  const roles = Object.fromEntries(arc.cast.map((c) => [c.slot, c.pick]));
  let prev = null;
  for (const b of arc.beats) {
    const e = b.event, when = e.trigger?.when ?? [];
    const role = roles[e.speaker ?? arc.cast[0]?.slot] ?? (e.cast ?? []).find((c) => c.slot === e.speaker)?.pick;
    const words = JSON.stringify({ s: e.setup, t: e.talk?.nodes, c: e.choices?.map((c) => c.label) }).toLowerCase();
    const act = /"activity":\{"mode":"([a-z-]+)"/.exec(JSON.stringify(e.talk ?? {}))?.[1];
    let kind, area, caller = null;
    if (e.template === "phone-call") {
      const moment = when.find((w) => YOU_AT[w]);
      const youAt = /^driving/.test(e.place) ? "car" : (moment ? YOU_AT[moment] : areaFor(e.place, words, role) ?? "home:lounge");
      const video = CLOSE.has(role) && (youAt === "car" || youAt.startsWith("home")) && !/radio|phone-in/.test(words);
      kind = video ? "video-call" : "phone-call"; area = youAt; caller = video ? CALLER_AT[role] ?? "home:lounge" : null;
    } else if (e.template === "text-thread" || e.template === "feed-post") {
      const moment = when.find((w) => YOU_AT[w]);
      kind = "phone-text"; area = moment ? YOU_AT[moment] : areaFor(e.place, words, role) ?? "home:lounge";
    } else if (act) {
      kind = "mini-game"; area = GAME_AREA[act] ?? "compound:pitches";
    } else if (b.stage === "screen" && b.gameScreen && b.gameScreen !== "game") {
      kind = "game-screen"; area = SCREEN_AREA[b.gameScreen] ?? areaFor(e.place, words, role);
    } else if (b.cutscene && !e.talk && (e.choices?.length ?? 0) <= 1) {
      kind = "cut-scene"; area = areaFor(e.place, words, role);
    } else {
      kind = e.screen === "card" ? "moment-3d" : "talk-3d"; area = areaFor(e.place, words, role);
    }
    if (!area) { unknown.set(e.place, (unknown.get(e.place) ?? 0) + 1); area = "UNKNOWN"; }
    // Variety: never the same backdrop and camera twice in a row; vary the camera first.
    let cam = CAMERAS[(scenes.length * 7 + b.id.length) % CAMERAS.length];
    if (prev && prev.area === area && prev.cam === cam) cam = CAMERAS[(CAMERAS.indexOf(cam) + 1) % CAMERAS.length];
    if (prev && prev.area === area) repeats.push(`${arc.id}: ${prev.beat} → ${b.id} both in ${area} (camera changed: ${prev.cam} → ${cam})`);
    const s = { story: arc.id, beat: b.id, place: e.place, kind, area, caller, tier: AREAS[area]?.tier ?? "UNKNOWN", time: timeOf(when), cam,
      cutscenes: (JSON.stringify(b).match(/"cutscene":"[a-z-]+"/g) ?? []).length };
    scenes.push(s); prev = { area, cam, beat: b.id };
  }
}

// ── Report ───────────────────────────────────────────────────────────────────────────────────
const count = (k) => scenes.reduce((m, s) => (m[s[k]] = (m[s[k]] ?? 0) + 1, m), {});
const pc = (n) => `${n} (${Math.round((n / scenes.length) * 100)}%)`;
console.log(`${scenes.length} scenes in ${new Set(scenes.map((s) => s.story)).size} stories (${DIR})\n`);
console.log("Scene kinds:"); for (const [k, n] of Object.entries(count("kind")).sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(12)} ${pc(n)}`);
console.log("\nScenes per 3D area:");
const byArea = count("area");
for (const tier of ["REAL", "SET", "NEEDS", "UNKNOWN"]) {
  const rows = Object.entries(byArea).filter(([a]) => (AREAS[a]?.tier ?? "UNKNOWN") === tier).sort((a, b) => b[1] - a[1]);
  if (!rows.length) continue;
  console.log(`  ${tier === "REAL" ? "REAL game areas" : tier === "SET" ? "Director sets (3D stand-ins)" : tier === "NEEDS" ? "NO 3D YET (needed, never drawn flat)" : "UNKNOWN place words"}: ${rows.reduce((t, r) => t + r[1], 0)}`);
  for (const [a, n] of rows) console.log(`    ${a.padEnd(18)} ${String(n).padStart(4)}   ${AREAS[a]?.what ?? ""}`);
}
const vc = scenes.filter((s) => s.caller);
if (vc.length) { console.log(`\nVideo calls: ${vc.length}; the caller is in:`); for (const [a, n] of Object.entries(vc.reduce((m, s) => (m[s.caller] = (m[s.caller] ?? 0) + 1, m), {}))) console.log(`    ${a.padEnd(18)} ${n}`); }
console.log(`\nTime of day: ${JSON.stringify(count("time"))}`);
console.log(`Same backdrop twice in a row (camera changed so the shot differs): ${repeats.length}`);
console.log(`Beats with a cut scene tag: ${scenes.filter((s) => s.cutscenes).length}`);
if (unknown.size) console.log(`Unknown place words: ${[...unknown].map(([w, n]) => `${w} ×${n}`).join(", ")}`);

// THE CHECK. This map never draws flat: a flat scene here is a bug in the map.
let flat = scenes.filter((s) => !["REAL", "SET", "NEEDS"].includes(s.tier)).length;
// --flat <places.ts>: what a place table (job H's lib/star/life/places.ts) would show FLAT today:
// every place kind with no set3d is a drawn picture (PlaceScene.tsx).
const flatFile = arg("flat");
if (flatFile) {
  const src = fs.readFileSync(flatFile, "utf8");
  const defs = src.split("\n").filter((l) => /\{ kind: "/.test(l) && /depicts: \//.test(l)).map((l) => ({
    kind: /kind: "([a-z-]+)"/.exec(l)[1], re: new RegExp(/depicts: \/(.+?)\/[,\s]/.exec(l)[1]),
    // 3D: an old-style set3d, or a new-style area; "area: null" + "need" = no 3D yet, listed (not flat)
    has3d: /set3d|area: (\{|dir\()/.test(l) || (/area: null/.test(l) && /need:/.test(l)) }));
  const tally = {};
  let n = 0;
  for (const s of scenes) {
    if (!["talk-3d", "moment-3d"].includes(s.kind)) continue;
    const d = defs.find((x) => x.re.test(s.place.toLowerCase()));
    if (d && !d.has3d) { n++; tally[d.kind] = (tally[d.kind] ?? 0) + 1; }
  }
  console.log(`\n${flatFile}: ${n} talk/moment scenes would show a FLAT drawn place: ${JSON.stringify(tally)}`);
  flat += n;
}
const needs = scenes.filter((s) => s.tier === "NEEDS").length;
if (arg("json")) fs.writeFileSync(arg("json"), JSON.stringify(scenes, null, 1));
if (flat) { console.log(`\nFAIL: ${flat} scenes would be shown flat. Every scene must be a REAL area, a director SET, or listed as NEEDS.`); process.exit(1); }
if (STRICT && needs) { console.log(`\nFAIL (--strict): ${needs} scenes wait for a 3D place that does not exist yet.`); process.exit(1); }
console.log(`\nOK: 0 flat scenes. ${needs} scenes wait for a 3D place (listed above as NO 3D YET).`);
